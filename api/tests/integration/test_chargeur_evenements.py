"""Chargeur des épisodes radar (document de la collecte du 14/11, section 1.2).

Fichiers d'exemple : tests/donnees/evenements/ (un épisode Sentinel-1 validé par une carte
officielle, un épisode NISAR sans carte officielle), au format exact du document.
"""

import json
import os
import shutil
from collections.abc import Callable, Iterator
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, create_engine, text

from app.chargeurs import evenements
from app.chargeurs.commun import ErreurChargement, executer
from tests.conftest import BASE_DISPONIBLE

pytestmark = pytest.mark.skipif(not BASE_DISPONIBLE, reason="base de test non configurée")
DONNEES = Path(__file__).parent.parent / "donnees" / "evenements"
ETAPE = "charger_evenements"


def _nettoyer(m: Engine) -> None:
    with m.begin() as c:
        ids = "SELECT id FROM evenement_inondation WHERE nom LIKE 'TEST %'"
        c.execute(text(f"DELETE FROM stat_quartier_evenement WHERE evenement_id IN ({ids})"))  # noqa: S608
        c.execute(text(f"DELETE FROM image_evenement WHERE evenement_id IN ({ids})"))  # noqa: S608
        c.execute(text(f"DELETE FROM carte_inondation WHERE evenement_id IN ({ids})"))  # noqa: S608
        c.execute(text("DELETE FROM evenement_inondation WHERE nom LIKE 'TEST %'"))
        c.execute(text("DELETE FROM acquisition WHERE identifiant_produit LIKE 'TEST_%'"))


@pytest.fixture
def moteur() -> Iterator[Engine]:
    m = create_engine(os.environ["TEST_PIPELINE_URL"])
    _nettoyer(m)
    yield m
    _nettoyer(m)
    m.dispose()


def _episode(m: Engine, code: str) -> Any:
    with m.connect() as c:
        return (
            c.execute(
                text(
                    "SELECT id, statut, capteur, validation_carte, comparaison_capteurs, "
                    "surfaces_ha, reference_sans_crue FROM evenement_inondation "
                    "WHERE code_collecte = :c"
                ),
                {"c": code},
            )
            .mappings()
            .first()
        )


def _compter(m: Engine) -> dict[str, int]:
    with m.connect() as c:
        r = c.execute(
            text(
                "SELECT (SELECT count(*) FROM evenement_inondation WHERE nom LIKE 'TEST %') AS e, "
                "(SELECT count(*) FROM carte_inondation c JOIN evenement_inondation e "
                " ON e.id = c.evenement_id WHERE e.nom LIKE 'TEST %') AS c, "
                "(SELECT count(*) FROM image_evenement i JOIN evenement_inondation e "
                " ON e.id = i.evenement_id WHERE e.nom LIKE 'TEST %') AS i, "
                "(SELECT count(*) FROM acquisition WHERE identifiant_produit LIKE 'TEST_%') AS a"
            )
        ).one()
    return {"episodes": r.e, "cartes": r.c, "images": r.i, "acquisitions": r.a}


def _dernier_run(m: Engine) -> Any:
    with m.connect() as c:
        return c.execute(
            text(
                "SELECT statut, parametres FROM pipeline_run WHERE etape = :e "
                "ORDER BY debut DESC NULLS LAST LIMIT 1"
            ),
            {"e": ETAPE},
        ).one()


# --- Chargement conforme ------------------------------------------------------------------


