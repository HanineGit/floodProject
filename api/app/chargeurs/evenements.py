"""Chargeur des épisodes radar (document de la collecte du 14/11, section 1.2).

Chemin attendu : data/processed/evenements/ (tous les épisodes) ou un dossier d'épisode seul.
Chaque dossier {AAAAMMJJ}/ contient :
    evenement.json                     zone, nom, debut, fin, validation (ou null) ; NISAR :
                                       capteur, reference_sans_crue, surfaces_ha,
                                       comparaison_sentinel1
    emprise_{METHODE}_{AAAAMMJJ}.geojson  polygones : type, surface_ha, confiance, methode
    carte_{METHODE}.tif                raster de référence (0 sec, 1 eau libre,
                                       2 végétation inondée, 255 sans donnée)
    avant.png, apres.png, images.json  images du comparateur et leurs emprises
    acquisitions.csv                   granules utilisés (direction et sha256 facultatifs)

- Mise à jour sur place : l'épisode est retrouvé par son code « {zone}-{AAAAMMJJ} » ; un nouvel
  épisode est créé en BROUILLON (publication par un administrateur), un épisode existant
  garde son statut.
- Chaque fichier d'emprise donne une carte par méthode et par date d'observation (date du nom
  du fichier). Les polygones « végétation inondée » forment en plus une carte VEG_INONDEE.
- Les statistiques par quartier sont recalculées en PostGIS (étendue maximale de l'épisode).
"""

import json
import re
from datetime import UTC, date, datetime, time
from pathlib import Path
from typing import Any

from sqlalchemy import Connection, text

from app.chargeurs.commun import (
    ErreurChargement,
    Rapport,
    geometrie_controlee,
    lire_csv,
    lire_geojson,
    nombre,
    propriete,
    verifier_fichier,
    zone_contenant,
)
from app.outils.statistiques import calculer_statistiques

DOSSIER_EPISODE = re.compile(r"^\d{8}$")
FICHIER_EMPRISE = re.compile(r"^emprise_(DSWX|LOG_RATIO|VEG_INONDEE|FUSION)_(\d{8})\.geojson$")
TYPES_EAU = {"eau libre": "eau_libre", "vegetation inondee": "vegetation_inondee"}
COLONNES_ACQUISITIONS = {
    "identifiant_produit",
    "capteur",
    "produit",
    "date_acquisition",
    "direction",
    "trace",
    "polarisations",
    "chemin_fichier",
    "sha256",
}
PRODUITS = {"GCOV": "D01", "DSWx-S1": "D02", "RTC-S1": "D03", "GRD": "D03"}
DIRECTIONS = {"ascendante": "ascendante", "ascending": "ascendante", "asc": "ascendante"} | {
    "descendante": "descendante",
    "descending": "descendante",
    "desc": "descendante",
}
CHAMPS_VALIDATION = (
    "zone_comparee_km2",
    "surface_officielle_km2",
    "surface_detectee_km2",
    "surface_commune_km2",
)
SCORES_VALIDATION = ("precision", "rappel", "f1", "iou")
CHAMPS_COMPARAISON = {
    "eau_dswx_ha": (0.0, 1e7),
    "eau_nisar_confirmee_pct": (0.0, 100.0),
    "eau_dswx_retrouvee_pct": (0.0, 100.0),
    "f1": (0.0, 1.0),
    "vegetation_nisar_confirmee_pct": (0.0, 100.0),
    "ecart_jours": (-366.0, 366.0),
}
ECART_SURFACE_TOLERE = 0.05  # écart surface déclarée / surface recalculée avant avertissement


def charger(c: Connection, chemin: Path, rapport: Rapport) -> None:
    if not chemin.is_dir():
        raise ErreurChargement(f"Dossier introuvable : {chemin}")
    if (chemin / "evenement.json").is_file():
        dossiers = [chemin]
    else:
        dossiers = sorted(
            d for d in chemin.iterdir() if d.is_dir() and DOSSIER_EPISODE.match(d.name)
        )
    if not dossiers:
        raise ErreurChargement(f"{chemin} : aucun dossier d'épisode {{AAAAMMJJ}}/ trouvé")
    for dossier in dossiers:
        _charger_episode(c, dossier, rapport)


# --- Un épisode ------------------------------------------------------------------------------


