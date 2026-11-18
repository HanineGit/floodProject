"""Chargeur des projections de la montée de la mer (document de la collecte du 14/11, 1.4).

Chemin attendu : data/processed/projections/
    {annee}_{ssp}_{borne}_{scenario}.geojson   ex. 2050_ssp245_mediane_pleine-mer.geojson
        polygones : montee_mer_m, niveau_eau_m, surface_ha, population
    quartiers_exposes.csv   annee, ssp, borne, quartier, arrondissement_code, surface_ha,
                            part_surface, population
    resume.json             totaux, pleine mer de référence, limites, scénario mangrove

- ssp245 → SSP2-4.5, ssp585 → SSP5-8.5 (valeurs de l'API) ; 2020 = référence « aujourd'hui ».
- Le scénario « pleine-mer » est le scénario de base : il est rangé en scenario_mangrove
  « tendance » (resume.json : la tendance mangrove étant nulle ou positive, aucun scénario de
  perte n'est projeté, il se confond avec le scénario de base).
- Une couche par fichier : les polygones sont réunis ; la population est la somme du fichier.
"""

import json
import re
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
)
from app.chargeurs.modeles import lire_json, quartier, quartiers_par_cle

FICHIER = re.compile(r"^(\d{4})_(ssp245|ssp585)_(basse|mediane|haute)_([a-z0-9-]+)\.geojson$")
SSP = {"ssp245": "SSP2-4.5", "ssp585": "SSP5-8.5"}
ANNEES = {2020, 2030, 2050, 2070, 2100}
SCENARIOS = {"pleine-mer": "tendance", "tendance": "tendance", "preservee": "preservee"}
COLONNES_QUARTIERS = {
    "annee",
    "ssp",
    "borne",
    "quartier",
    "arrondissement_code",
    "surface_ha",
    "part_surface",
    "population",
}
TAILLE_MAX_RESUME = 256 * 1024


def charger(c: Connection, dossier: Path, rapport: Rapport) -> None:
    if not dossier.is_dir():
        raise ErreurChargement(f"Dossier introuvable : {dossier}")
    zone_id = c.execute(text("SELECT id FROM zone WHERE code = 'DLA'")).scalar()
    if zone_id is None:
        raise ErreurChargement("Zone DLA absente (migrations non appliquées ?)")

    fichiers = sorted(f for f in dossier.iterdir() if f.suffix == ".geojson")
    couches: dict[tuple[int, str, str], int] = {}
    for fichier in fichiers:
        trouve = FICHIER.match(fichier.name)
        if trouve is None:
            raise ErreurChargement(
                f"{fichier.name} : nom attendu {{annee}}_{{ssp245|ssp585}}_"
                "{basse|mediane|haute}_{scenario}.geojson"
            )
        annee, ssp, borne, scenario = (
            int(trouve.group(1)),
            SSP[trouve.group(2)],
            trouve.group(3),
            trouve.group(4),
        )
        if annee not in ANNEES:
            raise ErreurChargement(f"{fichier.name} : année {annee} hors {sorted(ANNEES)}")
        if scenario not in SCENARIOS:
            raise ErreurChargement(f"{fichier.name} : scénario « {scenario} » inconnu")
        couches[(annee, ssp, borne)] = _charger_couche(
            c, fichier, annee, ssp, borne, SCENARIOS[scenario], zone_id, rapport
        )
    if not couches:
        raise ErreurChargement(f"{dossier} : aucune couche {{annee}}_{{ssp}}_{{borne}}_*.geojson")

    _charger_quartiers(c, dossier / "quartiers_exposes.csv", couches, rapport)
    resume = _charger_resume(c, dossier / "resume.json", zone_id, rapport)
    _appliquer_totaux(c, resume, couches, rapport)


