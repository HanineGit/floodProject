"""Chargeurs des projections, des références d'impact et de la pluie journalière.

Fichiers d'exemple au format exact du document de la collecte (sections 1.3 et 1.4). Chaque
test s'exécute dans une transaction ANNULÉE : le jeu d'exemple des autres tests est intact.
"""

import csv
import io
import json
import os
import shutil
from collections.abc import Callable, Iterator
from pathlib import Path

import pytest
from sqlalchemy import Connection, Engine, create_engine, text
from sqlalchemy.exc import DBAPIError

from app.chargeurs import pluie, projections, references
from app.chargeurs.commun import Chargeur, ErreurChargement, Rapport, executer
from tests.conftest import BASE_DISPONIBLE

pytestmark = pytest.mark.skipif(not BASE_DISPONIBLE, reason="base de test non configurée")
DONNEES = Path(__file__).parent.parent / "donnees" / "processed"
PROJECTIONS = DONNEES / "projections"


def _connexion(variable: str) -> Iterator[Connection]:
    moteur = create_engine(os.environ[variable])
    with moteur.connect() as c:
        tx = c.begin()
        yield c
        tx.rollback()
    moteur.dispose()


@pytest.fixture
def c() -> Iterator[Connection]:
    yield from _connexion("TEST_PIPELINE_URL")


@pytest.fixture
def migrator() -> Iterator[Connection]:
    yield from _connexion("TEST_MIGRATOR_URL")


@pytest.fixture
def moteur() -> Iterator[Engine]:
    m = create_engine(os.environ["TEST_PIPELINE_URL"])
    yield m
    m.dispose()


def _charger(c: Connection, chargeur: Chargeur, chemin: Path) -> Rapport:
    rapport = Rapport()
    chargeur(c, chemin, rapport)
    return rapport


# --- Projections --------------------------------------------------------------------------


def test_projections_couches_quartiers_et_resume(c: Connection) -> None:
    rapport = _charger(c, projections.charger, PROJECTIONS)
    assert rapport.compteurs == {
        "couches": 2,
        "polygones": 3,
        "quartiers_exposes": 3,
        "resume": 1,
    }
    p = c.execute(
        text(
            "SELECT id, montee_mer_m, niveau_eau_m, population, surface_ha FROM projection "
            "WHERE annee = 2050 AND ssp = 'SSP2-4.5' AND borne = 'mediane' "
            "AND scenario_mangrove = 'tendance'"
        )
    ).one()
    assert (float(p.montee_mer_m), float(p.niveau_eau_m), p.population) == (0.23, 1.41, 730)
    assert 80 < float(p.surface_ha) < 100  # recalculée en PostGIS
    premier = c.execute(
        text(
            "SELECT q.nom FROM projection_quartier pq JOIN quartier q ON q.id = pq.quartier_id "
            "WHERE pq.projection_id = :p ORDER BY pq.surface_ha DESC LIMIT 1"
        ),
        {"p": p.id},
    ).scalar()
    assert premier == "Bonabéri"
    reference = c.execute(text("SELECT count(*) FROM projection WHERE annee = 2020")).scalar()
    assert reference == 1  # 2020 = référence « aujourd'hui »
    resume = c.execute(text("SELECT contenu FROM projection_resume")).scalar()
    assert resume["pleine_mer_reference_m"] == 1.18


def test_projections_totaux_officiels_du_resume(c: Connection, tmp_path: Path) -> None:
    """Les totaux de resume.json (toutes cellules) priment sur le recalcul des polygones."""
    dossier = _copie_projections(tmp_path)
    resume = json.loads((dossier / "resume.json").read_text())
    resume["projections"] = [
        {
            "annee": 2050,
            "ssp": "ssp245",
            "borne": "mediane",
            "surface_ha": 825.8,
            "population": 8036,
        }
    ]
    (dossier / "resume.json").write_text(json.dumps(resume))
    rapport = _charger(c, projections.charger, dossier)
    assert rapport.compteurs["totaux_officiels"] == 1
    assert any("1 couche(s) sans total" in a for a in rapport.avertissements)  # 2020
    p = c.execute(
        text(
            "SELECT surface_ha, population FROM projection WHERE annee = 2050 "
            "AND ssp = 'SSP2-4.5' AND borne = 'mediane' AND scenario_mangrove = 'tendance'"
        )
    ).one()
    assert (float(p.surface_ha), p.population) == (825.8, 8036)


def test_projections_sans_totaux_recalculees_avec_avertissement(c: Connection) -> None:
    rapport = _charger(c, projections.charger, PROJECTIONS)
    assert any("sans liste « projections »" in a for a in rapport.avertissements)