def _charger_episode(c: Connection, dossier: Path, rapport: Rapport) -> None:
    info = _lire_evenement(dossier / "evenement.json")
    zone = c.execute(text("SELECT id FROM zone WHERE code = :z"), {"z": info["zone"]}).scalar()
    if zone is None:
        raise ErreurChargement(f"{dossier.name}/evenement.json : zone « {info['zone']} » inconnue")
    code = f"{info['zone']}-{dossier.name}"
    evenement_id = c.execute(
        text(
            "INSERT INTO evenement_inondation (code_collecte, zone_id, nom, date_debut, date_fin, "
            "capteur, reference_sans_crue, surfaces_ha, validation_carte, comparaison_capteurs, "
            "statut) VALUES (:code, :z, :nom, :debut, :fin, :capteur, :ref, CAST(:surfaces AS "
            "jsonb), CAST(:validation AS jsonb), CAST(:comparaison AS jsonb), 'brouillon') "
            "ON CONFLICT (code_collecte) DO UPDATE SET zone_id = EXCLUDED.zone_id, "
            "nom = EXCLUDED.nom, date_debut = EXCLUDED.date_debut, date_fin = EXCLUDED.date_fin, "
            "capteur = EXCLUDED.capteur, reference_sans_crue = EXCLUDED.reference_sans_crue, "
            "surfaces_ha = EXCLUDED.surfaces_ha, validation_carte = EXCLUDED.validation_carte, "
            "comparaison_capteurs = EXCLUDED.comparaison_capteurs RETURNING id, statut"
        ),
        {
            "code": code,
            "z": zone,
            "nom": info["nom"],
            "debut": info["debut"],
            "fin": info["fin"],
            "capteur": info["capteur"],
            "ref": info["reference_sans_crue"],
            "surfaces": _json(info["surfaces_ha"]),
            "validation": _json(info["validation"]),
            "comparaison": _json(info["comparaison"]),
        },
    ).one()
    rapport.compter("episodes")
    if evenement_id.statut == "brouillon":
        rapport.avertissements.append(
            f"{code} : épisode en brouillon, à publier depuis l'administration"
        )

    acquisitions = _charger_acquisitions(c, dossier, rapport)
    cartes = _charger_emprises(c, dossier, int(evenement_id.id), info["zone"], rapport)
    for carte_id in cartes:
        for acquisition_id, _ in acquisitions:
            c.execute(
                text(
                    "INSERT INTO carte_inondation_acquisition (carte_id, acquisition_id) "
                    "VALUES (:c, :a) ON CONFLICT DO NOTHING"
                ),
                {"c": carte_id, "a": acquisition_id},
            )
    _charger_images(c, dossier, int(evenement_id.id), acquisitions, rapport)
    nb = calculer_statistiques(c, int(evenement_id.id), "FUSION")
    rapport.compter("statistiques_quartiers", nb)
    if nb == 0:
        rapport.avertissements.append(
            f"{code} : aucun quartier du référentiel touché (statistiques vides)"
        )


def _json(valeur: dict[str, Any] | None) -> str | None:
    return None if valeur is None else json.dumps(valeur)


def _instant(valeur: Any, champ: str, ou: str, obligatoire: bool = True) -> datetime | None:
    if valeur is None or (isinstance(valeur, str) and not valeur.strip()):
        if obligatoire:
            raise ErreurChargement(f"{ou} : « {champ} » absent")
        return None
    try:
        instant = datetime.fromisoformat(str(valeur).strip())
    except ValueError as exc:
        raise ErreurChargement(f"{ou} : « {champ} » n'est pas une date ISO 8601") from exc
    if instant.tzinfo is None:
        raise ErreurChargement(f"{ou} : « {champ} » sans fuseau (UTC attendu, suffixe Z)")
    return instant.astimezone(UTC)


