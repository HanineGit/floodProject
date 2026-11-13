"""Exporte le contrat OpenAPI dans docs/openapi.json (section 10.1 : il fait foi pour le frontend).

Usage : python -m app.outils.exporter_openapi [chemin]
"""

import json
import os
import sys
from pathlib import Path


def main() -> int:
    # Valeurs factices : l'export ne se connecte pas à la base.
    os.environ.setdefault("DATABASE_URL", "postgresql+psycopg://x:x@localhost:5432/x")
    os.environ.setdefault("JWT_SECRET", "x" * 32)
    os.environ["ENV"] = "dev"  # le schéma n'est généré qu'en dehors de la production
    from app.main import app

    cible = Path(sys.argv[1] if len(sys.argv) > 1 else "../docs/openapi.json")
    cible.parent.mkdir(parents=True, exist_ok=True)
    cible.write_text(json.dumps(app.openapi(), ensure_ascii=False, indent=2) + "\n")
    print(f"Contrat OpenAPI exporté : {cible} ({len(app.openapi()['paths'])} routes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
