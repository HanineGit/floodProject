"""Facteurs d'une prévision : valeur prévue et valeur habituelle, facultatives et contrôlées."""

import json

import pytest

from app.chargeurs.commun import ErreurChargement
from app.chargeurs.previsions import _facteurs


def test_valeur_et_habituel_conserves() -> None:
    brut = json.dumps(
        [
            {
                "variable": "pluie_2j_max_mm",
                "contribution": -0.6,
                "valeur": 12.3,
                "habituel": 20.1,
                "autre": "x",
            }
        ]
    )
    assert _facteurs(brut, "l. 2") == [
        {"variable": "pluie_2j_max_mm", "contribution": -0.6, "valeur": 12.3, "habituel": 20.1}
    ]


def test_champs_facultatifs_absents() -> None:
    assert _facteurs('[{"variable": "exposition_quartier", "contribution": 0.9}]', "l. 2") == [
        {"variable": "exposition_quartier", "contribution": 0.9}
    ]


def test_valeur_non_numerique_refusee() -> None:
    with pytest.raises(ErreurChargement):
        _facteurs('[{"variable": "v", "contribution": 0, "valeur": "beaucoup"}]', "l. 2")