def _lire_evenement(chemin: Path) -> dict[str, Any]:
    ou = f"{chemin.parent.name}/{chemin.name}"
    verifier_fichier(chemin)
    try:
        brut = json.loads(chemin.read_text(encoding="utf-8-sig"))
    except (json.JSONDecodeError, UnicodeDecodeError) as exc:
        raise ErreurChargement(f"{ou} : JSON invalide ({exc})") from exc
    if not isinstance(brut, dict):
        raise ErreurChargement(f"{ou} : objet JSON attendu")
    f = {"properties": brut}  # réutilise les contrôles des propriétés GeoJSON
    debut = _instant(brut.get("debut"), "debut", ou)
    fin = _instant(brut.get("fin"), "fin", ou, obligatoire=False)
    if debut is not None and fin is not None and fin < debut:
        raise ErreurChargement(f"{ou} : « fin » antérieure à « debut »")
    capteur = propriete(f, "capteur", ou, obligatoire=False)
    reference = propriete(f, "reference_sans_crue", ou, obligatoire=False)
    try:
        reference_sans_crue = date.fromisoformat(str(reference)[:10]) if reference else None
    except ValueError as exc:
        raise ErreurChargement(f"{ou} : « reference_sans_crue » n'est pas une date") from exc
    return {
        "zone": str(propriete(f, "zone", ou)).upper()[:10],
        "nom": str(propriete(f, "nom", ou))[:150],
        "debut": debut,
        "fin": fin,
        "capteur": str(capteur)[:30] if capteur else None,
        "reference_sans_crue": reference_sans_crue,
        "surfaces_ha": _surfaces(brut.get("surfaces_ha"), ou),
        "validation": _validation(brut.get("validation"), ou),
        "comparaison": _comparaison(brut.get("comparaison_sentinel1"), ou),
    }


def _objet(valeur: Any, champ: str, ou: str) -> dict[str, Any] | None:
    if valeur is None:
        return None
    if not isinstance(valeur, dict):
        raise ErreurChargement(f"{ou} : « {champ} » doit être un objet ou null")
    return valeur


# Seuls les champs connus sont conservés, contrôlés et typés : rien d'arbitraire en base.
def _surfaces(valeur: Any, ou: str) -> dict[str, Any] | None:
    brut = _objet(valeur, "surfaces_ha", ou)
    if brut is None:
        return None
    return {
        k: nombre(brut.get(k), f"surfaces_ha.{k}", ou, 0, 1e7)
        for k in ("eau_libre_ha", "vegetation_inondee_ha")
    }


def _validation(valeur: Any, ou: str) -> dict[str, Any] | None:
    brut = _objet(valeur, "validation", ou)
    if brut is None:
        return None
    reference = brut.get("reference")
    if not isinstance(reference, str) or not reference.strip():
        raise ErreurChargement(f"{ou} : « validation.reference » absente")
    resultat: dict[str, Any] = {"reference": reference.strip()[:200]}
    for k in CHAMPS_VALIDATION:
        resultat[k] = nombre(brut.get(k), f"validation.{k}", ou, 0, 1e6)
    for k in SCORES_VALIDATION:
        resultat[k] = nombre(brut.get(k), f"validation.{k}", ou, 0, 1)
    return resultat


def _comparaison(valeur: Any, ou: str) -> dict[str, Any] | None:
    brut = _objet(valeur, "comparaison_sentinel1", ou)
    if brut is None:
        return None
    image = brut.get("image")
    resultat: dict[str, Any] = {"image": str(image)[:200] if image else None}
    for k, (mini, maxi) in CHAMPS_COMPARAISON.items():
        resultat[k] = nombre(brut.get(k), f"comparaison_sentinel1.{k}", ou, mini, maxi)
    return resultat


# --- Acquisitions -----------------------------------------------------------------------------


def _capteur(capteur: str, identifiant: str, ou: str) -> str:
    """Capteur du contrat (NISAR, S1A à S1D), y compris depuis « Sentinel-1 » + identifiant."""
    brut = capteur.strip().upper().replace("SENTINEL-", "S").replace(" ", "")
    if brut in {"NISAR", "S1A", "S1B", "S1C", "S1D"}:
        return brut
    if brut.startswith("S1"):
        trouve = re.search(r"S1[ABCD]", identifiant.upper())
        if trouve:
            return trouve.group(0)
    raise ErreurChargement(f"{ou} : capteur « {capteur} » non reconnu (NISAR, S1A à S1D)")


def _produit(produit: str, ou: str) -> str:
    for nom in PRODUITS:
        if nom.lower() in produit.lower():
            return nom
    raise ErreurChargement(f"{ou} : produit « {produit} » non reconnu ({', '.join(PRODUITS)})")


