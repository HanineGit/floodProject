"""Socle commun des chargeurs (étape 10 du pipeline) : lecture, contrôles, transaction, suivi.

Garanties pour chaque chargement :
- tout ou rien : une seule transaction ; une erreur annule tout ;
- idempotence : chaque chargeur remplace ou met à jour, il ne duplique jamais ;
- traçabilité : une ligne pipeline_run (fichier, SHA-256, résultat), écrite dans une connexion
  séparée pour que les ÉCHECS restent enregistrés même quand le chargement est annulé ;
- contrôles avant écriture, avec un message qui désigne le fichier et la ligne fautive ;
- mode vérification : tous les contrôles, aucune écriture.
"""

import csv
import hashlib
import json
import os
import time
from collections.abc import Callable
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from sqlalchemy import Connection, Engine, create_engine, text

TAILLE_MAX = 500 * 1024 * 1024  # 500 Mo : au-delà, un fichier est forcément anormal
CRS_ACCEPTES = {
    "urn:ogc:def:crs:OGC:1.3:CRS84",
    "urn:ogc:def:crs:OGC::CRS84",
    "urn:ogc:def:crs:EPSG::4326",
    "EPSG:4326",
}


class ErreurChargement(Exception):
    """Erreur de contenu : le fichier ne respecte pas le contrat de données."""


@dataclass
class Rapport:
    """Ce que le chargeur a fait, renvoyé à l'utilisateur et enregistré dans pipeline_run."""

    compteurs: dict[str, int] = field(default_factory=dict)
    avertissements: list[str] = field(default_factory=list)

    def compter(self, cle: str, n: int = 1) -> None:
        self.compteurs[cle] = self.compteurs.get(cle, 0) + n


Chargeur = Callable[[Connection, Path, Rapport], None]


# --- Lecture des fichiers ------------------------------------------------------------------


def verifier_fichier(chemin: Path) -> None:
    if not chemin.is_file():
        raise ErreurChargement(f"Fichier introuvable : {chemin}")
    if chemin.stat().st_size > TAILLE_MAX:
        raise ErreurChargement(f"{chemin.name} dépasse {TAILLE_MAX // 2**20} Mo")


def sha256_fichier(chemin: Path) -> str:
    h = hashlib.sha256()
    with chemin.open("rb") as f:
        for bloc in iter(lambda: f.read(1 << 20), b""):
            h.update(bloc)
    return h.hexdigest()


def lire_geojson(chemin: Path) -> list[dict[str, Any]]:
    """Features d'une FeatureCollection en EPSG:4326 (section 6.1)."""
    verifier_fichier(chemin)
    try:
        donnees = json.loads(chemin.read_text(encoding="utf-8-sig"))
    except (json.JSONDecodeError, UnicodeDecodeError) as exc:
        raise ErreurChargement(f"{chemin.name} : JSON invalide ({exc})") from exc
    if not isinstance(donnees, dict) or donnees.get("type") != "FeatureCollection":
        raise ErreurChargement(f"{chemin.name} : une FeatureCollection GeoJSON est attendue")
    crs = (donnees.get("crs") or {}).get("properties", {}).get("name")
    if crs is not None and crs not in CRS_ACCEPTES:
        raise ErreurChargement(f"{chemin.name} : système {crs} refusé, EPSG:4326 attendu")
    features = donnees.get("features")
    if not isinstance(features, list):
        raise ErreurChargement(f"{chemin.name} : liste 'features' absente")
    return features


def lire_csv(chemin: Path, colonnes: set[str]) -> list[tuple[int, dict[str, str]]]:
    """Lignes (numéro de ligne, valeurs) d'un CSV UTF-8, séparateur « , » ou « ; »."""
    verifier_fichier(chemin)
    contenu = chemin.read_text(encoding="utf-8-sig")
    try:
        dialecte = csv.Sniffer().sniff(contenu[:4096], delimiters=",;")
    except csv.Error as exc:
        raise ErreurChargement(f"{chemin.name} : séparateur introuvable") from exc
    lecteur = csv.DictReader(contenu.splitlines(), dialect=dialecte)
    manquantes = colonnes - set(lecteur.fieldnames or [])
    if manquantes:
        raise ErreurChargement(f"{chemin.name} : colonnes manquantes {sorted(manquantes)}")
    return [(i, ligne) for i, ligne in enumerate(lecteur, start=2)]


def propriete(feature: dict[str, Any], cle: str, ou: str, obligatoire: bool = True) -> Any:
    valeur = (feature.get("properties") or {}).get(cle)
    if obligatoire and (valeur is None or (isinstance(valeur, str) and not valeur.strip())):
        raise ErreurChargement(f"{ou} : propriété « {cle} » absente ou vide")
    return valeur.strip() if isinstance(valeur, str) else valeur


def nombre(valeur: Any, champ: str, ou: str, mini: float, maxi: float) -> float | None:
    if valeur is None or (isinstance(valeur, str) and not valeur.strip()):
        return None
    try:
        x = float(str(valeur).replace(",", "."))
    except ValueError as exc:
        raise ErreurChargement(f"{ou} : « {champ} » n'est pas un nombre ({valeur!r})") from exc
    if not mini <= x <= maxi:
        raise ErreurChargement(f"{ou} : « {champ} » = {x} hors de la plage [{mini} ; {maxi}]")
    return x