def _charger_couche(
    c: Connection,
    fichier: Path,
    annee: int,
    ssp: str,
    borne: str,
    scenario: str,
    zone_id: int,
    rapport: Rapport,
) -> int:
    polygones: list[str] = []
    montees: set[float] = set()
    niveaux: set[float] = set()
    population = 0
    for i, f in enumerate(lire_geojson(fichier), start=1):
        ou = f"{fichier.name}, entité n°{i}"
        montee = nombre(propriete(f, "montee_mer_m", ou), "montee_mer_m", ou, -1, 5)
        niveau = nombre(propriete(f, "niveau_eau_m", ou), "niveau_eau_m", ou, -5, 10)
        nombre(propriete(f, "surface_ha", ou), "surface_ha", ou, 0, 1e6)
        habitants = nombre(
            propriete(f, "population", ou, obligatoire=False), "population", ou, 0, 1e7
        )
        montees.add(round(montee or 0, 3))
        niveaux.add(round(niveau or 0, 3))
        population += round(habitants or 0)
        polygones.append(geometrie_controlee(c, f, ou))
    if len(montees) > 1 or len(niveaux) > 1:
        raise ErreurChargement(
            f"{fichier.name} : montee_mer_m ou niveau_eau_m varie d'un polygone à l'autre"
        )
    params: dict[str, Any] = {
        "annee": annee,
        "ssp": ssp,
        "borne": borne,
        "scenario": scenario,
        "montee": montees.pop() if montees else None,
        "niveau": niveaux.pop() if niveaux else None,
        "population": population,
        "wkb": polygones,
        "zone": zone_id,
    }
    if params["montee"] is None:
        # Couche vide (aucune cellule exposée) : légitime, surface nulle.
        rapport.avertissements.append(f"{fichier.name} : aucun polygone")
        params["montee"] = 0
    ligne = c.execute(
        text(
            "WITH p AS (SELECT ST_GeomFromEWKB(decode(w, 'hex')) AS g "
            "FROM unnest(CAST(:wkb AS text[])) AS w), "
            "u AS (SELECT ST_Multi(ST_CollectionExtract(ST_MakeValid(ST_Union(g)), 3)) AS g "
            "FROM p) "
            "INSERT INTO projection (annee, ssp, borne, scenario_mangrove, montee_mer_m, "
            "niveau_eau_m, geom, surface_ha, population) "
            "SELECT :annee, :ssp, :borne, :scenario, :montee, :niveau, u.g, "
            "COALESCE(round((ST_Area(u.g::geography) / 10000.0)::numeric, 2), 0), :population "
            "FROM u "
            "ON CONFLICT (annee, ssp, borne, scenario_mangrove) DO UPDATE SET "
            "montee_mer_m = EXCLUDED.montee_mer_m, niveau_eau_m = EXCLUDED.niveau_eau_m, "
            "geom = EXCLUDED.geom, surface_ha = EXCLUDED.surface_ha, "
            "population = EXCLUDED.population "
            "RETURNING id, geom IS NULL OR ST_Contains("
            "(SELECT emprise FROM zone WHERE id = :zone), ST_PointOnSurface(geom)) AS dans_zone"
        ),
        params,
    ).one()
    if not ligne.dans_zone:
        raise ErreurChargement(f"{fichier.name} : la couche n'est pas dans la zone DLA")
    rapport.compter("couches")
    rapport.compter("polygones", len(polygones))
    return int(ligne.id)


