"""Chargeur du référentiel géographique (OpenStreetMap, D10) : arrondissements et quartiers.

Dossier attendu (CONTRAT_DONNEES.md) :
    arrondissements.geojson  propriétés : code, nom
    quartiers.geojson        propriétés : nom, arrondissement_code, methode_contour (facultatif)

- La zone (DLA, EXN) est déduite de la position de chaque arrondissement.
- Mise à jour sur place (idempotent) : arrondissement par code, quartier par (nom, arrondissement).
- Un arrondissement sans aucun quartier reçoit une unité « arrondissement entier »
  (ex. Douala VI : OSM ne recense aucun point de quartier sur l'île de Manoka).
"""

from pathlib import Path

from sqlalchemy import Connection, text

from app.chargeurs.commun import (
    ErreurChargement,
    Rapport,
    geometrie_controlee,
    lire_geojson,
    propriete,
    zone_contenant,
)

METHODES = {"voronoi", "saisie_manuelle", "arrondissement"}


def charger(c: Connection, dossier: Path, rapport: Rapport) -> None:
    if not dossier.is_dir():
        raise ErreurChargement(f"Dossier introuvable : {dossier}")
    source = c.execute(text("SELECT id FROM source_donnee WHERE code = 'D10'")).scalar()

    # --- Arrondissements -----------------------------------------------------------------
    codes: dict[str, int] = {}
    fichier = dossier / "arrondissements.geojson"
    for i, f in enumerate(lire_geojson(fichier), start=1):
        ou = f"{fichier.name}, entité n°{i}"
        code = str(propriete(f, "code", ou))[:20]
        nom = str(propriete(f, "nom", ou))[:100]
        if code in codes:
            raise ErreurChargement(f"{ou} : code « {code} » en double")
        wkb = geometrie_controlee(c, f, ou)
        zone_id, _ = zone_contenant(c, wkb, ou)
        codes[code] = c.execute(
            text(
                "INSERT INTO arrondissement (zone_id, code, nom, geom, source_id) "
                "VALUES (:z, :code, :nom, ST_GeomFromEWKB(decode(:w, 'hex')), :s) "
                "ON CONFLICT (code) DO UPDATE SET zone_id = EXCLUDED.zone_id, "
                "nom = EXCLUDED.nom, geom = EXCLUDED.geom, source_id = EXCLUDED.source_id "
                "RETURNING id"
            ),
            {"z": zone_id, "code": code, "nom": nom, "w": wkb, "s": source},
        ).scalar_one()
        rapport.compter("arrondissements")
    if not codes:
        raise ErreurChargement(f"{fichier.name} : aucun arrondissement")

    # --- Quartiers -------------------------------------------------------------------------
    fichier = dossier / "quartiers.geojson"
    vus: set[tuple[str, int]] = set()
    for i, f in enumerate(lire_geojson(fichier), start=1):
        ou = f"{fichier.name}, entité n°{i}"
        nom = str(propriete(f, "nom", ou))[:150]
        code_arr = str(propriete(f, "arrondissement_code", ou))
        if code_arr not in codes:
            raise ErreurChargement(f"{ou} : arrondissement « {code_arr} » inconnu")
        methode = propriete(f, "methode_contour", ou, obligatoire=False) or "voronoi"
        if methode not in METHODES:
            raise ErreurChargement(f"{ou} : methode_contour « {methode} » invalide")
        cle = (nom.lower(), codes[code_arr])
        if cle in vus:
            raise ErreurChargement(f"{ou} : quartier « {nom} » en double dans {code_arr}")
        vus.add(cle)
        wkb = geometrie_controlee(c, f, ou)
        c.execute(
            text(
                "INSERT INTO quartier (nom, arrondissement_id, geom, methode_contour) "
                "VALUES (:nom, :a, ST_GeomFromEWKB(decode(:w, 'hex')), :m) "
                "ON CONFLICT (nom, arrondissement_id) DO UPDATE SET geom = EXCLUDED.geom, "
                "methode_contour = EXCLUDED.methode_contour"
            ),
            {"nom": nom, "a": codes[code_arr], "w": wkb, "m": methode},
        )
        rapport.compter("quartiers")

    # --- Arrondissements sans quartier : une unité « arrondissement entier » ---------------
    vides = c.execute(
        text(
            "SELECT a.id, a.nom FROM arrondissement a WHERE a.id = ANY(:ids) "
            "AND NOT EXISTS (SELECT 1 FROM quartier q WHERE q.arrondissement_id = a.id)"
        ),
        {"ids": list(codes.values())},
    ).all()
    for arr_id, nom_arr in vides:
        c.execute(
            text(
                "INSERT INTO quartier (nom, arrondissement_id, geom, methode_contour) "
                "SELECT :nom, id, geom, 'arrondissement' FROM arrondissement WHERE id = :id"
            ),
            {"nom": f"{nom_arr} (arrondissement entier)"[:150], "id": arr_id},
        )
        rapport.compter("unites_arrondissement_entier")
        rapport.avertissements.append(
            f"{nom_arr} : aucun quartier dans OSM, une unité couvrant tout l'arrondissement "
            "a été créée"
        )

    # Quartiers présents en base mais absents du fichier : signalés, jamais supprimés
    # (ils peuvent porter des statistiques ou des prévisions).
    orphelins = c.execute(
        text(
            "SELECT count(*) FROM quartier WHERE arrondissement_id = ANY(:ids) "
            "AND methode_contour <> 'arrondissement' AND NOT (lower(nom) || '|' || "
            "arrondissement_id::text = ANY(:cles))"
        ),
        {"ids": list(codes.values()), "cles": [f"{n}|{a}" for n, a in vus]},
    ).scalar_one()
    if orphelins:
        rapport.avertissements.append(
            f"{orphelins} quartier(s) en base absent(s) du fichier : conservé(s)"
        )
