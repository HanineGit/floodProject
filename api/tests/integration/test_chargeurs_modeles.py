"""Chargeurs de la vulnérabilité et des prévisions (document de la collecte du 14/11, 1.3).

Fichiers d'exemple : tests/donnees/processed/, au format exact du document, sur les quartiers
du jeu d'exemple. Chaque test s'exécute dans une transaction ANNULÉE à la fin : le jeu
d'exemple utilisé par les autres tests n'est jamais modifié.
"""

import csv
import io
import json
import os
import shutil
from collections.abc import Callable, Iterator
from pathlib import Path
from typing import Any

import pytest
from sqlalchemy import Connection, Engine, create_engine, text

from app.chargeurs import previsions, vulnerabilite
from app.chargeurs.commun import Chargeur, ErreurChargement, Rapport, executer
from tests.conftest import BASE_DISPONIBLE

pytestmark = pytest.mark.skipif(not BASE_DISPONIBLE, reason="base de test non configurée")
DONNEES = Path(__file__).parent.parent / "donnees" / "processed"


@pytest.fixture
def moteur() -> Iterator[Engine]:
    m = create_engine(os.environ["TEST_PIPELINE_URL"])
    yield m
    m.dispose()


@pytest.fixture
def c(moteur: Engine) -> Iterator[Connection]:
    with moteur.connect() as connexion:
        tx = connexion.begin()
        yield connexion
        tx.rollback()


def _charger(c: Connection, chargeur: Chargeur, dossier: Path = DONNEES) -> Rapport:
    rapport = Rapport()
    chargeur(c, dossier, rapport)
    return rapport


def _modele_actif(c: Connection, usage: str) -> Any:
    return c.execute(
        text(
            "SELECT m.nom, m.algorithme, m.metriques FROM modele m JOIN zone z "
            "ON z.id = m.zone_id WHERE z.code = 'DLA' AND m.actif AND m.usage = :u"
        ),
        {"u": usage},
    ).one()


# --- Vulnérabilité --------------------------------------------------------------------------


def test_vulnerabilite_scores_indicateurs_et_modele(c: Connection) -> None:
    rapport = _charger(c, vulnerabilite.charger)
    assert rapport.compteurs == {"indicateurs": 6, "scores": 6, "modele_exposition": 1}
    assert any("vulnerabilite_rl-20261101.csv ignoré" in a for a in rapport.avertissements)
    premier = c.execute(
        text(
            "SELECT q.nom, i.score, i.date_calcul, i.composantes FROM indice_vulnerabilite i "
            "JOIN quartier q ON q.id = i.quartier_id WHERE i.version = 'rl-20261114' "
            "ORDER BY i.score DESC LIMIT 1"
        )
    ).one()
    assert (premier.nom, float(premier.score)) == ("Bonamoussadi", 91.6)
    assert str(premier.date_calcul.date()) == "2026-11-14"
    assert premier.composantes["population_basse"] == 7708.0
    assert c.execute(text("SELECT population FROM quartier WHERE nom = 'Akwa'")).scalar() == 12421

    exposition = _modele_actif(c, "exposition")
    assert exposition.nom == "test-susceptibilite" and exposition.algorithme == "logistique"
    assert exposition.metriques["auc_quartier_cache"] == 0.757
    # Le modèle de prévision n'est pas touché (un actif par zone ET par usage).
    assert _modele_actif(c, "prevision").nom == "seuils-exemple"


def test_vulnerabilite_relancee_sans_doublon(c: Connection) -> None:
    _charger(c, vulnerabilite.charger)
    _charger(c, vulnerabilite.charger)
    nb = c.execute(
        text("SELECT count(*) FROM indice_vulnerabilite WHERE version = 'rl-20261114'")
    ).scalar()
    actifs = c.execute(
        text("SELECT count(*) FROM modele WHERE actif AND usage = 'exposition'")
    ).scalar()
    assert nb == 6 and actifs == 1


# --- Prévisions ---------------------------------------------------------------------------------


def test_previsions_emission_la_plus_recente(c: Connection) -> None:
    rapport = _charger(c, previsions.charger)
    assert rapport.compteurs == {
        "modele_prevision": 1,
        "previsions": 18,
        "quartiers": 6,
        "fenetres_critiques": 0,  # fichier avec l'en-tête seul : pas une erreur
    }
    assert any("previsions_20261114T09.csv ignoré" in a for a in rapport.avertissements)
    assert _modele_actif(c, "prevision").nom == "test-declenchement"
    assert _modele_actif(c, "exposition").nom == "exposition-exemple"  # intact
    ligne = c.execute(
        text(
            "SELECT pr.date_emission, pr.probabilite, pr.niveau, pr.facteurs FROM "
            "prevision_risque pr JOIN modele m ON m.id = pr.modele_id "
            "WHERE m.nom = 'test-declenchement' LIMIT 1"
        )
    ).one()
    assert ligne.date_emission.isoformat() == "2026-11-14T14:00:00+00:00"
    assert float(ligne.probabilite) == 0.06 and ligne.niveau == "faible"
    assert [f["variable"] for f in ligne.facteurs][-1] == "exposition_quartier"


