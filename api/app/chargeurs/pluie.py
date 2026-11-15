"""Chargeur de la pluie journalière de Douala (document de la collecte du 14/11, F-10).

Chemin attendu : data/processed/pluie_journaliere.csv
    date, pluie_moyenne_mm, pluie_max_mm, episode (0 ou 1)
    pluie IMERG sur les 9 cases couvrant Douala ; episode = 1 les jours d'inondation documentés.

Mise à jour sur place par (zone, jour). Servi par GET /pluie/zone?zone=DLA.
"""

from datetime import date
from pathlib import Path

from sqlalchemy import Connection, text

from app.chargeurs.commun import ErreurChargement, Rapport, lire_csv, nombre

COLONNES = {"date", "pluie_moyenne_mm", "pluie_max_mm", "episode"}
ZONE = "DLA"  # le fichier couvre Douala (9 cases IMERG)


def charger(c: Connection, chemin: Path, rapport: Rapport) -> None:
    fichier = chemin / "pluie_journaliere.csv" if chemin.is_dir() else chemin
    zone_id = c.execute(text("SELECT id FROM zone WHERE code = :z"), {"z": ZONE}).scalar()
    if zone_id is None:
        raise ErreurChargement(f"Zone {ZONE} absente (migrations non appliquées ?)")
    lignes = []
    jours: set[date] = set()
    for n, ligne in lire_csv(fichier, COLONNES):
        ou = f"{fichier.name}, ligne {n}"
        try:
            jour = date.fromisoformat((ligne["date"] or "").strip()[:10])
        except ValueError as exc:
            raise ErreurChargement(f"{ou} : date invalide ({ligne['date']!r})") from exc
        if jour in jours:
            raise ErreurChargement(f"{ou} : jour {jour} en double")
        jours.add(jour)
        moyenne = nombre(ligne["pluie_moyenne_mm"], "pluie_moyenne_mm", ou, 0, 1000)
        maximum = nombre(ligne["pluie_max_mm"], "pluie_max_mm", ou, 0, 1000)
        if moyenne is None or maximum is None:
            raise ErreurChargement(f"{ou} : pluie vide")
        if maximum < moyenne:
            raise ErreurChargement(f"{ou} : pluie_max_mm inférieure à pluie_moyenne_mm")
        episode = (ligne["episode"] or "").strip()
        if episode not in {"0", "1"}:
            raise ErreurChargement(f"{ou} : episode doit valoir 0 ou 1")
        lignes.append(
            {
                "z": zone_id,
                "j": jour,
                "m": round(moyenne, 2),
                "x": round(maximum, 2),
                "e": episode == "1",
            }
        )
    if not lignes:
        raise ErreurChargement(f"{fichier.name} : aucune ligne")
    c.execute(
        text(
            "INSERT INTO pluie_zone (zone_id, jour, pluie_moyenne_mm, pluie_max_mm, episode) "
            "VALUES (:z, :j, :m, :x, :e) ON CONFLICT (zone_id, jour) DO UPDATE SET "
            "pluie_moyenne_mm = EXCLUDED.pluie_moyenne_mm, pluie_max_mm = EXCLUDED.pluie_max_mm, "
            "episode = EXCLUDED.episode"
        ),
        lignes,
    )
    rapport.compter("jours", len(lignes))
    rapport.compter("jours_episode", sum(1 for x in lignes if x["e"]))
