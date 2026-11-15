"""Rapprochement des noms de quartiers cités par la presse avec ceux d'OpenStreetMap."""

from app.chargeurs.references import _cle_nom


def test_accents_casse_et_tirets_ignores() -> None:
    assert _cle_nom("Bonabéri") == _cle_nom("Bonaberi")
    assert _cle_nom("Bessenguè") == _cle_nom("BESSENGUE")
    assert _cle_nom("Makèpè-Missoké") == _cle_nom("makepe  missoke")


def test_noms_differents_restent_differents() -> None:
    assert _cle_nom("Ndogpassi") != _cle_nom("Ndogpassi III")