def _charger_acquisitions(
    c: Connection, dossier: Path, rapport: Rapport
) -> list[tuple[int, datetime]]:
    fichier = dossier / "acquisitions.csv"
    if not fichier.is_file():
        rapport.avertissements.append(f"{dossier.name} : acquisitions.csv absent")
        return []
    resultat: list[tuple[int, datetime]] = []
    for n, ligne in lire_csv(fichier, COLONNES_ACQUISITIONS):
        ou = f"{dossier.name}/{fichier.name}, ligne {n}"
        identifiant = (ligne["identifiant_produit"] or "").strip()
        if not identifiant:
            raise ErreurChargement(f"{ou} : identifiant_produit vide")
        produit = _produit(ligne["produit"] or "", ou)
        instant = _instant(ligne["date_acquisition"], "date_acquisition", ou)
        assert instant is not None  # noqa: S101 (obligatoire)
        direction_brute = (ligne["direction"] or "").strip().lower()
        if direction_brute and direction_brute not in DIRECTIONS:
            raise ErreurChargement(f"{ou} : direction « {direction_brute} » inconnue")
        chemin_fichier = (ligne["chemin_fichier"] or "").strip()
        if not chemin_fichier:
            raise ErreurChargement(f"{ou} : chemin_fichier vide")
        if "://" in chemin_fichier and not chemin_fichier.startswith("https://"):
            raise ErreurChargement(f"{ou} : seule une adresse https est acceptée")
        sha = (ligne["sha256"] or "").strip().lower() or None
        if sha is not None and not re.fullmatch(r"[0-9a-f]{64}", sha):
            raise ErreurChargement(f"{ou} : sha256 mal formé")
        if (
            c.execute(
                text("SELECT 1 FROM source_donnee WHERE code = :s"), {"s": PRODUITS[produit]}
            ).first()
            is None
        ):
            raise ErreurChargement(
                f"{ou} : source {PRODUITS[produit]} absente de la base "
                "(appliquer les migrations : docker compose run --rm migrate)"
            )
        acquisition_id = c.execute(
            text(
                "INSERT INTO acquisition (source_id, capteur, produit, date_acquisition, trace, "
                "direction, polarisations, identifiant_produit, chemin_fichier, sha256) VALUES ("
                "(SELECT id FROM source_donnee WHERE code = :source), :capteur, :produit, :date, "
                ":trace, :direction, :pol, :ident, :chemin, :sha) "
                "ON CONFLICT (identifiant_produit) DO UPDATE SET capteur = EXCLUDED.capteur, "
                "produit = EXCLUDED.produit, date_acquisition = EXCLUDED.date_acquisition, "
                "trace = EXCLUDED.trace, direction = EXCLUDED.direction, "
                "polarisations = EXCLUDED.polarisations, chemin_fichier = EXCLUDED.chemin_fichier, "
                "sha256 = EXCLUDED.sha256 RETURNING id"
            ),
            {
                "source": PRODUITS[produit],
                "capteur": _capteur(ligne["capteur"] or "", identifiant, ou),
                "produit": produit,
                "date": instant,
                "trace": (ligne["trace"] or "").strip()[:10] or None,
                "direction": DIRECTIONS.get(direction_brute),
                "pol": (ligne["polarisations"] or "").strip()[:20] or None,
                "ident": identifiant,
                "chemin": chemin_fichier,
                "sha": sha,
            },
        ).scalar_one()
        resultat.append((int(acquisition_id), instant))
        rapport.compter("acquisitions")
    return resultat


# --- Emprises ---------------------------------------------------------------------------------


