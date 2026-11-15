import { vi } from "vitest";

/** Faux MapLibre : jsdom n'a pas de WebGL. Les appels sont enregistrés pour être vérifiés. */
export const appels = {
  layers: [] as Record<string, unknown>[],
  sources: [] as Record<string, unknown>[],
  textes: [] as string[],
  visibilite: {} as Record<string, string>,
};

vi.mock("maplibre-gl", () => {
  class FakeMap {
    private ecoute = new Map<string, ((e?: unknown) => void)[]>();
    private srcs = new Map<string, unknown>();
    constructor(public opts: { container: HTMLElement }) {
      setTimeout(() => this.fire("load"), 0);
    }
    on(ev: string, a: unknown, b?: unknown) {
      const f = (typeof a === "function" ? a : b) as (e?: unknown) => void;
      const k = typeof a === "string" ? `${ev}:${a}` : ev;
      this.ecoute.set(k, [...(this.ecoute.get(k) ?? []), f]);
      return this;
    }
    once(ev: string, f: (e?: unknown) => void) {
      return this.on(ev, f);
    }
    off() {
      return this;
    }
    fire(ev: string, e?: unknown) {
      (this.ecoute.get(ev) ?? []).forEach((f) => f(e));
      return this;
    }
    addControl() {
      return this;
    }
    addImage() {
      return this;
    }
    addSource(id: string, s: Record<string, unknown>) {
      this.srcs.set(id, s);
      appels.sources.push({ id, ...s });
    }
    getSource(id: string) {
      return this.srcs.get(id);
    }
    addLayer(l: Record<string, unknown>) {
      appels.layers.push(l);
    }
    getStyle() {
      return { layers: appels.layers as { id: string }[] };
    }
    getLayer(id: string) {
      return appels.layers.find((l) => l.id === id);
    }
    setLayoutProperty(id: string, _cle: string, valeur: string) {
      appels.visibilite[id] = valeur;
      return this;
    }
    fitBounds() {
      return this;
    }
    jumpTo() {
      return this;
    }
    getCenter() {
      return { lng: 0, lat: 0 };
    }
    getZoom() {
      return 0;
    }
    getCanvas() {
      return document.createElement("canvas");
    }
    getContainer() {
      return this.opts.container;
    }
    remove() {
      /* rien à libérer */
    }
    survoler(couche: string, props: Record<string, unknown>) {
      this.fire(`mousemove:${couche}`, { features: [{ properties: props }], lngLat: { lng: 0, lat: 0 } });
    }
  }
  class Popup {
    setLngLat() {
      return this;
    }
    setText(t: string) {
      appels.textes.push(t);
      return this;
    }
    setHTML(): never {
      throw new Error("setHTML interdit (section 12.8)");
    }
    addTo() {
      return this;
    }
    remove() {
      return this;
    }
  }
  class NavigationControl {}
  const mod = { Map: FakeMap, Popup, NavigationControl };
  return { default: mod, ...mod };
});
vi.mock("maplibre-gl/dist/maplibre-gl.css", () => ({}));

// jsdom n'a pas de canevas 2D : contexte factice pour dessiner les motifs des niveaux.
HTMLCanvasElement.prototype.getContext = function () {
  const rien = () => undefined;
  return {
    fillRect: rien,
    beginPath: rien,
    arc: rien,
    fill: rien,
    moveTo: rien,
    lineTo: rien,
    stroke: rien,
    getImageData: () => ({ width: 8, height: 8, data: new Uint8ClampedArray(256) }),
  };
} as unknown as typeof HTMLCanvasElement.prototype.getContext;
