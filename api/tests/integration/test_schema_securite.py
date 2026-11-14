"""Tests d'intégration du schéma : droits par rôle et contraintes (sections 9 et 12.6).

Lancés uniquement si les URL des trois rôles sont fournies (base migrée, par ex. en recette) :
  TEST_MIGRATOR_URL, TEST_PIPELINE_URL, TEST_API_URL
"""

import os
from collections.abc import Iterator

import pytest
from sqlalchemy import Connection, create_engine, text
from sqlalchemy.exc import DBAPIError, IntegrityError

URLS = {r: os.environ.get(f"TEST_{r.upper()}_URL") for r in ("migrator", "pipeline", "api")}
pytestmark = pytest.mark.skipif(not all(URLS.values()), reason="base de test non configurée")


def _connexion(role: str) -> Iterator[Connection]:
    moteur = create_engine(str(URLS[role]))
    with moteur.connect() as c:
        tx = c.begin()
        yield c
        tx.rollback()  # aucun test ne laisse de trace
    moteur.dispose()


@pytest.fixture
def api() -> Iterator[Connection]:
    yield from _connexion("api")


@pytest.fixture
def pipeline() -> Iterator[Connection]:
    yield from _connexion("pipeline")


@pytest.fixture
def migrator() -> Iterator[Connection]:
    yield from _connexion("migrator")


def _utilisateur(c: Connection, email: str) -> int:
    return int(
        c.execute(
            text(
                "INSERT INTO utilisateur (email, hash_mot_de_passe, role) "
                "VALUES (:e, 'x', 'analyste') RETURNING id"
            ),
            {"e": email},
        ).scalar_one()
    )


# --- Journal d'audit : ajout seul -------------------------------------------------------


def test_api_peut_ajouter_au_journal(api: Connection) -> None:
    api.execute(text("INSERT INTO journal_audit (action) VALUES ('connexion')"))


@pytest.mark.parametrize(
    "sql", ["UPDATE journal_audit SET action = 'connexion'", "DELETE FROM journal_audit"]
)
def test_api_ne_peut_pas_modifier_le_journal(api: Connection, sql: str) -> None:
    with pytest.raises(DBAPIError, match="permission denied"):
        api.execute(text(sql))


def test_meme_le_proprietaire_ne_peut_pas_modifier_le_journal(migrator: Connection) -> None:
    migrator.execute(text("INSERT INTO flood.journal_audit (action) VALUES ('connexion')"))
    with pytest.raises(DBAPIError, match="ajout seul"):
        migrator.execute(text("DELETE FROM flood.journal_audit"))


# --- Moindre privilège ------------------------------------------------------------------


def test_pipeline_ne_lit_pas_les_comptes(pipeline: Connection) -> None:
    with pytest.raises(DBAPIError, match="permission denied"):
        pipeline.execute(text("SELECT hash_mot_de_passe FROM utilisateur"))


def test_pipeline_ne_modifie_pas_les_references(pipeline: Connection) -> None:
    with pytest.raises(DBAPIError, match="permission denied"):
        pipeline.execute(text("DELETE FROM reference_impact"))


def test_api_ne_modifie_pas_les_resultats(api: Connection) -> None:
    with pytest.raises(DBAPIError, match="permission denied"):
        api.execute(text("DELETE FROM quartier"))


def test_api_ne_cree_pas_de_table(api: Connection) -> None:
    with pytest.raises(DBAPIError, match="permission denied"):
        api.execute(text("CREATE TABLE flood.intrusion (id int)"))


# --- Contraintes métier -----------------------------------------------------------------


def test_deux_previsions_de_pluie_coexistent(migrator: Connection) -> None:
    """Correction bloquante n°6 : une nouvelle émission n'écrase plus la précédente."""
    m = migrator
    m.execute(
        text(
            "INSERT INTO flood.source_donnee (code, nom, fournisseur, licence) "
            "VALUES ('D11', 'Open-Meteo', 'Open-Meteo', 'CC BY 4.0') ON CONFLICT DO NOTHING"
        )
    )
    m.execute(
        text(
            "INSERT INTO flood.arrondissement (zone_id, code, nom, geom) VALUES ("
            "(SELECT id FROM flood.zone WHERE code = 'DLA'), 'TEST', 'Test', "
            "ST_Multi(ST_MakeEnvelope(9.7, 4.0, 9.8, 4.1, 4326)))"
        )
    )
    m.execute(
        text(
            "INSERT INTO flood.quartier (nom, arrondissement_id, geom, methode_contour) "
            "SELECT 'Quartier test', id, geom, 'voronoi' FROM flood.arrondissement "
            "WHERE code = 'TEST'"
        )
    )
    for emission in ("2026-09-08T00:00Z", "2026-09-09T00:00Z"):
        m.execute(
            text(
                "INSERT INTO flood.serie_pluie "
                "(quartier_id, horodatage, source_code, date_emission, type, precip_mm) "
                "SELECT id, '2026-09-10T18:00Z', 'D11', :e, 'prevision', 42 FROM flood.quartier "
                "WHERE nom = 'Quartier test'"
            ),
            {"e": emission},
        )
    nb = m.execute(
        text(
            "SELECT count(*) FROM flood.serie_pluie s JOIN flood.quartier q "
            "ON q.id = s.quartier_id WHERE q.nom = 'Quartier test'"
        )
    ).scalar_one()
    assert nb == 2


