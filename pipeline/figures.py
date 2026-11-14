"""Figures avant / après : images radar et carte d'inondation comparée à la délimitation officielle."""

from __future__ import annotations

import logging
from datetime import datetime

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.colors import ListedColormap
from matplotlib.lines import Line2D
from matplotlib.patches import Patch
from pyproj import Transformer

from .common import load_config
from .detect import FLOODED_VEG, OPEN_WATER, processed, slug
from .preprocess import Grid, interim, read

log = logging.getLogger("pipeline.figures")


def _label(stamp: str) -> str:
    return datetime.strptime(stamp[:13], "%Y%m%dT%H%M").strftime("%d/%m/%Y")


def before_after(cfg: dict, grid: Grid, episode: dict, ems: dict | None = None) -> str | None:
    pair = cfg["detection"]["paires_radar"].get(episode["nom"])
    if not pair:
        return None
    zone = cfg["aoi"]["code"]
    before, after = (read(interim(cfg, "D03", f"D03_vv-db_{t}_{zone}_30m.tif")) for t in pair)
    tag = slug(episode["nom"])
    classes = read(processed(cfg, f"carte_inondation_{tag}.tif"))
    extent = [grid.left, grid.left + grid.width * grid.res, grid.top - grid.height * grid.res, grid.top]

    fig, axes = plt.subplots(1, 3, figsize=(16, 6), constrained_layout=True)
    radar = {"cmap": "gray", "vmin": -25, "vmax": -2, "extent": extent, "interpolation": "nearest"}
    axes[0].imshow(before, **radar)
    axes[0].set_title(f"Situation normale : radar Sentinel-1, {_label(pair[0])}")
    axes[1].imshow(after, **radar)
    axes[1].set_title(f"Pendant la crue : radar Sentinel-1, {_label(pair[1])}")

    axes[2].imshow(after, **radar, alpha=0.6)
    flood = np.where(np.isin(classes, [OPEN_WATER, FLOODED_VEG]), 1, np.nan)
    axes[2].imshow(flood, cmap=ListedColormap(["#1f6fd1"]), extent=extent, interpolation="nearest")
    handles = [Patch(color="#1f6fd1", label="Inondation détectée (floodProject)")]
    if ems is not None:
        from .validate import ems_layer

        ref = ems_layer(cfg, ems["activation"], "observedEvent").to_crs(grid.crs)
        ref.boundary.plot(ax=axes[2], color="#d62728", linewidth=0.6)
        handles.append(Line2D([], [], color="#d62728", label=f"Carte officielle Copernicus EMS ({ems['image'][:10]})"))
    axes[2].set_title("Eau détectée et carte officielle")
    axes[2].legend(handles=handles, loc="lower left", fontsize=8, framealpha=0.9)

    lon, lat = cfg["aoi"]["point_centre"]
    x, y = Transformer.from_crs("EPSG:4326", grid.crs, always_xy=True).transform(lon, lat)
    for ax in axes:
        ax.plot(x, y, marker="o", color="#ffbf00", markersize=5)
        ax.annotate(cfg["aoi"]["code"].capitalize(), (x, y), xytext=(5, 5), textcoords="offset points",
                    color="#ffbf00", fontsize=9, fontweight="bold")
        ax.set_xticks([])
        ax.set_yticks([])
        ax.set_xlabel("")
        ax.set_ylabel("")
        x0, y0 = extent[0] + 0.05 * (extent[1] - extent[0]), extent[2] + 0.05 * (extent[3] - extent[2])
        ax.plot([x0, x0 + 10_000], [y0, y0], color="white", linewidth=3)
        ax.text(x0 + 5_000, y0 + 600, "10 km", color="white", ha="center", fontsize=8)
    fig.suptitle(f"{episode['nom']} : l'eau apparaît en noir sur l'image radar", fontsize=13)
    fig.text(0.5, -0.02, "Sources : NASA JPL OPERA (Sentinel-1 RTC et DSWx-S1), ESA Copernicus, Copernicus EMS.",
             ha="center", fontsize=8)
    path = processed(cfg, f"avant_apres_{tag}.png")
    fig.savefig(path, dpi=150, bbox_inches="tight")
    plt.close(fig)
    log.info("Figure écrite : %s", path)
    return str(path)


def run() -> list[str | None]:
    cfg = load_config()
    grid = Grid(cfg)
    ems_items = cfg.get("copernicus_ems", [])
    return [before_after(cfg, grid, ep, ems_items[i] if i < len(ems_items) else None)
            for i, ep in enumerate(cfg["episodes"])]