def test_projections_relancees_sans_doublon(c: Connection) -> None:
    _charger(c, projections.charger, PROJECTIONS)
    _charger(c, projections.charger, PROJECTIONS)
    assert c.execute(text("SELECT count(*) FROM projection WHERE annee = 2020")).scalar() == 1
    assert (
        c.execute(
            text(
                "SELECT count(*) FROM projection_quartier pq JOIN projection p "
                "ON p.id = pq.projection_id WHERE p.annee = 2020"
            )
        ).scalar()
        == 1
    )


def _copie_projections(tmp_path: Path) -> Path:
    dossier = tmp_path / "projections"
    shutil.copytree(PROJECTIONS, dossier)
    return dossier


def _modifier_couche(dossier: Path, nom: str, modifier: Callable[[dict], None]) -> None:  # type: ignore[type-arg]
    chemin = dossier / nom
    donnees = json.loads(chemin.read_text())
    modifier(donnees)
    chemin.write_text(json.dumps(donnees))


COUCHE = "2050_ssp245_mediane_pleine-mer.geojson"


def test_projection_nom_de_fichier_invalide(c: Connection, tmp_path: Path) -> None:
    dossier = _copie_projections(tmp_path)
    (dossier / COUCHE).rename(dossier / "2050_ssp370_mediane_pleine-mer.geojson")
    with pytest.raises(ErreurChargement, match="nom attendu"):
        _charger(c, projections.charger, dossier)


def test_projection_annee_hors_liste(c: Connection, tmp_path: Path) -> None:
    dossier = _copie_projections(tmp_path)
    (dossier / COUCHE).rename(dossier / "2040_ssp245_mediane_pleine-mer.geojson")
    with pytest.raises(ErreurChargement, match="année 2040"):
        _charger(c, projections.charger, dossier)


def test_projection_montee_incoherente(c: Connection, tmp_path: Path) -> None:
    dossier = _copie_projections(tmp_path)
    _modifier_couche(
        dossier, COUCHE, lambda d: d["features"][1]["properties"].update(montee_mer_m=0.5)
    )
    with pytest.raises(ErreurChargement, match="varie"):
        _charger(c, projections.charger, dossier)


def test_projection_hors_zone_douala(c: Connection, tmp_path: Path) -> None:
    dossier = _copie_projections(tmp_path)

    def deplacer(d: dict) -> None:  # type: ignore[type-arg]
        for f in d["features"]:
            f["geometry"]["coordinates"] = [
                [[x + 5.5, y + 6.3] for x, y in anneau] for anneau in f["geometry"]["coordinates"]
            ]

    _modifier_couche(dossier, COUCHE, deplacer)
    with pytest.raises(ErreurChargement, match="pas dans la zone DLA"):
        _charger(c, projections.charger, dossier)


def test_projection_quartier_sans_couche(c: Connection, tmp_path: Path) -> None:
    dossier = _copie_projections(tmp_path)
    chemin = dossier / "quartiers_exposes.csv"
    chemin.write_text(chemin.read_text().replace("2020,ssp245", "2100,ssp585", 1))
    with pytest.raises(ErreurChargement, match=r"aucune couche 2100 SSP5-8\.5"):
        _charger(c, projections.charger, dossier)


# --- Références d'impact ------------------------------------------------------------------


def test_references_a_verifier_et_verifie_par_ignore(c: Connection) -> None:
    rapport = _charger(c, references.charger, DONNEES)
    assert rapport.compteurs["references_ajoutee"] == 3
    assert rapport.compteurs["references_sans_quartier"] == 1
    assert any("verifie_par ignoré sur 1" in a for a in rapport.avertissements)
    lignes = c.execute(
        text(
            "SELECT quartier_texte, type_impact, verifie_par, quartier_id, evenement_id "
            "FROM reference_impact WHERE source LIKE '%(TEST)' ORDER BY url"
        )
    ).all()
    assert all(x.verifie_par is None for x in lignes)  # toutes « à vérifier »
    assert lignes[1].type_impact == "menages_touches"
    assert lignes[0].quartier_id is not None and lignes[0].evenement_id is not None


def test_references_relancees_sans_doublon(c: Connection) -> None:
    _charger(c, references.charger, DONNEES)
    rapport = _charger(c, references.charger, DONNEES)
    assert rapport.compteurs["references_mise_a_jour"] == 3
    total = c.execute(
        text("SELECT count(*) FROM reference_impact WHERE source LIKE '%(TEST)'")
    ).scalar()
    assert total == 3