def test_chargement_des_deux_episodes(moteur: Engine) -> None:
    rapport = executer(moteur, ETAPE, evenements.charger, DONNEES)
    assert rapport.compteurs["episodes"] == 2
    assert rapport.compteurs["polygones"] == 4  # dont un au sud de Yagoua (9,98 N)
    assert rapport.compteurs["cartes_FUSION"] == 2
    assert rapport.compteurs["cartes_VEG_INONDEE"] == 1  # seul 2024 a de la végétation
    assert rapport.compteurs["acquisitions"] == 4 and rapport.compteurs["images"] == 4

    s1 = _episode(moteur, "EXN-20241018")
    assert s1["statut"] == "brouillon"  # publication par un administrateur
    assert s1["validation_carte"]["precision"] == 0.748
    assert s1["validation_carte"]["rappel"] == 0.556
    assert "episode" not in s1["validation_carte"]  # seuls les champs connus sont gardés

    nisar = _episode(moteur, "EXN-20261019")
    assert nisar["validation_carte"] is None and nisar["capteur"] == "NISAR"
    assert nisar["comparaison_capteurs"]["f1"] == 0.35
    assert nisar["surfaces_ha"] == {"eau_libre_ha": 1074.0, "vegetation_inondee_ha": 1109.0}
    assert str(nisar["reference_sans_crue"]) == "2026-06-21"


def test_acquisitions_sentinel1_et_nisar(moteur: Engine) -> None:
    executer(moteur, ETAPE, evenements.charger, DONNEES)
    with moteur.connect() as c:
        lignes = {
            r.identifiant_produit: r
            for r in c.execute(
                text(
                    "SELECT identifiant_produit, capteur, produit, direction, sha256, "
                    "chemin_fichier FROM acquisition WHERE identifiant_produit LIKE 'TEST_%'"
                )
            )
        }
    s1 = lignes["TEST_OPERA_L2_RTC-S1_T101_20241018T171500Z_S1A_30_v1.0"]
    assert (s1.capteur, s1.produit, s1.direction) == ("S1A", "RTC-S1", None)  # « Sentinel-1 »
    nisar = lignes["TEST_NISAR_L2_GCOV_101_20261019"]
    assert nisar.sha256 is None and nisar.chemin_fichier.startswith("https://")
    assert nisar.direction == "ascendante"


def test_idempotent_et_statut_conserve(moteur: Engine) -> None:
    executer(moteur, ETAPE, evenements.charger, DONNEES)
    avant = _compter(moteur)
    with moteur.begin() as c:  # un administrateur publie l'épisode
        c.execute(
            text("UPDATE evenement_inondation SET statut = 'valide' WHERE code_collecte = :c"),
            {"c": "EXN-20241018"},
        )
    executer(moteur, ETAPE, evenements.charger, DONNEES)
    assert _compter(moteur) == avant
    assert _episode(moteur, "EXN-20241018")["statut"] == "valide"


def test_un_seul_episode(moteur: Engine) -> None:
    executer(moteur, ETAPE, evenements.charger, DONNEES / "20261019")
    assert _compter(moteur)["episodes"] == 1


def test_mode_verification_n_ecrit_rien(moteur: Engine) -> None:
    rapport = executer(moteur, ETAPE, evenements.charger, DONNEES, verifier=True)
    assert rapport.compteurs["episodes"] == 2
    assert _compter(moteur) == {"episodes": 0, "cartes": 0, "images": 0, "acquisitions": 0}


def test_publie_et_servi_par_l_api(moteur: Engine) -> None:
    executer(moteur, ETAPE, evenements.charger, DONNEES)
    ev = _episode(moteur, "EXN-20241018")["id"]
    with moteur.begin() as c:
        c.execute(
            text("UPDATE evenement_inondation SET statut = 'valide' WHERE id = :id"), {"id": ev}
        )
    from app.main import app

    with TestClient(app) as client:
        v1 = f"/api/v1/evenements/{ev}"
        validation = client.get(v1 + "/validation").json()
        assert validation["carte_officielle"]["f1"] == 0.638
        images = {i["moment"]: i for i in client.get(v1 + "/images").json()}
        assert images["apres"]["url"] == "/static/evenements/20241018/apres.png"
        assert images["avant"]["emprise"] == [15.0, 9.95, 15.5, 10.5]
        emprise = client.get(v1 + "/emprise").json()["features"][0]["properties"]
        assert emprise["methode"] == "FUSION" and float(emprise["confiance_moyenne"]) > 60
        assert client.get(v1 + "/emprise", params={"methode": "VEG_INONDEE"}).status_code == 200


# --- Fichiers non conformes : rien n'est écrit ----------------------------------------------


