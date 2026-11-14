"""Outils communs du pipeline : configuration, téléchargement sécurisé, métadonnées et catalogue."""

from __future__ import annotations

import csv
import hashlib
import json
import logging
import os
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import requests
import truststore
import yaml

# Magasin de certificats du système : la vérification TLS n'est jamais désactivée (section 12.4).
truststore.inject_into_ssl()

ROOT = Path(__file__).resolve().parent.parent
log = logging.getLogger("pipeline")

CATALOG_COLUMNS = [
    "chemin_fichier", "code_source", "produit", "date_acquisition_utc", "crs", "resolution_m",
    "taux_valide", "sha256", "statut", "commentaire", "collecte_par", "date_ajout_utc",
]


def load_config() -> dict[str, Any]:
    """Configuration de la zone active : pipeline/config.yaml (Douala) par défaut, ou PIPELINE_ZONE=yagoua."""
    zone = os.getenv("PIPELINE_ZONE", "")
    name = f"config_{zone}.yaml" if zone else "config.yaml"
    with open(ROOT / "pipeline" / name, encoding="utf-8") as f:
        return yaml.safe_load(f)


def now_utc() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def raw_dir(cfg: dict, code: str) -> Path:
    path = ROOT / cfg["chemins"]["data"] / "raw" / code
    path.mkdir(parents=True, exist_ok=True)
    return path


def file_name(code: str, produit: str, date: str, zone: str, resolution: str, ext: str) -> str:
    """Nommage normalisé : {code}_{produit}_{AAAAMMJJ}T{HHMMSS}_{zone}_{resolution}.{ext}"""
    return f"{code}_{produit}_{date}_{zone}_{resolution}.{ext}"


def sha256_of(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def session(user_agent: str = "floodProject-pipeline/1.0") -> requests.Session:
    s = requests.Session()
    s.headers["User-Agent"] = user_agent
    return s


def download(url: str, dest: Path, cfg: dict, sess: requests.Session | None = None,
             params: dict | None = None) -> Path:
    """Téléchargement HTTPS vérifié, avec reprises, limite de taille et écriture atomique."""
    if not url.startswith("https://"):
        raise ValueError(f"URL non HTTPS refusée : {url}")
    sess = sess or session()
    max_bytes = cfg["reseau"]["taille_max_mo"] * 1024 * 1024
    tmp = dest.with_suffix(dest.suffix + ".part")
    for attempt in range(1, cfg["reseau"]["tentatives"] + 1):
        try:
            with sess.get(url, params=params, stream=True, timeout=cfg["reseau"]["delai_s"]) as r:
                r.raise_for_status()
                size = 0
                with open(tmp, "wb") as f:
                    for chunk in r.iter_content(1 << 20):
                        size += len(chunk)
                        if size > max_bytes:
                            raise ValueError(f"Fichier supérieur à la taille maximale : {url}")
                        f.write(chunk)
            tmp.replace(dest)
            return dest
        except (requests.RequestException, OSError) as exc:
            log.warning("Tentative %s échouée pour %s : %s", attempt, url, exc)
            time.sleep(2 ** attempt)
    tmp.unlink(missing_ok=True)
    raise RuntimeError(f"Échec du téléchargement : {url}")


def register(cfg: dict, path: Path, code: str, produit: str, url: str, *, date_acquisition: str = "",
             crs: str = "", resolution_m: str = "", licence: str = "", attribution: str = "",
             traitement: str = "aucun", commentaire: str = "") -> dict:
    """Écrit le fichier de métadonnées JSON et ajoute ou met à jour la ligne du catalogue."""
    digest = sha256_of(path)
    meta = {
        "code_source": code,
        "produit": produit,
        "identifiant_produit": path.name,
        "url_origine": url,
        "date_acquisition_utc": date_acquisition,
        "date_telechargement_utc": now_utc(),
        "crs": crs,
        "resolution_m": resolution_m,
        "emprise": cfg["aoi"]["bbox"],
        "taille_octets": path.stat().st_size,
        "sha256": digest,
        "licence": licence or cfg["sources"][code]["licence"],
        "attribution": attribution,
        "traitement_applique": traitement,
        "collecte_par": "pipeline",
        "verifie_par": "",
    }
    with open(path.with_name(path.name + ".json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)

    catalog = ROOT / cfg["chemins"]["catalogue"]
    catalog.parent.mkdir(parents=True, exist_ok=True)
    rel = path.relative_to(ROOT).as_posix()
    rows = []
    if catalog.exists():
        with open(catalog, encoding="utf-8", newline="") as f:
            rows = [r for r in csv.DictReader(f) if r["chemin_fichier"] != rel]
    rows.append({
        "chemin_fichier": rel, "code_source": code, "produit": produit,
        "date_acquisition_utc": date_acquisition, "crs": crs, "resolution_m": resolution_m,
        "taux_valide": "", "sha256": digest, "statut": "brut", "commentaire": commentaire,
        "collecte_par": "pipeline", "date_ajout_utc": now_utc(),
    })
    with open(catalog, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=CATALOG_COLUMNS)
        w.writeheader()
        w.writerows(rows)
    return meta


def already_have(path: Path) -> bool:
    """Un fichier déjà présent et accompagné de ses métadonnées n'est pas retéléchargé."""
    return path.exists() and path.with_name(path.name + ".json").exists()
