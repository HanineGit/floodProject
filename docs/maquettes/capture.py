"""Exporte chaque écran et chaque état des maquettes HTML en JPG (Microsoft Edge sans interface).

Usage : python docs/maquettes/capture.py            (tous les écrans)
        python docs/maquettes/capture.py 01_accueil (écrans dont le nom contient ce texte)
"""
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
HTML, OUT = HERE / "html", HERE / "jpg"
EDGE = Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe")
BG = (244, 246, 249)

# (nom du JPG, page, état dans l'URL, largeur, hauteur maximale)
SHOTS = [
    ("00_systeme_de_design", "00_systeme.html", "", 1440, 5600),
    ("01_accueil", "01_accueil.html", "", 1440, 2200),
    ("02a_observer_octobre", "02_observer.html", "ep=oct", 1440, 2400),
    ("02b_observer_octobre_couches", "02_observer.html", "ep=oct&pos=0&ems=1&det=1", 1440, 2400),
    ("02c_observer_novembre", "02_observer.html", "ep=nov", 1440, 2400),
    ("02d_observer_nisar_octobre_2026", "02_observer.html", "ep=oct26&det=1", 1440, 2400),
    ("02e_observer_nisar_septembre_2026", "02_observer.html", "ep=sep26", 1440, 2400),
    ("03a_quartiers", "03_quartiers.html", "", 1440, 3400),
    ("03b_quartiers_fiche_new_bell", "03_quartiers.html", "q=New Bell", 1440, 3400),
    ("04a_prevision_actuelle", "04_prevision.html", "mode=actuelle&h=24", 1440, 2600),
    ("04b_prevision_rejeu_2026-09-11", "04_prevision.html", "mode=rejeu&ep=2026-09-11&h=24", 1440, 2600),
    ("04c_prevision_rejeu_2020-08-21", "04_prevision.html", "mode=rejeu&ep=2020-08-21&h=24", 1440, 2600),
    ("05a_projection_2050_ssp245", "05_projection.html", "an=2050&ssp=SSP2-4.5", 1440, 2200),
    ("05b_projection_2100_ssp585", "05_projection.html", "an=2100&ssp=SSP5-8.5", 1440, 2200),
    ("06_methodologie", "06_methodologie.html", "", 1440, 4200),
    ("07a_admin_connexion", "07_admin.html", "vue=connexion", 1440, 1100),
    ("07b_admin_references", "07_admin.html", "vue=references", 1440, 2400),
    ("07c_admin_episodes", "07_admin.html", "vue=episodes", 1440, 1600),
    ("07d_admin_executions", "07_admin.html", "vue=executions", 1440, 1600),
    ("07e_admin_modeles", "07_admin.html", "vue=modeles", 1440, 1600),
    ("07f_admin_audit", "07_admin.html", "vue=audit", 1440, 1400),
    ("08a_mobile_accueil", "01_accueil.html", "", 390, 6000),
    ("08b_mobile_quartier", "03_quartiers.html", "q=Bonamoussadi", 390, 7000),
    ("08c_mobile_prevision", "04_prevision.html", "mode=rejeu&ep=2026-09-11&h=24", 390, 6500),
    ("08d_mobile_observer", "02_observer.html", "ep=oct", 390, 5500),
    ("08e_mobile_menu", "01_accueil.html", "menu=1", 390, 844),
]


def crop(path: Path, width: int) -> None:
    """Retire le bas vide de la capture (zone de contenu à droite de la barre latérale)."""
    im = Image.open(path).convert("RGB")
    im = im.crop((0, 0, min(width, im.width), im.height))
    x0 = 260 if width > 900 else 0
    px = im.load()
    bottom = im.height - 1
    while bottom > 200:
        row = [px[x, bottom] for x in range(x0, im.width, 7)]
        if any(sum(abs(a - b) for a, b in zip(p, BG)) > 12 for p in row):
            break
        bottom -= 1
    im.crop((0, 0, im.width, min(im.height, bottom + 24))).save(path.with_suffix(".jpg"), quality=90, optimize=True)
    path.unlink()


def main() -> None:
    OUT.mkdir(exist_ok=True)
    only = sys.argv[1] if len(sys.argv) > 1 else ""
    profile = tempfile.mkdtemp(prefix="edge-maquettes-")
    for name, page, st, w, h in SHOTS:
        if only and only not in name:
            continue
        # Edge sans interface impose une fenêtre d'au moins 500 px : la page mobile est contrainte à w (paramètre w).
        win = max(w, 500)
        st = "&".join(p for p in (st, "" if "menu" in st else "cap", f"w={w}" if w < 500 else "") if p)
        url = (HTML / page).as_uri() + "#" + st.replace(" ", "%20")
        png = OUT / f"{name}.png"
        subprocess.run([str(EDGE), "--headless=new", "--disable-gpu", "--hide-scrollbars", f"--user-data-dir={profile}",
                        "--force-device-scale-factor=1", f"--window-size={win},{h}", "--virtual-time-budget=15000",
                        f"--screenshot={png}", url], check=True, capture_output=True, timeout=120)
        crop(png, w)
        print("ok", name)


if __name__ == "__main__":
    main()
