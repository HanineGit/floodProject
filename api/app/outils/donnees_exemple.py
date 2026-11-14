"""Jeu de données d'EXEMPLE, FICTIF, pour développer le frontend avant l'arrivée des vraies données.

Usage (développement uniquement) :
    docker compose run --rm migrate python -m app.outils.donnees_exemple [--remplacer]

Les contours des quartiers sont des rectangles approximatifs, l'épisode et tous les chiffres
sont inventés. Tout est explicitement marqué « exemple » ou « fictif » pour ne jamais être
confondu avec des résultats réels. Les 14 sources (référentiel réel) sont également chargées.
"""

import argparse
import hashlib
import json
import math
import os
import sys
from datetime import UTC, datetime, timedelta

from sqlalchemy import Connection, create_engine, text

from app.outils.sources import charger_sources
from app.outils.statistiques import calculer_statistiques

TABLES_DONNEES = (
    "image_evenement, carte_inondation_acquisition, stat_quartier_evenement, reference_impact, "
    "carte_inondation, evenement_inondation, acquisition, prevision_risque, modele, "
    "indice_vulnerabilite, serie_pluie, serie_maree, fenetre_critique, projection_quartier, "
    "projection_resume, pluie_zone, projection, quartier, arrondissement, pipeline_run"
)

ARRONDISSEMENTS = [
    ("DLA1", "Douala I (exemple)", (9.688, 4.040, 9.722, 4.072)),
    ("DLA4", "Douala IV (exemple)", (9.640, 4.055, 9.685, 4.095)),
    ("DLA5", "Douala V (exemple)", (9.722, 4.052, 9.770, 4.105)),
    ("DLA6", "Douala VI (exemple)", (9.600, 3.950, 9.660, 4.000)),
]
# nom, arrondissement, centre (lon, lat), population fictive, hand, altitude, taux_bati, mangrove
QUARTIERS = [
    ("Akwa", "DLA1", (9.700, 4.050), 42000, 6.5, 12.0, 0.82, 0.0),
    ("Deido", "DLA1", (9.711, 4.064), 55000, 3.8, 8.5, 0.74, 1.2),
    ("Bonabéri", "DLA4", (9.665, 4.075), 61000, 2.1, 5.0, 0.58, 14.5),
    ("Bépanda", "DLA5", (9.730, 4.062), 78000, 2.9, 7.0, 0.79, 0.0),
    ("Makèpè", "DLA5", (9.752, 4.074), 69000, 1.6, 6.0, 0.66, 3.4),
    ("Bonamoussadi", "DLA5", (9.745, 4.092), 84000, 1.2, 5.5, 0.71, 6.8),
]
DEMI_COTE = 0.006  # ≈ 670 m : quartiers carrés de ≈ 1,3 km de côté

EPISODE_DEBUT = datetime(2026, 9, 12, 22, 0, tzinfo=UTC)
EMISSION_REJEU = datetime(2026, 9, 11, 0, 0, tzinfo=UTC)


def _boite(xmin: float, ymin: float, xmax: float, ymax: float) -> str:
    return (
        f"MULTIPOLYGON((({xmin} {ymin},{xmax} {ymin},{xmax} {ymax},{xmin} {ymax},{xmin} {ymin})))"
    )


def _sha(texte: str) -> str:
    return hashlib.sha256(texte.encode()).hexdigest()


def _ids(c: Connection, sql: str) -> dict[str, int]:
    return {str(k): int(v) for k, v in c.execute(text(sql)).all()}