# --- Géométries : contrôlées par PostGIS avant toute écriture ---------------------------------

TYPES_POLYGONES = ("POLYGON", "MULTIPOLYGON")


def geometrie_controlee(c: Connection, feature: dict[str, Any], ou: str) -> str:
    """Géométrie validée, renvoyée en WKB hexadécimal (EPSG:4326, MultiPolygon)."""
    geom = feature.get("geometry")
    if not isinstance(geom, dict):
        raise ErreurChargement(f"{ou} : géométrie absente")
    ligne = c.execute(
        text(
            "WITH g AS (SELECT ST_SetSRID(ST_GeomFromGeoJSON(:g), 4326) AS g) "
            "SELECT GeometryType(g) AS type, ST_IsValid(g) AS valide, "
            "ST_IsValidReason(g) AS raison, ST_XMin(g) AS x0, ST_XMax(g) AS x1, "
            "ST_YMin(g) AS y0, ST_YMax(g) AS y1, encode(ST_AsEWKB(ST_Multi(g)), 'hex') AS wkb "
            "FROM g"
        ),
        {"g": json.dumps(geom)},
    ).one()
    if ligne.type not in TYPES_POLYGONES:
        raise ErreurChargement(f"{ou} : polygone attendu, {ligne.type} reçu")
    if not ligne.valide:
        raise ErreurChargement(f"{ou} : géométrie invalide ({ligne.raison})")
    if not (-180 <= ligne.x0 <= ligne.x1 <= 180 and -90 <= ligne.y0 <= ligne.y1 <= 90):
        raise ErreurChargement(f"{ou} : coordonnées hors EPSG:4326 (projection oubliée ?)")
    return str(ligne.wkb)


def zone_contenant(c: Connection, wkb: str, ou: str) -> tuple[int, str]:
    """Zone d'étude qui contient la géométrie (par son point intérieur)."""
    zone = c.execute(
        text(
            "SELECT id, code FROM zone WHERE ST_Contains(emprise, "
            "ST_PointOnSurface(ST_GeomFromEWKB(decode(:w, 'hex'))))"
        ),
        {"w": wkb},
    ).first()
    if zone is None:
        raise ErreurChargement(f"{ou} : hors des zones d'étude (DLA, EXN)")
    return int(zone.id), str(zone.code)


# --- Exécution ----------------------------------------------------------------------------


class _Verification(Exception):
    """Interrompt volontairement la transaction en mode vérification."""


def _version_code() -> str:
    v = os.environ.get("GIT_COMMIT", "").strip().lower()
    return v if len(v) == 40 and all(ch in "0123456789abcdef" for ch in v) else "0" * 40


def executer(
    moteur: Engine, etape: str, chargeur: Chargeur, chemin: Path, verifier: bool = False
) -> Rapport:
    """Exécute un chargeur dans une transaction unique et le trace dans pipeline_run."""
    parametres: dict[str, Any] = {"chemin": str(chemin), "verification": verifier}
    if chemin.is_file():
        parametres["sha256"] = sha256_fichier(chemin)

    # Connexion séparée et validée immédiatement : la trace survit à l'annulation.
    with moteur.begin() as suivi:
        run_id = suivi.execute(
            text(
                "INSERT INTO pipeline_run (etape, statut, debut, parametres, version_code) "
                "VALUES (:e, 'en_cours', now(), CAST(:p AS jsonb), :v) RETURNING id"
            ),
            {"e": etape, "p": json.dumps(parametres), "v": _version_code()},
        ).scalar_one()

    rapport = Rapport()
    debut = time.perf_counter()
    statut, erreur = "succes", None
    try:
        with moteur.begin() as c:
            chargeur(c, chemin, rapport)
            if verifier:
                raise _Verification
    except _Verification:
        rapport.avertissements.append("Mode vérification : aucune donnée écrite")
    except ErreurChargement as exc:
        statut, erreur = "echec", str(exc)
    except Exception as exc:
        statut, erreur = "echec", f"{type(exc).__name__} : {exc}"
        raise
    finally:
        parametres.update(
            {
                "compteurs": rapport.compteurs,
                "avertissements": rapport.avertissements,
                "duree_s": round(time.perf_counter() - debut, 2),
                **({"erreur": erreur} if erreur else {}),
            }
        )
        with moteur.begin() as suivi:
            suivi.execute(
                text(
                    "UPDATE pipeline_run SET statut = :s, fin = now(), "
                    "parametres = CAST(:p AS jsonb) WHERE id = :id"
                ),
                {"s": statut, "p": json.dumps(parametres, ensure_ascii=False), "id": run_id},
            )
    if erreur:
        raise ErreurChargement(erreur)
    return rapport


def moteur_pipeline() -> Engine:
    url = os.environ.get("PIPELINE_DATABASE_URL")
    if not url:
        raise SystemExit("PIPELINE_DATABASE_URL est requis.")
    return create_engine(url)