def _charger_emprises(
    c: Connection, dossier: Path, evenement_id: int, zone: str, rapport: Rapport
) -> list[int]:
    fichiers = sorted(f for f in dossier.iterdir() if FICHIER_EMPRISE.match(f.name))
    if not fichiers:
        raise ErreurChargement(f"{dossier.name} : aucun fichier emprise_{{METHODE}}_{{AAAAMMJJ}}")
    cartes: list[int] = []
    for fichier in fichiers:
        trouve = FICHIER_EMPRISE.match(fichier.name)
        assert trouve is not None  # noqa: S101 (filtré ci-dessus)
        methode, jour = trouve.group(1), trouve.group(2)
        try:
            observation = datetime.combine(datetime.strptime(jour, "%Y%m%d").date(), time(), UTC)
        except ValueError as exc:
            raise ErreurChargement(f"{fichier.name} : date {jour} invalide") from exc
        raster = dossier / f"carte_{methode}.tif"
        if not raster.is_file():
            rapport.avertissements.append(f"{dossier.name} : {raster.name} absent")
        chemin_raster = f"processed/evenements/{dossier.name}/{raster.name}"

        polygones: dict[str, list[tuple[str, float, float]]] = {"tous": [], "vegetation": []}
        declaree = 0.0
        for i, f in enumerate(lire_geojson(fichier), start=1):
            ou = f"{dossier.name}/{fichier.name}, entité n°{i}"
            type_eau = str(propriete(f, "type", ou)).lower()
            if type_eau not in TYPES_EAU:
                raise ErreurChargement(f"{ou} : type « {type_eau} » inconnu ({list(TYPES_EAU)})")
            if str(propriete(f, "methode", ou)).upper() != methode:
                raise ErreurChargement(f"{ou} : méthode différente du nom de fichier ({methode})")
            surface = nombre(propriete(f, "surface_ha", ou), "surface_ha", ou, 0, 1e7) or 0.0
            confiance = nombre(propriete(f, "confiance", ou), "confiance", ou, 0, 100) or 0.0
            wkb = geometrie_controlee(c, f, ou)
            _, zone_polygone = zone_contenant(c, wkb, ou)
            if zone_polygone != zone:
                raise ErreurChargement(
                    f"{ou} : polygone en zone {zone_polygone}, épisode en {zone}"
                )
            polygones["tous"].append((wkb, surface, confiance))
            if TYPES_EAU[type_eau] == "vegetation_inondee":
                polygones["vegetation"].append((wkb, surface, confiance))
            declaree += surface
            rapport.compter("polygones")

        principale = _ecrire_carte(
            c, evenement_id, methode, observation, chemin_raster, polygones["tous"]
        )
        if principale is None:
            raise ErreurChargement(f"{dossier.name}/{fichier.name} : aucun polygone")
        cartes.append(principale)
        rapport.compter(f"cartes_{methode}")
        _controler_surface(c, principale, declaree, fichier, rapport)
        if methode != "VEG_INONDEE":
            # Végétation inondée seule : une carte dédiée, affichable à part (?methode=).
            vegetation = _ecrire_carte(
                c, evenement_id, "VEG_INONDEE", observation, chemin_raster, polygones["vegetation"]
            )
            if vegetation is not None:
                cartes.append(vegetation)
                rapport.compter("cartes_VEG_INONDEE")
    return cartes


def _ecrire_carte(
    c: Connection,
    evenement_id: int,
    methode: str,
    observation: datetime,
    chemin_raster: str,
    polygones: list[tuple[str, float, float]],
) -> int | None:
    """Remplace la carte (épisode, méthode, date) : union des polygones, confiance pondérée."""
    c.execute(
        text(
            "DELETE FROM carte_inondation WHERE evenement_id = :ev AND methode = :m "
            "AND date_observation = :d"
        ),
        {"ev": evenement_id, "m": methode, "d": observation},
    )
    if not polygones:
        return None
    total = sum(s for _, s, _ in polygones)
    confiance = (
        sum(s * k for _, s, k in polygones) / total
        if total > 0
        else sum(k for _, _, k in polygones) / len(polygones)
    )
    carte_id = c.execute(
        text(
            "WITH p AS (SELECT ST_GeomFromEWKB(decode(w, 'hex')) AS g "
            "FROM unnest(CAST(:wkb AS text[])) AS w), "
            "u AS (SELECT ST_Multi(ST_CollectionExtract(ST_MakeValid(ST_Union(g)), 3)) AS g "
            "FROM p) "
            "INSERT INTO carte_inondation (evenement_id, methode, date_observation, "
            "chemin_raster, geom, surface_ha, confiance_moyenne) "
            "SELECT :ev, :m, :d, :raster, u.g, "
            "round((ST_Area(u.g::geography) / 10000.0)::numeric, 2), :conf FROM u RETURNING id"
        ),
        {
            "wkb": [w for w, _, _ in polygones],
            "ev": evenement_id,
            "m": methode,
            "d": observation,
            "raster": chemin_raster,
            "conf": round(confiance, 2),
        },
    ).scalar_one()
    return int(carte_id)


def _controler_surface(
    c: Connection, carte_id: int, declaree: float, fichier: Path, rapport: Rapport
) -> None:
    """Avertit si la surface recalculée s'écarte de la somme des surface_ha déclarées."""
    if declaree <= 0:
        return
    calculee = c.execute(
        text("SELECT surface_ha FROM carte_inondation WHERE id = :id"), {"id": carte_id}
    ).scalar()
    if calculee is not None and abs(float(calculee) - declaree) > ECART_SURFACE_TOLERE * declaree:
        rapport.avertissements.append(
            f"{fichier.name} : surface recalculée {float(calculee):.1f} ha, "
            f"déclarée {declaree:.1f} ha (écart > {ECART_SURFACE_TOLERE:.0%})"
        )