def test_reference_verifiee_jamais_modifiee_par_un_import(
    migrator: Connection, tmp_path: Path
) -> None:
    _charger(migrator, references.charger, DONNEES)
    verificateur = migrator.execute(
        text(
            "INSERT INTO utilisateur (email, hash_mot_de_passe, role) "
            "VALUES ('verif-test@floodproject.cm', 'x', 'analyste') RETURNING id"
        )
    ).scalar()
    migrator.execute(
        text("UPDATE reference_impact SET verifie_par = :v WHERE url LIKE '%test-1'"),
        {"v": verificateur},
    )
    fichier = tmp_path / "references_impact.csv"
    fichier.write_text((DONNEES / "references_impact.csv").read_text().replace(",120,", ",9999,"))
    rapport = _charger(migrator, references.charger, fichier)
    assert rapport.compteurs["references_deja_verifiee"] == 1
    menages = migrator.execute(
        text("SELECT nb_menages FROM reference_impact WHERE url LIKE '%test-1'")
    ).scalar()
    assert menages == 120


def test_pipeline_ne_peut_que_passer_par_la_fonction(c: Connection) -> None:
    with pytest.raises(DBAPIError, match="permission denied"):
        c.execute(text("UPDATE reference_impact SET verifie_par = saisi_par"))


@pytest.mark.parametrize(
    ("remplacer", "par", "message"),
    [
        (",inondation,", ",inondee,", "type_impact"),
        ("https://exemple.invalid/test-1", "javascript:alert(1)", "url http"),
        ("2026-09-12,Bonamoussadi", "12/09/2026,Bonamoussadi", "n'est pas une date"),
    ],
)
def test_reference_non_conforme(
    c: Connection, tmp_path: Path, remplacer: str, par: str, message: str
) -> None:
    fichier = tmp_path / "references_impact.csv"
    fichier.write_text((DONNEES / "references_impact.csv").read_text().replace(remplacer, par, 1))
    with pytest.raises(ErreurChargement, match=message):
        _charger(c, references.charger, fichier)


# --- Pluie journalière ----------------------------------------------------------------------


def test_pluie_journaliere(c: Connection) -> None:
    rapport = _charger(c, pluie.charger, DONNEES)
    assert rapport.compteurs == {"jours": 12, "jours_episode": 2}
    jour = c.execute(
        text("SELECT pluie_max_mm, episode FROM pluie_zone WHERE jour = '2026-09-12'")
    ).one()
    assert (float(jour.pluie_max_mm), jour.episode) == (148.0, True)


def _csv_pluie(tmp_path: Path, modifier: Callable[[list[dict[str, str]]], None]) -> Path:
    lecteur = csv.DictReader(io.StringIO((DONNEES / "pluie_journaliere.csv").read_text()))
    lignes = list(lecteur)
    modifier(lignes)
    sortie = io.StringIO()
    w = csv.DictWriter(sortie, fieldnames=lecteur.fieldnames or [], lineterminator="\n")
    w.writeheader()
    w.writerows(lignes)
    fichier = tmp_path / "pluie_journaliere.csv"
    fichier.write_text(sortie.getvalue())
    return fichier


@pytest.mark.parametrize(
    ("modifier", "message"),
    [
        (lambda lignes: lignes[0].update(episode="oui"), "0 ou 1"),
        (lambda lignes: lignes[0].update(pluie_max_mm="1"), "inférieure"),
        (lambda lignes: lignes.append(dict(lignes[0])), "en double"),
        (lambda lignes: lignes[0].update(pluie_moyenne_mm="-3"), "hors de la plage"),
    ],
)
def test_pluie_non_conforme(
    c: Connection,
    tmp_path: Path,
    modifier: Callable[[list[dict[str, str]]], None],
    message: str,
) -> None:
    with pytest.raises(ErreurChargement, match=message):
        _charger(c, pluie.charger, _csv_pluie(tmp_path, modifier))


def test_verification_seule_n_ecrit_rien(moteur: Engine) -> None:
    for etape, chargeur, chemin in (
        ("charger_projections", projections.charger, PROJECTIONS),
        ("charger_references", references.charger, DONNEES),
        ("charger_pluie", pluie.charger, DONNEES),
    ):
        executer(moteur, etape, chargeur, chemin, verifier=True)
    with moteur.connect() as c:
        assert (
            c.execute(
                text("SELECT count(*) FROM reference_impact WHERE source LIKE '%(TEST)'")
            ).scalar()
            == 0
        )
        assert c.execute(text("SELECT count(*) FROM projection WHERE annee = 2020")).scalar() == 0