def charger(c: Connection) -> None:
    tables = ", ".join("flood." + t.strip() for t in TABLES_DONNEES.split(","))
    c.execute(text(f"TRUNCATE {tables} RESTART IDENTITY CASCADE"))
    charger_sources(c)
    src = _ids(c, "SELECT code, id FROM flood.source_donnee")
    dla = c.execute(text("SELECT id FROM flood.zone WHERE code = 'DLA'")).scalar_one()

    # --- Référentiel géographique fictif -------------------------------------------------
    for code, nom, b in ARRONDISSEMENTS:
        c.execute(
            text(
                "INSERT INTO flood.arrondissement (zone_id, code, nom, geom, source_id) "
                "VALUES (:zdla, :code, :nom, ST_GeomFromText(:g, 4326), :s)"
            ),
            {"zdla": dla, "code": code, "nom": nom, "g": _boite(*b), "s": src["D10"]},
        )
    arr = _ids(c, "SELECT code, id FROM flood.arrondissement")
    for nom, code, (x, y), pop, hand, alt, bati, mangrove in QUARTIERS:
        c.execute(
            text(
                "INSERT INTO flood.quartier (nom, arrondissement_id, geom, point_osm, "
                "methode_contour, population, hand_moyen_m, altitude_moyenne_m, taux_bati, "
                "mangrove_perdue_ha) VALUES (:nom, :a, ST_GeomFromText(:g, 4326), "
                "ST_SetSRID(ST_MakePoint(:x, :y), 4326), 'saisie_manuelle', :pop, :hand, :alt, "
                ":bati, :mangrove)"
            ),
            {
                "nom": nom,
                "a": arr[code],
                "x": x,
                "y": y,
                "pop": pop,
                "hand": hand,
                "alt": alt,
                "bati": bati,
                "mangrove": mangrove,
                "g": _boite(x - DEMI_COTE, y - DEMI_COTE, x + DEMI_COTE, y + DEMI_COTE),
            },
        )
    # Douala VI : aucun point de quartier dans OSM → une seule unité couvrant l'arrondissement.
    c.execute(
        text(
            "INSERT INTO flood.quartier (nom, arrondissement_id, geom, methode_contour, "
            "population, hand_moyen_m, altitude_moyenne_m, taux_bati, mangrove_perdue_ha) "
            "SELECT 'Manoka (île entière)', id, geom, 'arrondissement', 12000, 0.8, 2.0, 0.08, "
            "120.0 FROM flood.arrondissement WHERE code = 'DLA6'"
        )
    )
    qid = _ids(c, "SELECT nom, id FROM flood.quartier")

    # --- Comptes d'exemple : inactifs et sans mot de passe utilisable ---------------------
    for email in ("exemple-saisie@flood.invalid", "exemple-verification@flood.invalid"):
        c.execute(
            text(
                "INSERT INTO flood.utilisateur (email, hash_mot_de_passe, role, actif) "
                "VALUES (:e, '!', 'analyste', false) ON CONFLICT (email) DO NOTHING"
            ),
            {"e": email},
        )
    uid = _ids(c, "SELECT email, id FROM flood.utilisateur WHERE email LIKE '%@flood.invalid'")
    saisie, verif = uid["exemple-saisie@flood.invalid"], uid["exemple-verification@flood.invalid"]

    # --- Épisode fictif + un brouillon (invisible publiquement) --------------------------
    ev = c.execute(
        text(
            "INSERT INTO flood.evenement_inondation (zone_id, nom, date_debut, date_fin, "
            "pluie_24h_mm, pluie_72h_mm, statut, description) VALUES (:zdla, "
            "'Épisode d''exemple Douala (données fictives)', "
            ":d, :f, 148.5, 212.0, 'valide', 'Jeu de données fictif pour le développement. "
            "Aucun chiffre ne correspond à un événement réel.') RETURNING id"
        ),
        {"zdla": dla, "d": EPISODE_DEBUT, "f": EPISODE_DEBUT + timedelta(hours=14)},
    ).scalar_one()
    c.execute(
        text(
            "INSERT INTO flood.evenement_inondation (zone_id, nom, date_debut, statut) "
            "VALUES (:zdla, 'Brouillon d''exemple (non publié)', :d, 'brouillon')"
        ),
        {"zdla": dla, "d": EPISODE_DEBUT - timedelta(days=30)},
    )

    run = c.execute(
        text(
            "INSERT INTO flood.pipeline_run (etape, statut, debut, fin, parametres, version_code) "
            "VALUES ('exemple', 'succes', now(), now(), '{\"source\": \"donnees_exemple\"}', "
            ":v) RETURNING id"
        ),
        {"v": "0" * 40},
    ).scalar_one()

    acq = c.execute(
        text(
            "INSERT INTO flood.acquisition (source_id, capteur, produit, date_acquisition, "
            "trace, direction, polarisations, identifiant_produit, chemin_fichier, sha256, "
            "emprise, taux_valide) VALUES (:s, 'S1A', 'DSWx-S1', :d, '022', 'descendante', "
            "'VV+VH', 'EXEMPLE_DSWx-S1_T32NNK_20260913', 'raw/D02/exemple.tif', :sha, "
            "ST_MakeEnvelope(9.60, 3.95, 9.85, 4.15, 4326), 0.97) RETURNING id"
        ),
        {"s": src["D02"], "d": datetime(2026, 9, 13, 5, 5, tzinfo=UTC), "sha": _sha("exemple")},
    ).scalar_one()

    # Emprise fictive : taches autour de Bonamoussadi, Makèpè, Bépanda et Bonabéri.
    centres = [
        (9.746, 4.090, 0.0050),
        (9.753, 4.073, 0.0045),
        (9.731, 4.061, 0.0030),
        (9.664, 4.074, 0.0035),
        (9.712, 4.066, 0.0015),
    ]
    for methode, facteur, confiance in (("FUSION", 1.0, 82), ("DSWX", 0.8, 88)):
        # DSWx-S1 voit moins d'eau en ville (seuil de 3 ha) : taches plus petites.
        wkt = ";".join(f"{x} {y} {r * facteur}" for x, y, r in centres)
        carte = c.execute(
            text(
                "INSERT INTO flood.carte_inondation (evenement_id, methode, date_observation, "
                "chemin_raster, geom, confiance_moyenne, run_id) SELECT :ev, :m, :dobs, :chemin, "
                "ST_Multi(ST_Union(ST_Buffer("
                "ST_SetSRID(ST_MakePoint(split_part(t, ' ', 1)::float8, "
                "split_part(t, ' ', 2)::float8), 4326), split_part(t, ' ', 3)::float8))), "
                ":conf, :run FROM unnest(string_to_array(:taches, ';')) AS t RETURNING id"
            ),
            {
                "ev": ev,
                "m": methode,
                "chemin": f"processed/exemple/carte_{methode}.tif",
                "dobs": datetime(2026, 9, 13, 5, 5, tzinfo=UTC),
                "taches": wkt,
                "conf": confiance,
                "run": run,
            },
        ).scalar_one()
        c.execute(
            text(
                "UPDATE flood.carte_inondation SET surface_ha = "
                "round((ST_Area(geom::geography) / 10000.0)::numeric, 2) WHERE id = :id"
            ),
            {"id": carte},
        )
        c.execute(
            text(
                "INSERT INTO flood.carte_inondation_acquisition (carte_id, acquisition_id) "
                "VALUES (:c, :a)"
            ),
            {"c": carte, "a": acq},
        )

    for moment, jours in (("avant", -6), ("apres", 0)):
        c.execute(
            text(
                "INSERT INTO flood.image_evenement (evenement_id, moment, chemin_web, emprise, "
                "date_acquisition, acquisition_id) VALUES (:ev, :m, :chemin, "
                "ST_MakeEnvelope(9.64, 4.04, 9.77, 4.105, 4326), :d, :a)"
            ),
            {
                "ev": ev,
                "m": moment,
                "chemin": f"exemples/douala/{moment}.png",  # servi par nginx (nginx/exemples)
                "d": datetime(2026, 9, 13, 5, 5, tzinfo=UTC) + timedelta(days=jours),
                "a": acq if moment == "apres" else None,
            },
        )

    # Références fictives (.invalid : domaine réservé, jamais résolu).
    for quartier, verifiee in (
        ("Bonamoussadi", True),
        ("Makèpè", True),
        ("Bépanda", True),
        ("Akwa", True),
        ("Deido", False),
    ):
        c.execute(
            text(
                "INSERT INTO flood.reference_impact (evenement_id, quartier_id, quartier_texte, "
                "type_impact, nb_menages, source, url, date_consultation, saisi_par, verifie_par) "
                "VALUES (:ev, :q, :nom, 'inondation', :men, 'Source fictive (exemple)', :url, "
                "'2026-09-15', :s, :v)"
            ),
            {
                "ev": ev,
                "q": qid[quartier],
                "nom": quartier,
                "men": 120,
                "url": f"https://exemple.invalid/{quartier.lower()}",
                "s": saisie,
                "v": verif if verifiee else None,
            },
        )

    calculer_statistiques(c, ev, "FUSION")

    # --- Vulnérabilité, modèle, prévisions ----------------------------------------------
    for nom, *_, hand, _alt, bati, mangrove in QUARTIERS:
        score = round(min(100.0, 20 + (8 - hand) * 8 + bati * 20 + mangrove), 2)
        c.execute(
            text(
                "INSERT INTO flood.indice_vulnerabilite (quartier_id, version, score, composantes) "
                "VALUES (:q, 'exemple-v1', :score, CAST(:comp AS jsonb))"
            ),
            {
                "q": qid[nom],
                "score": score,
                "comp": json.dumps(
                    {"hand": hand, "taux_bati": bati, "mangrove_perdue_ha": mangrove}
                ),
            },
        )
    # Modèle d'exposition (vulnérabilité) : actif en même temps que celui de prévision.
    c.execute(
        text(
            "INSERT INTO flood.modele (zone_id, nom, usage, version, algorithme, variables, "
            "metriques, periode_apprentissage, chemin_artefact, sha256, actif) VALUES (:zdla, "
            "'exposition-exemple', 'exposition', '0.1', 'logistique', '[\"hand\", \"taux_bati\"]', "
            '\'{"auc_quartier_cache": 0.7, "note": "fictif"}\', '
            "'[2015-01-01,2026-09-01)', 'models/exposition_exemple.json', :sha, true)"
        ),
        {"zdla": dla, "sha": _sha("modele-exposition-exemple")},
    )
    modele = c.execute(
        text(
            "INSERT INTO flood.modele (zone_id, nom, usage, version, algorithme, variables, "
            "metriques, periode_apprentissage, chemin_artefact, sha256, actif) VALUES (:zdla, "
            "'seuils-exemple', 'prevision', "
            '\'0.1\', \'seuils\', \'["pluie_24h", "maree_max", "hand"]\', \'{"note": "fictif"}\', '
            "'[2024-09-01,2026-09-01)', 'models/exemple.json', :sha, true) RETURNING id"
        ),
        {"zdla": dla, "sha": _sha("modele-exemple")},
    ).scalar_one()

    maintenant = datetime.now(UTC).replace(minute=0, second=0, microsecond=0)
    for emission, intensite in ((EMISSION_REJEU, 1.0), (maintenant, 0.15)):
        for nom, *_, hand, _alt, bati, _m in QUARTIERS:
            for horizon, poids in ((24, 0.55), (48, 1.0), (72, 0.7)):
                p = round(min(0.98, intensite * poids * (0.25 + (8 - hand) / 9 + bati / 5)), 3)
                niveau = "eleve" if p >= 0.6 else "modere" if p >= 0.3 else "faible"
                c.execute(
                    text(
                        "INSERT INTO flood.prevision_risque (quartier_id, date_emission, "
                        "date_cible, horizon_h, probabilite, niveau, facteurs, modele_id) "
                        "VALUES (:q, :e, :cible, :h, :p, :n, CAST(:f AS jsonb), :m)"
                    ),
                    {
                        "q": qid[nom],
                        "e": emission,
                        "cible": emission + timedelta(hours=horizon),
                        "h": horizon,
                        "p": p,
                        "n": niveau,
                        "m": modele,
                        "f": '[{"variable": "pluie_24h", "contribution": 0.5}, '
                        f'{{"variable": "hand", "contribution": {round((8 - hand) / 20, 2)}}}]',
                    },
                )

    # --- Séries de pluie et de marée fictives -------------------------------------------
    debut_serie = EPISODE_DEBUT - timedelta(days=3)
    for nom, *_ in QUARTIERS:
        for h in range(24 * 6):
            t = debut_serie + timedelta(hours=h)
            pic = math.exp(-(((t - EPISODE_DEBUT).total_seconds() / 3600 - 3) ** 2) / 18)
            c.execute(
                text(
                    "INSERT INTO flood.serie_pluie (quartier_id, horodatage, source_code, "
                    "date_emission, type, precip_mm) VALUES (:q, :t, 'D04', :t, 'observation', :p)"
                ),
                {"q": qid[nom], "t": t, "p": round(1.5 + 30 * pic, 2)},
            )
    for h in range(24 * 6):
        t = debut_serie + timedelta(hours=h)
        hauteur = 0.9 * math.sin(2 * math.pi * h / 12.42) + 0.2 * math.sin(2 * math.pi * h / 12)
        c.execute(
            text(
                "INSERT INTO flood.serie_maree (horodatage, type, niveau_m, source_code) "
                "VALUES (:t, 'modele', :n, 'D12')"
            ),
            {"t": t, "n": round(hauteur, 2)},
        )
    for jours, niveau in ((1, "modere"), (2, "eleve"), (4, "faible")):
        d = maintenant + timedelta(days=jours, hours=2)
        c.execute(
            text(
                "INSERT INTO flood.fenetre_critique (zone_id, debut, fin, pluie_prevue_mm, "
                "maree_max_m, niveau) VALUES (:zdla, :d, :f, :p, 0.95, :n)"
            ),
            {"zdla": dla, "d": d, "f": d + timedelta(hours=4), "p": 20.0 * jours, "n": niveau},
        )

    # --- Projections fictives : bande côtière le long du Wouri ---------------------------
    for scenario, largeur in (("tendance", 0.010), ("preservee", 0.006)):
        c.execute(
            text(
                "INSERT INTO flood.projection (annee, ssp, borne, scenario_mangrove, "
                "montee_mer_m, geom, surface_ha, population) VALUES (2050, 'SSP2-4.5', 'mediane', "
                ":s, 0.22, ST_Multi(ST_Buffer(ST_GeomFromText('LINESTRING(9.66 4.04, 9.69 4.06, "
                "9.70 4.08, 9.68 4.10)', 4326), :l)), NULL, :pop)"
            ),
            {"s": scenario, "l": largeur, "pop": 41000 if scenario == "tendance" else 23000},
        )
    c.execute(
        text(
            "UPDATE flood.projection SET niveau_eau_m = 1.18 + montee_mer_m, surface_ha = "
            "round((ST_Area(geom::geography) / 10000.0)::numeric, 2)"
        )
    )
    # Quartiers exposés : intersection de chaque couche avec les quartiers.
    c.execute(
        text(
            "INSERT INTO flood.projection_quartier (projection_id, quartier_id, surface_ha, "
            "part_surface, population) SELECT p.id, q.id, "
            "round((ST_Area(ST_Intersection(p.geom, q.geom)::geography) / 1e4)::numeric, 2), "
            "round(least(1, ST_Area(ST_Intersection(p.geom, q.geom)) "
            "/ ST_Area(q.geom))::numeric, 4), "
            "round(q.population * least(1, ST_Area(ST_Intersection(p.geom, q.geom)) "
            "/ ST_Area(q.geom)))::int "
            "FROM flood.projection p JOIN flood.quartier q ON ST_Intersects(p.geom, q.geom)"
        )
    )
    c.execute(
        text(
            "INSERT INTO flood.projection_resume (zone_id, contenu) VALUES (:z, CAST(:c AS jsonb))"
        ),
        {
            "z": dla,
            "c": json.dumps(
                {
                    "pleine_mer_reference_m": 1.18,
                    "limites": [
                        "Données FICTIVES (jeu d'exemple).",
                        "Modèle de surface : bâtiments et arbres inclus.",
                    ],
                    "scenario_mangrove": "Identique au scénario de base (exemple).",
                },
                ensure_ascii=False,
            ),
        },
    )
    # Pluie journalière fictive : 60 jours jusqu'au lendemain de la crue d'exemple.
    for i in range(60):
        jour = (EMISSION_REJEU - timedelta(days=58 - i)).date()
        moyenne = round(4 + 3 * ((i * 7) % 11), 1)
        episode = jour == EMISSION_REJEU.date()
        c.execute(
            text(
                "INSERT INTO flood.pluie_zone (zone_id, jour, pluie_moyenne_mm, pluie_max_mm, "
                "episode) VALUES (:z, :j, :m, :x, :e)"
            ),
            {
                "z": dla,
                "j": jour,
                "m": 148.5 if episode else moyenne,
                "x": 212.0 if episode else round(moyenne * 1.6, 1),
                "e": episode,
            },
        )

    charger_extreme_nord(c, src, saisie, verif)