def _charger_quartiers(
    c: Connection, fichier: Path, couches: dict[tuple[int, str, str], int], rapport: Rapport
) -> None:
    if not fichier.is_file():
        rapport.avertissements.append("quartiers_exposes.csv absent : pas de liste de quartiers")
        return
    index = quartiers_par_cle(c)
    c.execute(
        text("DELETE FROM projection_quartier WHERE projection_id = ANY(:ids)"),
        {"ids": list(couches.values())},
    )
    vus: set[tuple[int, int]] = set()
    for n, ligne in lire_csv(fichier, COLONNES_QUARTIERS):
        ou = f"{fichier.name}, ligne {n}"
        annee = nombre(ligne["annee"], "annee", ou, 2000, 2200)
        ssp_brut = (ligne["ssp"] or "").strip().lower()
        cle = (int(annee or 0), SSP.get(ssp_brut, ssp_brut.upper()), (ligne["borne"] or "").strip())
        if cle not in couches:
            raise ErreurChargement(f"{ou} : aucune couche {cle[0]} {cle[1]} {cle[2]} chargée")
        quartier_id, _ = quartier(index, ligne, ou)
        if (couches[cle], quartier_id) in vus:
            raise ErreurChargement(f"{ou} : quartier en double pour cette projection")
        vus.add((couches[cle], quartier_id))
        habitants = nombre(ligne["population"], "population", ou, 0, 1e7)
        c.execute(
            text(
                "INSERT INTO projection_quartier (projection_id, quartier_id, surface_ha, "
                "part_surface, population) VALUES (:p, :q, :s, :part, :pop)"
            ),
            {
                "p": couches[cle],
                "q": quartier_id,
                "s": nombre(ligne["surface_ha"], "surface_ha", ou, 0, 1e6),
                "part": nombre(ligne["part_surface"], "part_surface", ou, 0, 1),
                "pop": None if habitants is None else round(habitants),
            },
        )
        rapport.compter("quartiers_exposes")


def _appliquer_totaux(
    c: Connection,
    resume: dict[str, Any] | None,
    couches: dict[tuple[int, str, str], int],
    rapport: Rapport,
) -> None:
    """Surface et population officielles de chaque couche (resume.json, liste « projections »).

    Elles sont calculées par la collecte sur toutes les cellules exposées, avant le découpage
    en polygones (seuls ceux de 0,5 ha ou plus sont livrés) : le recalcul à partir des
    polygones les sous-estime. Sans totaux, le recalcul est conservé avec un avertissement.
    """
    totaux = (resume or {}).get("projections")
    if not isinstance(totaux, list):
        rapport.avertissements.append(
            "resume.json sans liste « projections » : surfaces et populations recalculées "
            "à partir des polygones (sous-estimées)"
        )
        return
    vues: set[int] = set()
    for i, t in enumerate(totaux, start=1):
        ou = f"resume.json, projections n°{i}"
        if not isinstance(t, dict):
            raise ErreurChargement(f"{ou} : objet attendu")
        ssp = SSP.get(str(t.get("ssp", "")).lower())
        cle = (
            int(nombre(t.get("annee"), "annee", ou, 2000, 2200) or 0),
            ssp or "",
            str(t.get("borne")),
        )
        if cle not in couches:
            continue  # couche non livrée : rien à corriger
        surface = nombre(t.get("surface_ha"), "surface_ha", ou, 0, 1e6)
        population = nombre(t.get("population"), "population", ou, 0, 1e7)
        if surface is None or population is None:
            raise ErreurChargement(f"{ou} : surface_ha et population obligatoires")
        c.execute(
            text("UPDATE projection SET surface_ha = :s, population = :p WHERE id = :id"),
            {"s": round(surface, 2), "p": round(population), "id": couches[cle]},
        )
        vues.add(couches[cle])
    rapport.compter("totaux_officiels", len(vues))
    if len(vues) < len(couches):
        rapport.avertissements.append(
            f"{len(couches) - len(vues)} couche(s) sans total dans resume.json : recalculées"
        )


def _charger_resume(
    c: Connection, fichier: Path, zone_id: int, rapport: Rapport
) -> dict[str, Any] | None:
    if not fichier.is_file():
        rapport.avertissements.append("resume.json absent")
        return None
    contenu = lire_json(fichier)
    texte = json.dumps(contenu, ensure_ascii=False)
    if len(texte) > TAILLE_MAX_RESUME:
        raise ErreurChargement(f"{fichier.name} : trop volumineux")
    c.execute(
        text(
            "INSERT INTO projection_resume (zone_id, contenu, updated_at) "
            "VALUES (:z, CAST(:c AS jsonb), now()) ON CONFLICT (zone_id) "
            "DO UPDATE SET contenu = EXCLUDED.contenu, updated_at = now()"
        ),
        {"z": zone_id, "c": texte},
    )
    rapport.compter("resume")
    return contenu
