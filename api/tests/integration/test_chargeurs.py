"""Socle des chargeurs et chargeur du référentiel OSM (étape 10)."""

import copy
import json
import os
import shutil
from collections.abc import Iterator
from pathlib import Path
from typing import Any

import pytest
from sqlalchemy import Engine, create_engine, text

from app.chargeurs import referentiel
from app.chargeurs.commun import ErreurChargement, executer
from tests.conftest import BASE_DISPONIBLE

pytestmark = pytest.mark.skipif(not BASE_DISPONIBLE, reason="base de test non configurée")
OSM = Path(__file__).parent.parent / "donnees" / "osm"


@pytest.fixture
def moteur() -> Iterator[Engine]:
    m = create_engine(os.environ["TEST_PIPELINE_URL"])
    yield m
    with m.begin() as c:  # nettoyage des arrondissements de test
        c.execute(
            text(
                "DELETE FROM quartier WHERE arrondissement_id IN "
                "(SELECT id FROM arrondissement WHERE code LIKE 'TST%')"
            )
        )
        c.execute(text("DELETE FROM arrondissement WHERE code LIKE 'TST%'"))
    m.dispose()


def _compter(m: Engine) -> dict[str, int]:
    with m.connect() as c:
        r = c.execute(
            text(
                "SELECT (SELECT count(*) FROM arrondissement WHERE code LIKE 'TST%') AS a, "
                "(SELECT count(*) FROM quartier q JOIN arrondissement a "
                "ON a.id = q.arrondissement_id WHERE a.code LIKE 'TST%') AS q"
            )
        ).one()
    return {"arrondissements": r.a, "quartiers": r.q}


def _dernier_run(m: Engine) -> Any:
    with m.connect() as c:
        return c.execute(
            text(
                "SELECT statut, parametres FROM pipeline_run WHERE etape = 'charger_referentiel' "
                "ORDER BY debut DESC NULLS LAST LIMIT 1"
            )
        ).one()


def _copie(tmp_path: Path, modifier: Any = None, fichier: str = "quartiers.geojson") -> Path:
    dossier = tmp_path / "osm"
    shutil.copytree(OSM, dossier)
    if modifier is not None:
        chemin = dossier / fichier
        donnees = json.loads(chemin.read_text())
        modifier(donnees)
        chemin.write_text(json.dumps(donnees))
    return dossier


def test_chargement_et_unite_arrondissement_entier(moteur: Engine) -> None:
    rapport = executer(moteur, "charger_referentiel", referentiel.charger, OSM)
    assert rapport.compteurs == {
        "arrondissements": 2,
        "quartiers": 2,
        "unites_arrondissement_entier": 1,
    }
    assert any("arrondissement test b" in a.lower() for a in rapport.avertissements)
    with moteur.connect() as c:
        zone = c.execute(
            text(
                "SELECT z.code FROM arrondissement a JOIN zone z ON z.id = a.zone_id "
                "WHERE a.code = 'TSTA'"
            )
        ).scalar()
    assert zone == "EXN"  # zone déduite de la position
    run = _dernier_run(moteur)
    assert run.statut == "succes" and run.parametres["compteurs"]["quartiers"] == 2


def test_idempotence(moteur: Engine) -> None:
    executer(moteur, "charger_referentiel", referentiel.charger, OSM)
    avant = _compter(moteur)
    executer(moteur, "charger_referentiel", referentiel.charger, OSM)
    assert _compter(moteur) == avant == {"arrondissements": 2, "quartiers": 3}


def test_mode_verification_n_ecrit_rien(moteur: Engine) -> None:
    rapport = executer(moteur, "charger_referentiel", referentiel.charger, OSM, verifier=True)
    assert rapport.compteurs["quartiers"] == 2
    assert _compter(moteur) == {"arrondissements": 0, "quartiers": 0}


def _papillon(d: dict[str, Any]) -> None:
    # Polygone en « nœud papillon » : il se recoupe lui-même, donc invalide.
    d["features"][1]["geometry"]["coordinates"] = [
        [[15.35, 11.30], [15.40, 11.40], [15.40, 11.30], [15.35, 11.40], [15.35, 11.30]]
    ]


def _hors_zone(d: dict[str, Any]) -> None:
    d["features"][0]["geometry"]["coordinates"] = [
        [[3.0, 6.0], [3.1, 6.0], [3.1, 6.1], [3.0, 6.1], [3.0, 6.0]]
    ]


def _projete(d: dict[str, Any]) -> None:
    d["features"][0]["geometry"]["coordinates"] = [
        [[500000, 1200000], [510000, 1200000], [510000, 1210000], [500000, 1200000]]
    ]


@pytest.mark.parametrize(
    ("modifier", "fichier", "attendu"),
    [
        (_papillon, "quartiers.geojson", "quartiers.geojson, entité n°2 : géométrie invalide"),
        (_hors_zone, "arrondissements.geojson", "hors des zones d'étude"),
        (_projete, "arrondissements.geojson", "hors EPSG:4326"),
        (
            lambda d: d["features"][0]["properties"].pop("nom"),
            "quartiers.geojson",
            "propriété « nom » absente",
        ),
        (
            lambda d: d["features"][0]["properties"].update(arrondissement_code="XXX"),
            "quartiers.geojson",
            "arrondissement « XXX » inconnu",
        ),
        (
            lambda d: d["features"].append(copy.deepcopy(d["features"][0])),
            "quartiers.geojson",
            "en double",
        ),
        (lambda d: d.update(type="Feature"), "quartiers.geojson", "FeatureCollection"),
    ],
)
def test_fichier_non_conforme_rien_n_est_ecrit(
    moteur: Engine, tmp_path: Path, modifier: Any, fichier: str, attendu: str
) -> None:
    dossier = _copie(tmp_path, modifier, fichier)
    with pytest.raises(ErreurChargement, match=attendu):
        executer(moteur, "charger_referentiel", referentiel.charger, dossier)
    # Tout ou rien : les arrondissements lus AVANT l'erreur ne sont pas restés en base.
    assert _compter(moteur) == {"arrondissements": 0, "quartiers": 0}
    run = _dernier_run(moteur)
    assert run.statut == "echec" and attendu.split(" : ")[-1][:15] in run.parametres["erreur"]


def test_dossier_introuvable(moteur: Engine, tmp_path: Path) -> None:
    with pytest.raises(ErreurChargement, match="introuvable"):
        executer(moteur, "charger_referentiel", referentiel.charger, tmp_path / "absent")