# --- Extrême-Nord : couloir du Logone (FICTIF) ----------------------------------------------

DEPARTEMENTS_EXN = [
    ("MDN", "Mayo-Danay (exemple)", (14.60, 10.20, 15.60, 11.00)),
    ("LEC", "Logone-et-Chari (exemple)", (14.60, 11.00, 15.60, 12.20)),
]
# commune, département, centre, population fictive, hand, altitude
COMMUNES_EXN = [
    ("Yagoua", "MDN", (15.24, 10.34), 95000, 1.5, 325.0),
    ("Kaï-Kaï", "MDN", (15.10, 10.55), 40000, 0.8, 318.0),
    ("Maga", "MDN", (14.94, 10.84), 70000, 1.0, 315.0),
    ("Logone-Birni", "LEC", (14.90, 11.78), 55000, 0.9, 302.0),
    ("Kousséri", "LEC", (15.03, 12.08), 110000, 2.2, 298.0),
]
DEMI_COTE_EXN = 0.05  # ≈ 5,5 km : communes rurales
LOGONE = "LINESTRING(15.30 10.25, 15.20 10.45, 15.05 10.70, 14.95 10.95, 14.92 11.40, 14.95 11.80, 15.03 12.10)"  # noqa: E501
CRUE_EXN_DEBUT = datetime(2024, 9, 10, tzinfo=UTC)


