"""Création d'un compte d'administration (section 12.7).

Usage :
    docker compose run --rm api python -m app.outils.creer_utilisateur --email x@y.cm --role admin

Le mot de passe est saisi de façon masquée, deux fois : il n'apparaît jamais dans l'historique
du terminal, dans la liste des processus ni dans les journaux.
"""

import argparse
import getpass
import json
import os
import sys

from email_validator import EmailNotValidError, validate_email
from sqlalchemy import create_engine, text

from app.securite.mots_de_passe import hacher, problemes_politique


def main() -> int:
    parser = argparse.ArgumentParser(description="Créer un compte d'administration")
    parser.add_argument("--email", required=True)
    parser.add_argument("--role", choices=["admin", "analyste"], required=True)
    args = parser.parse_args()

    try:
        email = validate_email(args.email, check_deliverability=False).normalized
    except EmailNotValidError as exc:
        print(f"Email invalide : {exc}", file=sys.stderr)
        return 2
    url = os.environ.get("DATABASE_URL")
    if not url:
        print("DATABASE_URL est requis.", file=sys.stderr)
        return 2

    mot_de_passe = getpass.getpass("Mot de passe (12 caractères minimum) : ")
    problemes = problemes_politique(mot_de_passe, email)
    if problemes:
        print("Mot de passe refusé : " + " ; ".join(problemes), file=sys.stderr)
        return 1
    if getpass.getpass("Confirmation : ") != mot_de_passe:
        print("Les deux saisies diffèrent.", file=sys.stderr)
        return 1

    with create_engine(url).begin() as c:
        if c.execute(text("SELECT 1 FROM utilisateur WHERE email = :e"), {"e": email}).first():
            print("Un compte existe déjà avec cet email.", file=sys.stderr)
            return 1
        nouvel_id = c.execute(
            text(
                "INSERT INTO utilisateur (email, hash_mot_de_passe, role) "
                "VALUES (:e, :h, :r) RETURNING id"
            ),
            {"e": email, "h": hacher(mot_de_passe), "r": args.role},
        ).scalar_one()
        c.execute(
            text(
                "INSERT INTO journal_audit (action, ressource, details) "
                "VALUES ('creation', :r, CAST(:d AS jsonb))"
            ),
            {"r": f"utilisateur/{nouvel_id}", "d": json.dumps({"role": args.role, "via": "cli"})},
        )
    print(f"Compte créé : {email} ({args.role})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