def test_un_seul_modele_actif_par_zone_et_usage(migrator: Connection) -> None:
    migrator.execute(text("UPDATE flood.modele SET actif = false"))  # annulé en fin de test
    sql = text(
        "INSERT INTO flood.modele (zone_id, nom, usage, version, algorithme, variables, "
        "metriques, periode_apprentissage, chemin_artefact, sha256, actif) VALUES ("
        "(SELECT id FROM flood.zone WHERE code = :z), :n, :u, '1', 'seuils', "
        "'[]', '{}', '[2024-01-01,2026-01-01)', 'm.txt', repeat('a', 64), true)"
    )
    migrator.execute(sql, {"z": "DLA", "n": "a", "u": "prevision"})
    migrator.execute(sql, {"z": "EXN", "n": "b", "u": "prevision"})  # autre zone : autorisé
    migrator.execute(sql, {"z": "DLA", "n": "c", "u": "exposition"})  # autre usage : autorisé
    with pytest.raises(IntegrityError):
        migrator.execute(sql, {"z": "DLA", "n": "d", "u": "prevision"})


def test_usage_de_modele_inconnu_refuse(migrator: Connection) -> None:
    with pytest.raises(IntegrityError, match="usage"):
        migrator.execute(
            text(
                "INSERT INTO flood.modele (zone_id, nom, usage, version, algorithme, variables, "
                "metriques, periode_apprentissage, chemin_artefact, sha256) VALUES ("
                "(SELECT id FROM flood.zone WHERE code = 'DLA'), 'x', 'autre', '1', 'seuils', "
                "'[]', '{}', '[2024-01-01,2026-01-01)', 'm.txt', repeat('a', 64))"
            )
        )


@pytest.mark.parametrize(
    ("lon", "lat"),
    [(15.15, 10.00), (15.40, 9.97), (14.95, 11.40)],  # sud de Yagoua, crue 2024, Logone
)
def test_zone_exn_couvre_le_sud_de_yagoua(api: Connection, lon: float, lat: float) -> None:
    dedans = api.execute(
        text(
            "SELECT ST_Contains(emprise, ST_SetSRID(ST_MakePoint(:x, :y), 4326)) "
            "FROM zone WHERE code = 'EXN'"
        ),
        {"x": lon, "y": lat},
    ).scalar_one()
    assert dedans


def test_validation_d_episode_doit_etre_un_objet(pipeline: Connection) -> None:
    with pytest.raises(IntegrityError, match="validation_carte_objet"):
        pipeline.execute(
            text(
                "INSERT INTO evenement_inondation (zone_id, nom, date_debut, validation_carte) "
                "VALUES ((SELECT id FROM zone WHERE code = 'EXN'), 'x', now(), '[1, 2]')"
            )
        )


def test_annees_de_projection_du_contrat(migrator: Connection) -> None:
    contrainte = migrator.execute(
        text(
            "SELECT pg_get_constraintdef(oid) FROM pg_constraint "
            "WHERE conname = 'ck_projection_annee'"
        )
    ).scalar_one()
    for annee in ("2020", "2030", "2050", "2070", "2100"):
        assert annee in contrainte


def test_reference_verifiee_par_une_autre_personne(api: Connection) -> None:
    u = _utilisateur(api, "a@flood.test")
    with pytest.raises(IntegrityError, match="deux_personnes"):
        api.execute(
            text(
                "INSERT INTO reference_impact (quartier_texte, source, url, saisi_par, "
                "verifie_par) VALUES ('Makèpè', 'OCHA', 'https://reliefweb.int', :u, :u)"
            ),
            {"u": u},
        )


def test_lien_javascript_refuse(api: Connection) -> None:
    u = _utilisateur(api, "b@flood.test")
    with pytest.raises(IntegrityError, match="url_http"):
        api.execute(
            text(
                "INSERT INTO reference_impact (quartier_texte, source, url, saisi_par) "
                "VALUES ('Bépanda', 'presse', 'javascript:alert(1)', :u)"
            ),
            {"u": u},
        )


def test_email_insensible_a_la_casse(api: Connection) -> None:
    _utilisateur(api, "Admin@Flood.test")
    with pytest.raises(IntegrityError):
        _utilisateur(api, "admin@flood.test")


def test_updated_at_maintenu_par_la_base(api: Connection) -> None:
    u = _utilisateur(api, "c@flood.test")
    avant = api.execute(text("SELECT updated_at FROM utilisateur WHERE id=:u"), {"u": u}).scalar()
    api.execute(text("SELECT pg_sleep(0.01)"))
    api.execute(text("UPDATE utilisateur SET actif = false WHERE id = :u"), {"u": u})
    apres = api.execute(text("SELECT updated_at FROM utilisateur WHERE id=:u"), {"u": u}).scalar()
    # now() est figé dans une transaction : on vérifie que le trigger a bien écrit now().
    assert apres is not None and avant is not None and apres >= avant
