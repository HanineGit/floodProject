/**
 * Client d'API unique (cahier des charges, section 11.1), typé à partir du contrat OpenAPI du backend
 * (src/services/schema.d.ts, généré par « npm run gen:api »).
 *
 * Sécurité (section 12.8) : le jeton d'accès est conservé en mémoire uniquement, jamais dans
 * localStorage ni sessionStorage ; la seule configuration lue est VITE_API_URL.
 */
import type { FeatureCollection, Geometry } from "geojson";
import type { components } from "./schema";

export type S = components["schemas"];
export type Niveau = "faible" | "modere" | "eleve";
export type Collection = FeatureCollection<Geometry, Record<string, unknown>>;

const BASE = `${import.meta.env.VITE_API_URL ?? ""}/api/v1`;

let accessToken: string | null = null;
export function setAccessToken(token: string | null): void {
  accessToken = token;
}
export function isAuthenticated(): boolean {
  return accessToken !== null;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

type Params = Record<string, string | number | undefined | null>;

async function request<T>(path: string, init: { params?: Params; method?: string; body?: unknown } = {}): Promise<T> {
  const url = new URL(BASE + path, window.location.origin);
  for (const [k, v] of Object.entries(init.params ?? {})) {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  }
  const headers: Record<string, string> = { Accept: "application/json" };
  if (init.body !== undefined) headers["Content-Type"] = "application/json";
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const res = await fetch(url, {
    method: init.method ?? "GET",
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    credentials: "same-origin", // cookie de rafraîchissement HttpOnly géré par le backend
  });
  if (!res.ok) throw new ApiError(res.status, `${res.status} ${res.statusText}`);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** Valeurs décimales renvoyées en texte par l'API (précision conservée côté serveur). */
export const num = (v: string | number | null | undefined): number | null => (v === null || v === undefined || v === "" ? null : Number(v));

/** Paramètres d'une couche de projection (contrat OpenAPI : Annee, Ssp, Borne, ScenarioMangrove). */
export type Projection = { annee: S["Annee"]; ssp: S["Ssp"]; borne: S["Borne"]; scenario_mangrove: S["ScenarioMangrove"] };

export const api = {
  sante: () => request<S["EtatSante"]>("/health"),
  zones: () => request<S["Zone"][]>("/zones"),
  sources: () => request<S["Source"][]>("/sources"),
  arrondissements: (zone: string) => request<Collection>("/arrondissements", { params: { zone } }),
  quartiers: (zone: string) => request<Collection>("/quartiers", { params: { zone } }),
  quartier: (id: number) => request<S["FicheQuartier"]>(`/quartiers/${id}`),
  vulnerabilite: (zone: string) => request<S["Vulnerabilite"]>("/vulnerabilite", { params: { zone } }),
  evenements: (zone: string) => request<S["Page_EvenementResume_"]>("/evenements", { params: { zone, limit: 50 } }),
  evenement: (id: number) => request<S["FicheEvenement"]>(`/evenements/${id}`),
  emprise: (id: number) => request<Collection>(`/evenements/${id}/emprise`),
  images: (id: number) => request<S["ImageEpisode"][]>(`/evenements/${id}/images`),
  validation: (id: number) => request<S["Validation"]>(`/evenements/${id}/validation`),
  previsions: (zone: string, horizon: number) => request<S["Previsions"]>("/previsions", { params: { zone, horizon } }),
  previsionsQuartier: (id: number) => request<S["PrevisionsQuartier"]>(`/previsions/quartiers/${id}`),
  fenetres: (zone: string) => request<S["FenetreCritique"][]>("/fenetres-critiques", { params: { zone } }),
  pluie: (quartierId: number) => request<S["SeriePluie"]>("/pluie", { params: { quartier_id: quartierId } }),
  pluieZone: (zone: string) => request<S["SeriePluieZone"]>("/pluie/zone", { params: { zone } }),
  projections: (p: Projection) => request<Collection>("/projections", { params: { zone: "DLA", ...p } }),
  projectionsQuartiers: (p: Projection) => request<S["QuartierExpose"][]>("/projections/quartiers", { params: { zone: "DLA", ...p } }),
  projectionsResume: () => request<S["ResumeProjections"]>("/projections/resume", { params: { zone: "DLA" } }),
  // Administration (jeton requis)
  login: (email: string, mot_de_passe: string) =>
    request<S["JetonAcces"]>("/auth/login", { method: "POST", body: { email, mot_de_passe } }),
  logout: () => request<void>("/auth/logout", { method: "POST" }),
  adminEpisodes: () => request<S["Page_EpisodeAdmin_"]>("/admin/evenements", { params: { limit: 100 } }),
  updateEpisode: (id: number, body: S["ModificationEpisode"]) =>
    request<S["EpisodeAdmin"]>(`/admin/evenements/${id}`, { method: "PATCH", body }),
  adminReferences: (statut: S["StatutReference"] | null) =>
    request<S["Page_Reference_"]>("/admin/references", { params: { statut, limit: 100 } }),
  adminRuns: () => request<S["Page_Execution_"]>("/admin/pipeline/runs"),
  adminAudit: () => request<S["Page_EntreeAudit_"]>("/admin/audit"),
  addReference: (body: S["CreationReference"]) => request<S["Reference"]>("/admin/references", { method: "POST", body }),
  verifyReference: (id: number) => request<S["Reference"]>(`/admin/references/${id}/verification`, { method: "POST" }),
};
