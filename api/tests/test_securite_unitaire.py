"""Mots de passe et jetons, sans base de données."""

from datetime import UTC, datetime, timedelta

import jwt

from app.core.config import get_settings
from app.securite import mots_de_passe as mdp
from app.securite.jetons import ALGORITHME, creer_jeton_acces, lire_jeton_acces


def test_politique_mot_de_passe() -> None:
    assert mdp.problemes_politique("Wouri-Logone-2026!x", "ryan@flood.cm") == []
    assert mdp.problemes_politique("court", "a@b.cm")  # trop court
    assert mdp.problemes_politique("abcdefghijkl", "a@b.cm")  # mot de passe courant
    assert mdp.problemes_politique("ryanngadjui-2026!", "ryanngadjui@flood.cm")  # identifiant
    assert mdp.problemes_politique("aaaaaaaaaaaaab", "a@b.cm")  # trop peu de caractères différents
    assert mdp.problemes_politique("x" * 129, "a@b.cm")


def test_argon2id_et_compte_inconnu() -> None:
    h = mdp.hacher("Wouri-Logone-2026!x")
    assert h.startswith("$argon2id$")
    assert mdp.verifier(h, "Wouri-Logone-2026!x")
    assert not mdp.verifier(h, "mauvais")
    assert not mdp.verifier(None, "Wouri-Logone-2026!x")  # compte inexistant : jamais vrai


def test_jeton_valide() -> None:
    jeton, duree = creer_jeton_acces(42, "admin")
    assert duree == 15 * 60
    identite = lire_jeton_acces(jeton)
    assert identite is not None and identite.utilisateur_id == 42 and identite.role == "admin"


def _forger(**surcharge: object) -> str:
    s = get_settings()
    maintenant = datetime.now(UTC)
    charge = {
        "sub": "1",
        "role": "admin",
        "iss": s.JWT_EMETTEUR,
        "aud": s.JWT_AUDIENCE,
        "iat": maintenant,
        "nbf": maintenant,
        "exp": maintenant + timedelta(minutes=5),
        "jti": "x",
    }
    charge.update(surcharge)
    return jwt.encode(charge, s.JWT_SECRET.get_secret_value(), algorithm=ALGORITHME)


def test_jetons_refuses() -> None:
    assert lire_jeton_acces(_forger(exp=datetime.now(UTC) - timedelta(seconds=1))) is None
    assert lire_jeton_acces(_forger(aud="autre-api")) is None
    assert lire_jeton_acces(_forger(iss="pirate")) is None
    # Algorithme « none » : signature absente, doit être refusé.
    sans_signature = jwt.encode({"sub": "1", "role": "admin"}, key="", algorithm="none")
    assert lire_jeton_acces(sans_signature) is None
    # Signé avec un autre secret.
    faux = jwt.encode({"sub": "1"}, "un-autre-secret-de-plus-de-32-octets!!", algorithm="HS256")
    assert lire_jeton_acces(faux) is None
