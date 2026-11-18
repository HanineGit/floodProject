/**
 * Carte MapLibre GL (cahier des charges, section 9.x et 11.4).
 * - Fond OpenStreetMap (autorisé par la CSP du backend), désaturé pour rester sobre ; attribution toujours visible.
 * - Niveaux de risque remplis par motif (points, hachures) et non par la seule couleur.
 * - Infobulles construites en texte (Popup.setText), jamais en HTML (section 12.8).
 */
import maplibregl, { type ExpressionSpecification, type LngLatBoundsLike, type Map as MlMap } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Collection } from "../services/api";

export type CoucheCarte = {
  id: string;
  nom?: string; // libellé dans le panneau des calques (F-02) ; sans nom, la couche n'y figure pas
  data: Collection;
  remplissage?: string | ExpressionSpecification;
  motifNiveau?: boolean; // remplissage par motif selon la propriété « niveau »
  opacite?: number;
  contour?: string;
  epaisseur?: number;
  trait?: boolean; // couche de contour seule
  infobulle?: (p: Record<string, unknown>) => string;
  onClic?: (p: Record<string, unknown>) => void;
};

export type ImageCarte = { id: string; url: string; emprise: [number, number, number, number] };

const OSM: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tileSize: 256,
      maxzoom: 19,
      tiles: ["a", "b", "c"].map((s) => `https://${s}.tile.openstreetmap.org/{z}/{x}/{y}.png`),
      attribution: "© OpenStreetMap contributors",
    },
  },
  layers: [
    {
      id: "osm",
      type: "raster",
      source: "osm",
      paint: { "raster-saturation": -0.75, "raster-contrast": -0.1, "raster-brightness-min": 0.08 },
    },
  ],
};

/** Motifs des niveaux (points, hachures, hachures serrées) dessinés sur un petit canevas. */
function motif(fond: string, trait: string, type: "points" | "hachures" | "serrees"): ImageData {
  const n = 8,
    cv = document.createElement("canvas");
  cv.width = n;
  cv.height = n;
  const g = cv.getContext("2d") as CanvasRenderingContext2D;
  g.fillStyle = fond;
  g.fillRect(0, 0, n, n);
  g.fillStyle = trait;
  g.strokeStyle = trait;
  if (type === "points") {
    g.beginPath();
    g.arc(4, 4, 1.1, 0, 2 * Math.PI);
    g.fill();
  } else {
    g.lineWidth = type === "serrees" ? 2.2 : 1.6;
    const pas = type === "serrees" ? 4 : 8;
    for (let k = -n; k <= n; k += pas) {
      g.beginPath();
      g.moveTo(k, n);
      g.lineTo(k + n, 0);
      g.stroke();
    }
  }
  return g.getImageData(0, 0, n, n);
}

const AUCUNE_IMAGE: ImageCarte[] = [];

function css(v: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(v).trim() || "#888888";
}

function boundsOf(couches: CoucheCarte[]): LngLatBoundsLike | null {
  let w = 180,
    s = 90,
    e = -180,
    n = -90,
    ok = false;
  const visit = (c: unknown): void => {
    if (Array.isArray(c) && typeof c[0] === "number" && typeof c[1] === "number") {
      ok = true;
      w = Math.min(w, c[0]);
      e = Math.max(e, c[0]);
      s = Math.min(s, c[1]);
      n = Math.max(n, c[1]);
    } else if (Array.isArray(c)) c.forEach(visit);
  };
  for (const cc of couches) for (const f of cc.data.features) if (f.geometry && "coordinates" in f.geometry) visit(f.geometry.coordinates);
  return ok
    ? [
        [w, s],
        [e, n],
      ]
    : null;
}

/** Affiche ou masque les couches (et leur contour) selon les cases du panneau des calques. */
function visibilite(m: MlMap, masques: ReadonlySet<string>): void {
  for (const l of m.getStyle()?.layers ?? []) {
    const base = l.id.replace(/-contour$/, "");
    m.setLayoutProperty(l.id, "visibility", masques.has(base) ? "none" : "visible");
  }
}

