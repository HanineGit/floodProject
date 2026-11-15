"""Mots de passe : Argon2id et politique de robustesse (section 12.7)."""

from functools import lru_cache
from pathlib import Path

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError

LONGUEUR_MIN = 12
LONGUEUR_MAX = 128  # borne haute : évite un déni de service par hachage de textes énormes

# Paramètres par défaut d'argon2-cffi (Argon2id, 64 Mio, 3 itérations, 4 fils) : RFC 9106.
_HACHEUR = PasswordHasher()

# Hachage d'un mot de passe aléatoire, vérifié quand l'email est inconnu : la réponse prend
# le même temps que pour un compte existant (pas de découverte des comptes au chronomètre).
_HACHAGE_FACTICE = _HACHEUR.hash("compte-inexistant-" + "x" * 24)


def hacher(mot_de_passe: str) -> str:
    return _HACHEUR.hash(mot_de_passe)


def verifier(hachage: str | None, mot_de_passe: str) -> bool:
    """Vérifie en temps comparable que le compte existe ou non."""
    try:
        return _HACHEUR.verify(hachage or _HACHAGE_FACTICE, mot_de_passe) and hachage is not None
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        return False


def doit_rehacher(hachage: str) -> bool:
    return _HACHEUR.check_needs_rehash(hachage)


@lru_cache
def _courants() -> frozenset[str]:
    chemin = Path(__file__).with_name("mots_de_passe_courants.txt")
    lignes = chemin.read_text(encoding="utf-8").splitlines()
    return frozenset(x.strip() for x in lignes if x.strip() and not x.startswith("#"))


def problemes_politique(mot_de_passe: str, email: str) -> list[str]:
    """Liste des règles non respectées (vide si le mot de passe est acceptable)."""
    problemes = []
    if len(mot_de_passe) < LONGUEUR_MIN:
        problemes.append(f"au moins {LONGUEUR_MIN} caractères")
    if len(mot_de_passe) > LONGUEUR_MAX:
        problemes.append(f"au plus {LONGUEUR_MAX} caractères")
    bas = mot_de_passe.lower()
    if bas in _courants():
        problemes.append("ne doit pas figurer dans la liste des mots de passe courants")
    identifiant = email.split("@", 1)[0].lower()
    if len(identifiant) >= 4 and identifiant in bas:
        problemes.append("ne doit pas contenir l'identifiant de l'email")
    if len(set(mot_de_passe)) < 5:
        problemes.append("trop peu de caractères différents")
    return problemes
