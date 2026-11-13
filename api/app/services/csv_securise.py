"""Export CSV protégé contre l'injection de formules (CWE-1236, OWASP « CSV Injection »)."""

import csv
import io
from collections.abc import Iterable, Sequence
from typing import Any

_DECLENCHEURS = ("=", "+", "-", "@", "\t", "\r")


def neutraliser(valeur: Any) -> Any:
    """Préfixe d'une apostrophe toute chaîne qu'un tableur interpréterait comme une formule.

    Les nombres restent des nombres : seuls les textes sont concernés (un nom de quartier
    piégé comme « =HYPERLINK(...) » ne sera jamais exécuté à l'ouverture dans Excel).
    """
    if isinstance(valeur, str) and valeur.startswith(_DECLENCHEURS):
        return "'" + valeur
    return valeur


def generer_csv(entetes: Sequence[str], lignes: Iterable[Sequence[Any]]) -> str:
    tampon = io.StringIO()
    # Séparateur « ; » et BOM UTF-8 : ouverture correcte dans Excel en français.
    ecrivain = csv.writer(tampon, delimiter=";", quoting=csv.QUOTE_MINIMAL, lineterminator="\r\n")
    ecrivain.writerow(entetes)
    for ligne in lignes:
        ecrivain.writerow([neutraliser(v) for v in ligne])
    return "﻿" + tampon.getvalue()