def test_previsions_relancees_sans_doublon(c: Connection) -> None:
    _charger(c, previsions.charger)
    _charger(c, previsions.charger)
    nb = c.execute(
        text(
            "SELECT count(*) FROM prevision_risque pr JOIN modele m ON m.id = pr.modele_id "
            "WHERE m.nom = 'test-declenchement'"
        )
    ).scalar()
    assert nb == 18


def test_mode_verification_n_ecrit_rien(moteur: Engine) -> None:
    for etape, chargeur in (
        ("charger_vulnerabilite", vulnerabilite.charger),
        ("charger_previsions", previsions.charger),
    ):
        executer(moteur, etape, chargeur, DONNEES, verifier=True)
    with moteur.connect() as c:
        assert c.execute(text("SELECT count(*) FROM modele WHERE nom LIKE 'test-%'")).scalar() == 0


# --- Fichiers non conformes ------------------------------------------------------------------


def _csv(modifier: Callable[[list[dict[str, str]]], None]) -> Callable[[str], str]:
    """Transforme un CSV : lecture, modification des lignes, réécriture."""

    def transformer(contenu: str) -> str:
        lecteur = csv.DictReader(io.StringIO(contenu))
        lignes = list(lecteur)
        modifier(lignes)
        sortie = io.StringIO()
        w = csv.DictWriter(sortie, fieldnames=lecteur.fieldnames or [], lineterminator="\n")
        w.writeheader()
        w.writerows(lignes)
        return sortie.getvalue()

    return transformer


def _json(modifier: Callable[[dict[str, Any]], None]) -> Callable[[str], str]:
    def transformer(contenu: str) -> str:
        donnees = json.loads(contenu)
        modifier(donnees)
        return json.dumps(donnees)

    return transformer


def _premiere(cle: str, valeur: str) -> Callable[[list[dict[str, str]]], None]:
    return lambda lignes: lignes[0].update({cle: valeur})


VULN = "vulnerabilite_rl-20261114.csv"
PREV = "previsions_20261114T14.csv"
CAS: list[tuple[Chargeur, str, Callable[[str], str], str]] = [
    (vulnerabilite.charger, VULN, _csv(_premiere("quartier", "Inconnu")), "absent du référentiel"),
    (vulnerabilite.charger, VULN, _csv(_premiere("score", "120")), "hors de la plage"),
    (
        vulnerabilite.charger,
        VULN,
        _csv(lambda lignes: lignes.append(dict(lignes[0]))),
        "quartier en double",
    ),
    (
        vulnerabilite.charger,
        "quartiers_indicateurs.csv",
        _csv(_premiere("taux_bati", "1.4")),
        "hors de la plage",
    ),
    (
        vulnerabilite.charger,
        "modele.json",
        _json(lambda d: d.update(algorithme="random forest")),
        "algorithme",
    ),
    (vulnerabilite.charger, "modele.json", _json(lambda d: d.update(sha256="abc")), "sha256"),
    (
        vulnerabilite.charger,
        "modele.json",
        _json(lambda d: d.update(chemin_artefact="../../etc/passwd")),
        "chemin d'artefact refusé",
    ),
    (previsions.charger, PREV, _csv(_premiere("horizon_h", "36")), "horizon_h"),
    (
        previsions.charger,
        PREV,
        _csv(_premiere("date_cible", "2026-11-20T14:00:00Z")),
        "date_cible ≠",
    ),
    (previsions.charger, PREV, _csv(_premiere("niveau", "rouge")), "niveau « rouge »"),
    (previsions.charger, PREV, _csv(_premiere("facteurs", "pas du json")), "facteurs"),
    (previsions.charger, PREV, _csv(_premiere("probabilite", "1.2")), "hors de la plage"),
    (
        previsions.charger,
        PREV,
        _csv(_premiere("date_emission", "2026-11-14T13:00:00Z")),
        "date_cible ≠",
    ),
    (
        previsions.charger,
        "fenetres_critiques.csv",
        lambda t: t + "2026-11-15T12:00:00Z,2026-11-15T06:00:00Z,12,1.1,modere\n",
        "fin antérieure",
    ),
]


@pytest.mark.parametrize(
    ("chargeur", "fichier", "modifier", "message"), CAS, ids=[f"{x[1]}-{x[3]}" for x in CAS]
)
def test_fichier_non_conforme_rien_n_est_ecrit(
    moteur: Engine,
    tmp_path: Path,
    chargeur: Chargeur,
    fichier: str,
    modifier: Callable[[str], str],
    message: str,
) -> None:
    dossier = tmp_path / "processed"
    shutil.copytree(DONNEES, dossier)
    chemin = dossier / fichier
    chemin.write_text(modifier(chemin.read_text(encoding="utf-8")), encoding="utf-8")
    with pytest.raises(ErreurChargement, match=message):
        executer(moteur, "charger_test", chargeur, dossier)
    with moteur.connect() as c:
        assert c.execute(text("SELECT count(*) FROM modele WHERE nom LIKE 'test-%'")).scalar() == 0
        assert (
            c.execute(
                text("SELECT count(*) FROM indice_vulnerabilite WHERE version = 'rl-20261114'")
            ).scalar()
            == 0
        )