def charger_extreme_nord(c: Connection, src: dict[str, int], saisie: int, verif: int) -> None:
    """Crue fictive du Logone. L'image « avant » est prise à la MÊME saison d'une année normale
    (2023) : les plaines du Logone sont inondées chaque année, on ne compare pas à la saison sèche.
    """
    zone = c.execute(text("SELECT id FROM flood.zone WHERE code = 'EXN'")).scalar_one()
    for code, nom, b in DEPARTEMENTS_EXN:
        c.execute(
            text(
                "INSERT INTO flood.arrondissement (zone_id, code, nom, geom, source_id) "
                "VALUES (:z, :code, :nom, ST_GeomFromText(:g, 4326), :s)"
            ),
            {"z": zone, "code": code, "nom": nom, "g": _boite(*b), "s": src["D10"]},
        )
    dep = _ids(c, "SELECT code, id FROM flood.arrondissement WHERE code IN ('MDN', 'LEC')")
    for nom, code, (x, y), pop, hand, alt in COMMUNES_EXN:
        d = DEMI_COTE_EXN
        c.execute(
            text(
                "INSERT INTO flood.quartier (nom, arrondissement_id, geom, point_osm, "
                "methode_contour, population, hand_moyen_m, altitude_moyenne_m) VALUES (:nom, "
                ":a, ST_GeomFromText(:g, 4326), ST_SetSRID(ST_MakePoint(:x, :y), 4326), "
                "'saisie_manuelle', :pop, :hand, :alt)"
            ),
            {
                "nom": nom,
                "a": dep[code],
                "g": _boite(x - d, y - d, x + d, y + d),
                "x": x,
                "y": y,
                "pop": pop,
                "hand": hand,
                "alt": alt,
            },
        )
    qid = _ids(
        c,
        "SELECT q.nom, q.id FROM flood.quartier q JOIN flood.arrondissement a "
        "ON a.id = q.arrondissement_id WHERE a.zone_id = "
        "(SELECT id FROM flood.zone WHERE code = 'EXN')",
    )

    ev = c.execute(
        text(
            "INSERT INTO flood.evenement_inondation (zone_id, nom, date_debut, date_fin, "
            "pluie_72h_mm, statut, description, validation_carte) VALUES (:z, 'Crue d''exemple "
            "du Logone (données fictives)', :d, :f, 96.0, 'valide', 'Jeu fictif. Comparaison "
            "avec la même saison d''une année normale (2023) pour exclure la crue saisonnière.', "
            ":validation) RETURNING id"
        ),
        {
            "z": zone,
            "d": CRUE_EXN_DEBUT,
            "f": CRUE_EXN_DEBUT + timedelta(days=25),
            "validation": json.dumps(
                {
                    "reference": "Carte officielle fictive (exemple)",
                    "zone_comparee_km2": 400.0,
                    "surface_officielle_km2": 80.0,
                    "surface_detectee_km2": 64.0,
                    "surface_commune_km2": 48.0,
                    "precision": 0.75,
                    "rappel": 0.6,
                    "f1": 0.667,
                    "iou": 0.5,
                }
            ),
        },
    ).scalar_one()
    acq = c.execute(
        text(
            "INSERT INTO flood.acquisition (source_id, capteur, produit, date_acquisition, "
            "direction, polarisations, identifiant_produit, chemin_fichier, sha256, emprise, "
            "taux_valide) VALUES (:s, 'S1A', 'DSWx-S1', :d, 'ascendante', 'VV+VH', "
            "'EXEMPLE_DSWx-S1_LOGONE_20240920', 'raw/D02/exemple_logone.tif', :sha, "
            "ST_MakeEnvelope(14.60, 10.20, 15.60, 12.20, 4326), 0.99) RETURNING id"
        ),
        {
            "s": src["D02"],
            "d": datetime(2024, 9, 20, 17, 20, tzinfo=UTC),
            "sha": _sha("exemple-logone"),
        },
    ).scalar_one()
    # Septembre : pic, confirmé par DSWx. Octobre : décrue, vue par Sentinel-1 seul (confiance 60,
    # comme constaté par la collecte à Yagoua).
    for methode, largeur, confiance, dobs in (
        ("FUSION", 0.030, 90, datetime(2024, 9, 20, 17, 20, tzinfo=UTC)),
        ("DSWX", 0.026, 93, datetime(2024, 9, 20, 17, 20, tzinfo=UTC)),
        ("LOG_RATIO", 0.018, 60, datetime(2024, 10, 14, 17, 20, tzinfo=UTC)),
    ):
        carte = c.execute(
            text(
                "INSERT INTO flood.carte_inondation (evenement_id, methode, date_observation, "
                "chemin_raster, geom, confiance_moyenne) VALUES (:ev, :m, :dobs, :chemin, "
                "ST_Multi(ST_Union("
                "ST_Buffer(ST_GeomFromText(:logone, 4326), :l), "
                "ST_Buffer(ST_SetSRID(ST_MakePoint(14.97, 10.80), 4326), :l * 2))), :conf) "
                "RETURNING id"
            ),
            {
                "ev": ev,
                "m": methode,
                "dobs": dobs,
                "chemin": f"processed/exemple/logone_{methode}.tif",
                "logone": LOGONE,
                "l": largeur,
                "conf": confiance,
            },
        ).scalar_one()
        c.execute(
            text(
                "UPDATE flood.carte_inondation SET surface_ha = "
                "round((ST_Area(geom::geography) / 10000.0)::numeric, 2) WHERE id = :id"
            ),
            {"id": carte},
        )
        c.execute(
            text(
                "INSERT INTO flood.carte_inondation_acquisition (carte_id, acquisition_id) "
                "VALUES (:c, :a)"
            ),
            {"c": carte, "a": acq},
        )
    for moment, date_image in (
        ("avant", datetime(2023, 9, 21, 17, 20, tzinfo=UTC)),
        ("apres", datetime(2024, 9, 20, 17, 20, tzinfo=UTC)),
    ):
        c.execute(
            text(
                "INSERT INTO flood.image_evenement (evenement_id, moment, chemin_web, emprise, "
                "date_acquisition) VALUES (:ev, :m, :chemin, "
                "ST_MakeEnvelope(14.60, 10.20, 15.60, 12.20, 4326), :d)"
            ),
            {
                "ev": ev,
                "m": moment,
                "chemin": f"exemples/logone/{moment}.png",
                "d": date_image,
            },
        )
    for commune, verifiee in (
        ("Yagoua", True),
        ("Kaï-Kaï", True),
        ("Maga", True),
        ("Kousséri", False),
    ):
        c.execute(
            text(
                "INSERT INTO flood.reference_impact (evenement_id, quartier_id, quartier_texte, "
                "type_impact, nb_menages, source, url, date_consultation, saisi_par, verifie_par) "
                "VALUES (:ev, :q, :nom, 'deplacement', 800, 'Source fictive (exemple)', :url, "
                "'2024-09-25', :s, :v)"
            ),
            {
                "ev": ev,
                "q": qid[commune],
                "nom": commune,
                "s": saisie,
                "url": f"https://exemple.invalid/logone/{commune.lower()}",
                "v": verif if verifiee else None,
            },
        )
    calculer_statistiques(c, ev, "FUSION")

    for nom, *_, hand, _alt in COMMUNES_EXN:
        c.execute(
            text(
                "INSERT INTO flood.indice_vulnerabilite (quartier_id, version, score, composantes) "
                "VALUES (:q, 'exemple-exn-v1', :score, CAST(:comp AS jsonb))"
            ),
            {
                "q": qid[nom],
                "score": round(min(100.0, 45 + (3 - hand) * 15), 2),
                "comp": json.dumps({"hand": hand, "frequence_crues": 0.6}),
            },
        )
    modele = c.execute(
        text(
            "INSERT INTO flood.modele (zone_id, nom, usage, version, algorithme, variables, "
            "metriques, periode_apprentissage, chemin_artefact, sha256, actif) VALUES (:z, "
            "'seuils-bassin-exemple', 'prevision', '0.1', 'seuils', "
            '\'["pluie_bassin_30j", "hand"]\', \'{"note": "fictif"}\', '
            "'[2016-01-01,2024-01-01)', 'models/exemple_exn.json', :sha, true) RETURNING id"
        ),
        {"z": zone, "sha": _sha("modele-exemple-exn")},
    ).scalar_one()
    maintenant = datetime.now(UTC).replace(minute=0, second=0, microsecond=0)
    for emission, intensite in ((datetime(2024, 9, 5, tzinfo=UTC), 1.0), (maintenant, 0.1)):
        for nom, *_, hand, _alt in COMMUNES_EXN:
            for horizon in (24, 48, 72):
                prob = round(min(0.97, intensite * (0.45 + (3 - hand) / 5)), 3)
                niveau = "eleve" if prob >= 0.6 else "modere" if prob >= 0.3 else "faible"
                c.execute(
                    text(
                        "INSERT INTO flood.prevision_risque (quartier_id, date_emission, "
                        "date_cible, horizon_h, probabilite, niveau, facteurs, modele_id) "
                        "VALUES (:q, :e, :cible, :h, :p, :n, CAST(:f AS jsonb), :m)"
                    ),
                    {
                        "q": qid[nom],
                        "e": emission,
                        "cible": emission + timedelta(hours=horizon),
                        "h": horizon,
                        "p": prob,
                        "n": niveau,
                        "m": modele,
                        "f": json.dumps(
                            [
                                {"variable": "pluie_bassin_30j", "contribution": 0.6},
                                {"variable": "hand", "contribution": round(0.3 - hand / 10, 2)},
                            ]
                        ),
                    },
                )


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--remplacer", action="store_true", help="Écraser les données existantes")
    args = parser.parse_args()

    if os.environ.get("ENV", "dev") == "prod":
        print("Refusé : le jeu d'exemple ne se charge jamais en production.", file=sys.stderr)
        return 2
    url = os.environ.get("MIGRATOR_DATABASE_URL")
    if not url:
        print("MIGRATOR_DATABASE_URL est requis.", file=sys.stderr)
        return 2

    moteur = create_engine(url)
    with moteur.begin() as c:  # une seule transaction : tout ou rien
        existants = c.execute(text("SELECT count(*) FROM flood.quartier")).scalar_one()
        if existants and not args.remplacer:
            print(
                f"{existants} quartiers déjà présents. Relancer avec --remplacer pour écraser.",
                file=sys.stderr,
            )
            return 1
        charger(c)
    print("Jeu d'exemple chargé (données FICTIVES).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
