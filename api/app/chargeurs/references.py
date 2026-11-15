"""Chargeur des références d'impact (document de la collecte du 14/11, section 1.3).

Chemin attendu : data/processed/references_impact.csv
    evenement (date), quartier_texte, type_impact, nb_menages, nb_deces, source, url,
    date_consultation, saisi_par, verifie_par

Sécurité (section 12.5, empoisonnement des données) :
- le pipeline n'a toujours AUCUN droit d'écriture sur reference_impact ; il passe par la
  fonction importer_reference() (migration 0010), qui n'ajoute que des références
  « à vérifier » et ne modifie jamais une référence déjà vérifiée ;
- verifie_par et saisi_par du fichier sont ignorés : l'auteur est le compte technique
  d'import, et la vérification se fait dans l'administration par une seconde personne.
"""

import unicodedata
from datetime import date
from pathlib import Path

from sqlalchemy import Connection, text

from app.chargeurs.commun import ErreurChargement, Rapport, lire_csv, nombre

COLONNES = {
    "evenement",
    "quartier_texte",
    "type_impact",
    "nb_menages",
    "nb_deces",
    "source",
    "url",
    "date_consultation",
}
TYPES = {"inondation", "deces", "deplacement", "menages_touches"}


def _date(valeur: str | None, champ: str, ou: str, obligatoire: bool) -> date | None:
    texte = (valeur or "").strip()
    if not texte:
        if obligatoire:
            raise ErreurChargement(f"{ou} : « {champ} » vide")
        return None
    try:
        return date.fromisoformat(texte[:10])
    except ValueError as exc:
        raise ErreurChargement(f"{ou} : « {champ} » n'est pas une date ({texte})") from exc


def _cle_nom(nom: str) -> str:
    """Nom comparable : sans accents, minuscules, espaces et tirets réduits."""
    sans_accents = "".join(
        ch for ch in unicodedata.normalize("NFKD", nom) if not unicodedata.combining(ch)
    )
    return " ".join(sans_accents.replace("-", " ").lower().split())


def charger(c: Connection, chemin: Path, rapport: Rapport) -> None:
    fichier = chemin / "references_impact.csv" if chemin.is_dir() else chemin
    ignores = 0
    # Quartier par son nom, sans tenir compte des accents ni de la casse : la presse écrit
    # « Bonabéri », OpenStreetMap « Bonaberi ». Nom porté par plusieurs quartiers : non relié.
    quartiers: dict[str, int | None] = {}
    for qid, nom in c.execute(text("SELECT id, nom FROM quartier")).all():
        cle = _cle_nom(nom)
        quartiers[cle] = None if cle in quartiers else int(qid)
    for n, ligne in lire_csv(fichier, COLONNES):
        ou = f"{fichier.name}, ligne {n}"
        jour = _date(ligne["evenement"], "evenement", ou, obligatoire=True)
        texte_quartier = (ligne["quartier_texte"] or "").strip()[:150]
        if not texte_quartier:
            raise ErreurChargement(f"{ou} : quartier_texte vide")
        type_impact = (ligne["type_impact"] or "").strip().lower() or None
        if type_impact is not None and type_impact not in TYPES:
            raise ErreurChargement(
                f"{ou} : type_impact « {type_impact} » inconnu ({sorted(TYPES)})"
            )
        url = (ligne["url"] or "").strip()
        if not url.lower().startswith(("https://", "http://")):
            raise ErreurChargement(f"{ou} : url http(s) attendue")
        source = (ligne["source"] or "").strip()
        if not source:
            raise ErreurChargement(f"{ou} : source vide")
        menages = nombre(ligne["nb_menages"], "nb_menages", ou, 0, 1e7)
        deces = nombre(ligne["nb_deces"], "nb_deces", ou, 0, 1e6)
        if (ligne.get("verifie_par") or "").strip():
            ignores += 1

        # Épisode publié ou non dont la période contient la date ; quartier par son nom.
        evenement_id = c.execute(
            text(
                "SELECT id FROM evenement_inondation WHERE :j BETWEEN "
                "(date_debut AT TIME ZONE 'UTC')::date AND "
                "(COALESCE(date_fin, date_debut) AT TIME ZONE 'UTC')::date "
                "ORDER BY date_debut DESC LIMIT 1"
            ),
            {"j": jour},
        ).scalar()
        quartier_id = quartiers.get(_cle_nom(texte_quartier))
        resultat = c.execute(
            text("SELECT importer_reference(:ev, :q, :qt, :t, :m, :d, :s, :url, :dc)"),
            {
                "ev": evenement_id,
                "q": quartier_id,
                "qt": texte_quartier,
                "t": type_impact,
                "m": None if menages is None else round(menages),
                "d": None if deces is None else round(deces),
                "s": source[:500],
                "url": url,
                "dc": _date(ligne["date_consultation"], "date_consultation", ou, obligatoire=False),
            },
        ).scalar_one()
        rapport.compter(f"references_{resultat}")
        if evenement_id is None:
            rapport.compter("references_sans_episode")
        if quartier_id is None:
            rapport.compter("references_sans_quartier")
    if ignores:
        rapport.avertissements.append(
            f"verifie_par ignoré sur {ignores} ligne(s) : la vérification se fait dans "
            "l'administration par une seconde personne (section 12.5)"
        )
    rapport.avertissements.append("Références au statut « à vérifier » : GET /admin/references")