# --- Images du comparateur ----------------------------------------------------------------------

SIGNATURE_PNG = b"\x89PNG\r\n\x1a\n"
PROJECTIONS_IMAGE = {"EPSG:3857", "EPSG:4326"}


def _entrees_images(brut: Any, ou: str) -> dict[str, dict[str, Any]]:
    """images.json : objet {avant: {...}, apres: {...}} ou liste d'objets avec « moment »."""
    entrees: dict[str, dict[str, Any]] = {}
    if isinstance(brut, dict):
        elements = [
            {**v, "moment": str(k).removesuffix(".png")}
            for k, v in brut.items()
            if isinstance(v, dict)
        ]
    elif isinstance(brut, list):
        elements = [e for e in brut if isinstance(e, dict)]
    else:
        raise ErreurChargement(f"{ou} : objet ou liste attendu")
    for e in elements:
        moment = str(e.get("moment") or e.get("fichier") or e.get("image") or "")
        moment = Path(moment).stem.lower()
        if moment in {"avant", "apres"}:
            entrees[moment] = e
    return entrees


def _charger_images(
    c: Connection,
    dossier: Path,
    evenement_id: int,
    acquisitions: list[tuple[int, datetime]],
    rapport: Rapport,
) -> None:
    fichier = dossier / "images.json"
    if not fichier.is_file():
        rapport.avertissements.append(f"{dossier.name} : images.json absent (pas de comparateur)")
        return
    ou = f"{dossier.name}/images.json"
    verifier_fichier(fichier)
    try:
        brut = json.loads(fichier.read_text(encoding="utf-8-sig"))
    except (json.JSONDecodeError, UnicodeDecodeError) as exc:
        raise ErreurChargement(f"{ou} : JSON invalide ({exc})") from exc
    for moment, e in sorted(_entrees_images(brut, ou).items()):
        ici = f"{ou}, image « {moment} »"
        png = dossier / f"{moment}.png"
        verifier_fichier(png)
        with png.open("rb") as flux:
            if flux.read(8) != SIGNATURE_PNG:
                raise ErreurChargement(f"{dossier.name}/{png.name} : ce n'est pas un PNG")
        emprise = e.get("emprise")
        if not (isinstance(emprise, list) and len(emprise) == 4):
            raise ErreurChargement(f"{ici} : emprise [ouest, sud, est, nord] attendue")
        bornes = [nombre(v, "emprise", ici, -180, 180) for v in emprise]
        if any(b is None for b in bornes):
            raise ErreurChargement(f"{ici} : emprise incomplète {emprise}")
        o, s, est, n = (float(b or 0) for b in bornes)
        if not (o < est and s < n and s >= -90 and n <= 90):
            raise ErreurChargement(f"{ici} : emprise incohérente {emprise}")
        projection = str(e.get("projection_image") or "EPSG:3857").upper()
        if projection not in PROJECTIONS_IMAGE:
            raise ErreurChargement(f"{ici} : projection_image {projection} non prise en charge")
        jour = e.get("date")
        try:
            instant = (
                datetime.combine(date.fromisoformat(str(jour)[:10]), time(), UTC) if jour else None
            )
        except ValueError as exc:
            raise ErreurChargement(f"{ici} : date invalide ({jour})") from exc
        # Acquisition du même jour, si elle figure dans acquisitions.csv.
        acquisition = next(
            (a for a, t in acquisitions if instant is not None and t.date() == instant.date()), None
        )
        c.execute(
            text(
                "INSERT INTO image_evenement (evenement_id, moment, chemin_web, emprise, "
                "date_acquisition, acquisition_id) VALUES (:ev, :m, :chemin, "
                "ST_MakeEnvelope(:o, :s, :e, :n, 4326), :d, :a) "
                "ON CONFLICT (evenement_id, moment) DO UPDATE SET "
                "chemin_web = EXCLUDED.chemin_web, emprise = EXCLUDED.emprise, "
                "date_acquisition = EXCLUDED.date_acquisition, "
                "acquisition_id = EXCLUDED.acquisition_id"
            ),
            {
                "ev": evenement_id,
                "m": moment,
                # Servi par nginx : /static/evenements/{AAAAMMJJ}/{avant|apres}.png
                "chemin": f"evenements/{dossier.name}/{moment}.png",
                "o": o,
                "s": s,
                "e": est,
                "n": n,
                "d": instant,
                "a": acquisition,
            },
        )
        rapport.compter("images")
