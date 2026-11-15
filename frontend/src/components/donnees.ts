import type { ExpressionSpecification } from "maplibre-gl";
import type { Collection, Niveau } from "../services/api";
import { RANG } from "./Commun";

/** Ajoute aux entités d'une FeatureCollection les attributs indexés par leur identifiant (propriété « id »). */
export function joindre(fc: Collection, attributs: Map<number, Record<string, unknown>>): Collection {
  return {
    ...fc,
    features: fc.features.map((f) => {
      const id = Number(f.properties?.id);
      return { ...f, properties: { ...f.properties, ...(attributs.get(id) ?? {}) } };
    }),
  };
}

export function niveauMax(niveaux: Niveau[]): Niveau {
  return niveaux.reduce<Niveau>((a, b) => (RANG[b] > RANG[a] ? b : a), "faible");
}

/** Couleur du score (0 à 100) en 5 classes de 20, lue dans les variables du thème. */
export function rampeScore(): ExpressionSpecification {
  const c = (i: number) => getComputedStyle(document.documentElement).getPropertyValue(`--seq-${i}`).trim() || "#8EA9C7";
  return ["step", ["to-number", ["get", "score"], 0], c(1), 20, c(2), 40, c(3), 60, c(4), 80, c(5)];
}