export function Carte({
  couches,
  images = AUCUNE_IMAGE,
  emprise,
  hauteur = 520,
  libelle,
  onCarte,
}: {
  couches: CoucheCarte[];
  images?: ImageCarte[];
  emprise?: [number, number, number, number];
  hauteur?: number | string;
  libelle: string;
  onCarte?: (m: MlMap) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const pret = useRef(false);
  const chargees = useRef(new Map<string, string>()); // image déjà affichée : on ne la recharge pas à chaque rendu
  const { t } = useTranslation();
  const [masques, setMasques] = useState<ReadonlySet<string>>(new Set());
  const masquesRef = useRef(masques);
  masquesRef.current = masques;

  useEffect(() => {
    if (!ref.current) return;
    const m = new maplibregl.Map({
      container: ref.current,
      style: OSM,
      attributionControl: { compact: false },
      dragRotate: false,
      scrollZoom: false,
      // Écran tactile : un doigt fait défiler la page, deux doigts déplacent la carte.
      // Sans cela, une carte en pleine largeur « avale » le défilement sur téléphone.
      cooperativeGestures: window.matchMedia?.("(pointer: coarse)").matches ?? false,
      locale: { "CooperativeGesturesHandler.MobileHelpText": t("carte.deux_doigts") },
    });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    m.on("load", () => {
      m.addImage("motif-faible", motif(css("--risk-low"), css("--risk-low-line"), "points"));
      m.addImage("motif-modere", motif(css("--risk-mid"), css("--risk-mid-line"), "hachures"));
      m.addImage("motif-eleve", motif(css("--risk-high"), css("--risk-high-line"), "serrees"));
      pret.current = true;
      m.fire("fp:pret");
    });
    mapRef.current = m;
    onCarte?.(m);
    const deja = chargees.current;
    return () => {
      pret.current = false;
      deja.clear();
      m.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = mapRef.current;
    if (!m) return;
    const appliquer = () => {
      const handlers: (() => void)[] = [];
      for (const img of images) {
        const [w, s, e, n] = img.emprise;
        const coords: [[number, number], [number, number], [number, number], [number, number]] = [
          [w, n],
          [e, n],
          [e, s],
          [w, s],
        ];
        const cle = img.url + "|" + img.emprise.join(",");
        if (chargees.current.get(img.id) === cle) continue;
        chargees.current.set(img.id, cle);
        const src = m.getSource(img.id) as maplibregl.ImageSource | undefined;
        if (src) src.updateImage({ url: img.url, coordinates: coords });
        else {
          m.addSource(img.id, { type: "image", url: img.url, coordinates: coords });
          m.addLayer({ id: img.id, type: "raster", source: img.id });
        }
      }
      for (const c of couches) {
        const src = m.getSource(c.id) as maplibregl.GeoJSONSource | undefined;
        if (src) {
          src.setData(c.data);
          continue;
        }
        m.addSource(c.id, { type: "geojson", data: c.data });
        if (!c.trait) {
          m.addLayer({
            id: c.id,
            type: "fill",
            source: c.id,
            paint: c.motifNiveau
              ? {
                  "fill-pattern": ["concat", "motif-", ["coalesce", ["get", "niveau"], "faible"]] as ExpressionSpecification,
                  "fill-opacity": c.opacite ?? 0.9,
                }
              : { "fill-color": c.remplissage ?? "#3FA9F5", "fill-opacity": c.opacite ?? 0.7 },
          });
        }
        m.addLayer({
          id: `${c.id}-contour`,
          type: "line",
          source: c.id,
          paint: { "line-color": c.contour ?? "#FFFFFF", "line-width": c.epaisseur ?? 0.8 },
        });
        const couche = c.trait ? `${c.id}-contour` : c.id;
        if (c.infobulle) {
          const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false });
          const move = (ev: maplibregl.MapLayerMouseEvent) => {
            const f = ev.features?.[0];
            if (!f) return;
            m.getCanvas().style.cursor = c.onClic ? "pointer" : "";
            popup
              .setLngLat(ev.lngLat)
              .setText(c.infobulle?.(f.properties as Record<string, unknown>) ?? "")
              .addTo(m);
          };
          const leave = () => {
            m.getCanvas().style.cursor = "";
            popup.remove();
          };
          m.on("mousemove", couche, move);
          m.on("mouseleave", couche, leave);
          handlers.push(() => {
            m.off("mousemove", couche, move);
            m.off("mouseleave", couche, leave);
          });
        }
        if (c.onClic) {
          const click = (ev: maplibregl.MapLayerMouseEvent) => {
            const f = ev.features?.[0];
            if (f) c.onClic?.(f.properties as Record<string, unknown>);
          };
          m.on("click", couche, click);
          handlers.push(() => m.off("click", couche, click));
        }
      }
      visibilite(m, masquesRef.current);
      const b = emprise
        ? ([
            [emprise[0], emprise[1]],
            [emprise[2], emprise[3]],
          ] as LngLatBoundsLike)
        : boundsOf(couches);
      if (b) m.fitBounds(b, { padding: 16, duration: 0 });
      return handlers;
    };
    let handlers: (() => void)[] = [];
    if (pret.current) handlers = appliquer();
    else
      m.once("fp:pret", () => {
        handlers = appliquer();
      });
    return () => handlers.forEach((h) => h());
  }, [couches, images, emprise]);

  useEffect(() => {
    const m = mapRef.current;
    if (m && pret.current) visibilite(m, masques);
  }, [masques]);

  const nommees = couches.filter((c) => c.nom);
  const basculer = (id: string) =>
    setMasques((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <div style={{ position: "relative" }}>
      <div ref={ref} className="carte" style={{ height: hauteur }} role="region" aria-label={libelle} />
      {nommees.length > 0 && (
        <fieldset className="calques">
          <legend>{t("carte.calques")}</legend>
          {[...nommees.map((c) => [c.id, c.nom as string] as const), ["osm", "OpenStreetMap"] as const].map(([id, nom]) => (
            <label key={id}>
              <input type="checkbox" checked={!masques.has(id)} onChange={() => basculer(id)} /> {nom}
            </label>
          ))}
        </fieldset>
      )}
    </div>
  );
}