def _copie(tmp_path: Path, fichier: str, modifier: Callable[[Any], Any]) -> Path:
    dossier = tmp_path / "evenements"
    shutil.copytree(DONNEES, dossier)
    chemin = dossier / "20241018" / fichier
    if chemin.suffix == ".csv":
        chemin.write_text(modifier(chemin.read_text()))
    elif chemin.suffix == ".png":
        chemin.write_bytes(modifier(chemin.read_bytes()))
    else:
        donnees = json.loads(chemin.read_text())
        resultat = modifier(donnees)
        chemin.write_text(json.dumps(donnees if resultat is None else resultat))
    return dossier


def _premier_polygone(d: Any) -> dict[str, Any]:
    return d["features"][0]  # type: ignore[no-any-return]


EMPRISE = "emprise_FUSION_20241018.geojson"
CAS_NON_CONFORMES: list[tuple[str, Callable[[Any], Any], str]] = [
    (
        EMPRISE,
        lambda d: _premier_polygone(d).update(
            geometry={
                "type": "Polygon",
                "coordinates": [
                    [[9.7, 4.05], [9.71, 4.05], [9.71, 4.06], [9.7, 4.06], [9.7, 4.05]]
                ],
            }
        ),
        "zone DLA, épisode en EXN",
    ),
    (
        EMPRISE,
        lambda d: _premier_polygone(d)["properties"].update(type="nuage"),
        "type « nuage » inconnu",
    ),
    (
        EMPRISE,
        lambda d: _premier_polygone(d)["properties"].update(confiance=140),
        "hors de la plage",
    ),
    (
        EMPRISE,
        lambda d: _premier_polygone(d)["properties"].update(methode="DSWX"),
        "méthode différente",
    ),
    ("evenement.json", lambda d: d["validation"].update(precision=1.5), "validation.precision"),
    ("evenement.json", lambda d: d.update(debut="2024-10-01T00:00:00"), "sans fuseau"),
    ("evenement.json", lambda d: d.update(zone="XXX"), "zone « XXX » inconnue"),
    ("evenement.json", lambda d: d.update(validation=[1, 2]), "doit être un objet"),
    (
        "acquisitions.csv",
        lambda t: t.replace("raw/D03/test_20241018.tif", "http://exemple.cm/x.tif"),
        "seule une adresse https",
    ),
    ("acquisitions.csv", lambda t: t.replace("a" * 64, "zz"), "sha256 mal formé"),
    ("acquisitions.csv", lambda t: t.replace("Sentinel-1,", "Landsat,", 1), "capteur"),
    ("images.json", lambda d: d["apres"].update(emprise=[15.5, 9.95, 15.0, 10.5]), "incohérente"),
    ("images.json", lambda d: d["apres"].update(projection_image="EPSG:32633"), "projection"),
    ("apres.png", lambda b: b"<script>alert(1)</script>", "ce n'est pas un PNG"),
]


@pytest.mark.parametrize(
    ("fichier", "modifier", "message"), CAS_NON_CONFORMES, ids=[c[2] for c in CAS_NON_CONFORMES]
)
def test_fichier_non_conforme_rien_n_est_ecrit(
    moteur: Engine,
    tmp_path: Path,
    fichier: str,
    modifier: Callable[[Any], Any],
    message: str,
) -> None:
    dossier = _copie(tmp_path, fichier, modifier)
    with pytest.raises(ErreurChargement, match=message):
        executer(moteur, ETAPE, evenements.charger, dossier)
    # Tout ou rien : aucun épisode, aucune carte, aucune acquisition.
    assert _compter(moteur) == {"episodes": 0, "cartes": 0, "images": 0, "acquisitions": 0}
    run = _dernier_run(moteur)
    assert run.statut == "echec" and message.split("«")[0].strip() in run.parametres["erreur"]


def test_dossier_sans_episode(moteur: Engine, tmp_path: Path) -> None:
    with pytest.raises(ErreurChargement, match="aucun dossier d'épisode"):
        executer(moteur, ETAPE, evenements.charger, tmp_path)
