"""Enchaînement des chargeurs (charger tout) et demandes de l'administration (charger demandes)."""

import os
import shutil
from collections.abc import Iterator
from pathlib import Path

import pytest
from sqlalchemy import Engine, create_engine, text

from app.chargeurs.orchestration import (
    CHARGEMENTS,
    charger_plusieurs,
    executer_demandes,
    executer_etape,
)
from tests.conftest import BASE_DISPONIBLE

pytestmark = pytest.mark.skipif(not BASE_DISPONIBLE, reason="base de test non configurée")
DONNEES = Path(__file__).parent.parent / "donnees"


@pytest.fixture
def racine(tmp_path: Path) -> Path:
    """Arborescence data/ complète, construite à partir des fichiers d'exemple."""
    (tmp_path / "interim").mkdir()
    shutil.copytree(DONNEES / "osm", tmp_path / "interim" / "D10")
    shutil.copytree(DONNEES / "processed", tmp_path / "processed")
    shutil.copytree(DONNEES / "evenements", tmp_path / "processed" / "evenements")
    return tmp_path


def _nettoyer(m: Engine) -> None:
    with m.begin() as c:
        ids = "SELECT id FROM evenement_inondation WHERE nom LIKE 'TEST %'"
        for table in ("stat_quartier_evenement", "image_evenement", "carte_inondation"):
            c.execute(text(f"DELETE FROM {table} WHERE evenement_id IN ({ids})"))  # noqa: S608
        c.execute(text("DELETE FROM evenement_inondation WHERE nom LIKE 'TEST %'"))
        c.execute(text("DELETE FROM acquisition WHERE identifiant_produit LIKE 'TEST_%'"))
        c.execute(text("DELETE FROM pipeline_run WHERE statut = 'en_attente'"))


@pytest.fixture
def moteur() -> Iterator[Engine]:
    m = create_engine(os.environ["TEST_PIPELINE_URL"])
    _nettoyer(m)
    yield m
    _nettoyer(m)
    m.dispose()


def _demande(m: Engine, etape: str) -> str:
    with m.begin() as c:
        return str(
            c.execute(
                text(
                    "INSERT INTO pipeline_run (etape, statut, parametres) "
                    "VALUES (:e, 'en_attente', '{}') RETURNING id"
                ),
                {"e": etape},
            ).scalar_one()
        )


def _run(m: Engine, run_id: str) -> tuple[str, dict]:  # type: ignore[type-arg]
    with m.connect() as c:
        r = c.execute(
            text("SELECT statut, parametres FROM pipeline_run WHERE id = :id"), {"id": run_id}
        ).one()
    return r.statut, r.parametres


def test_tout_en_verification(moteur: Engine, racine: Path) -> None:
    bilan = charger_plusieurs(moteur, list(CHARGEMENTS), racine, verifier=True)
    assert [r.nom for r in bilan.resultats] == list(CHARGEMENTS)  # ordre respecté
    assert all(r.statut == "succes" for r in bilan.resultats) and bilan.reussi
    with moteur.connect() as c:
        assert c.execute(text("SELECT count(*) FROM modele WHERE nom LIKE 'test-%'")).scalar() == 0


def test_entrees_absentes_ignorees(moteur: Engine, tmp_path: Path) -> None:
    (tmp_path / "processed").mkdir()
    shutil.copy(DONNEES / "processed" / "pluie_journaliere.csv", tmp_path / "processed")
    bilan = charger_plusieurs(moteur, list(CHARGEMENTS), tmp_path, verifier=True)
    statuts = {r.nom: r.statut for r in bilan.resultats}
    assert statuts["pluie"] == "succes"
    assert {s for n, s in statuts.items() if n != "pluie"} == {"absent"}


def test_arret_au_premier_echec(moteur: Engine, racine: Path) -> None:
    (racine / "processed" / "quartiers_indicateurs.csv").write_text("colonne\n1\n")
    bilan = charger_plusieurs(moteur, list(CHARGEMENTS), racine, verifier=True)
    noms = [r.nom for r in bilan.resultats]
    assert noms[-1] == "vulnerabilite" and bilan.resultats[-1].statut == "echec"
    assert "previsions" not in noms and not bilan.reussi


def test_demande_de_l_administration_executee(moteur: Engine, racine: Path) -> None:
    demande = _demande(moteur, "detect")
    bilans = executer_demandes(moteur, racine)
    assert list(bilans) == ["detect"] and bilans["detect"].reussi
    statut, parametres = _run(moteur, demande)
    assert statut == "succes"
    assert parametres["chargements"]["evenements"]["compteurs"]["episodes"] == 2


def test_demande_sans_resultat_a_charger(moteur: Engine, tmp_path: Path) -> None:
    demande = _demande(moteur, "project")
    bilan = executer_etape(moteur, "project", tmp_path)  # aucun fichier de projection
    assert not bilan.reussi
    statut, parametres = _run(moteur, demande)
    assert statut == "echec"
    assert "pipeline run --rm pipeline project" in parametres["erreur"]


def test_aucune_demande(moteur: Engine, racine: Path) -> None:
    assert executer_demandes(moteur, racine) == {}
