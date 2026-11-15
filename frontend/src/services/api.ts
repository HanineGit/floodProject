const BASE = import.meta.env.VITE_API_URL ?? '/api/v1'

/* ───────── Types (alignés sur les réponses réelles de l'API) ───────── */

export type ModuleZone = 'observer' | 'prevoir' | 'projeter'
export type CodeZone = 'DLA' | 'EXN'

export type Zone = {
  code: CodeZone
  nom: string
  modules: ModuleZone[]
  description: string
  emprise: [number, number, number, number] // ouest, sud, est, nord
}

export type QuartierProps = {
  id: number
  nom: string
  arrondissement_id: number
  arrondissement: string
  zone: string
  population: number | null
  methode_contour: string
  score_vulnerabilite: number | null
  // ajoutés côté front pour la carte de prévision
  niveau?: 'faible' | 'modere' | 'eleve'
  probabilite?: number
}

export type QuartierFeature = {
  type: 'Feature'
  geometry: { type: 'MultiPolygon'; coordinates: number[][][][] }
  properties: QuartierProps
}

export type QuartiersGeoJSON = {
  type: 'FeatureCollection'
  features: QuartierFeature[]
}

export type PrevisionQuartier = {
  quartier_id: number
  quartier: string
  date_cible: string
  probabilite: string // renvoyée en texte par l'API : "0.095"
  niveau: 'faible' | 'modere' | 'eleve'
}

export type PrevisionsReponse = {
  zone: string
  date_emission: string
  horizon_h: number
  modele: { nom: string; version: string; algorithme: string }
  quartiers: PrevisionQuartier[]
}

export type Evenement = {
  id: number
  zone: string
  nom: string
  date_debut: string
  date_fin: string | null
  pluie_24h_mm: string | null
  pluie_72h_mm: string | null
  surface_inondee_ha: string | null
}

export type EvenementsReponse = {
  total: number
  limit: number
  offset: number
  elements: Evenement[]
}

/** Fiche quartier : champs du CDC §10.6. Tout est optionnel : le backend peut en omettre. */
export type QuartierDetail = {
  id: number
  nom: string
  arrondissement?: string | { nom?: string; code?: string } | null
  population?: number | null
  hand_moyen_m?: number | string | null
  altitude_moyenne_m?: number | string | null
  taux_bati?: number | string | null
  mangrove_perdue_ha?: number | string | null
  nb_episodes_inondes?: number | null
  indice_vulnerabilite?: {
    score?: number | string | null
    version?: string
    composantes?: unknown
  } | null
  dernier_episode?: Record<string, unknown> | null
  prevision?: Record<string, unknown> | null
  sources?: string[]
}

/* ───────── Client ───────── */

async function get<T>(path: string): Promise<T> {
  const r = await fetch(`${BASE}${path}`)
  if (!r.ok) {
    // erreurs au format problem+json : on n'affiche que le titre
    let titre = `Erreur ${r.status}`
    try {
      const p = (await r.json()) as { title?: string }
      if (p.title) titre = p.title
    } catch {
      /* corps non JSON */
    }
    throw new Error(titre)
  }
  return r.json() as Promise<T>
}

const q = encodeURIComponent

export const api = {
  health: () => get<unknown>('/health'),
  zones: () => get<Zone[]>('/zones'),
  quartiers: (zone: string) => get<QuartiersGeoJSON>(`/quartiers?zone=${q(zone)}`),
  quartier: (id: number) => get<QuartierDetail>(`/quartiers/${id}`),
  evenements: (zone: string) => get<EvenementsReponse>(`/evenements?zone=${q(zone)}`),
  emprise: (id: number) => get<unknown>(`/evenements/${id}/emprise`),
  imagesEvenement: (id: number) => get<unknown>(`/evenements/${id}/images`),
  validation: (id: number) => get<unknown>(`/evenements/${id}/validation`),
  statistiquesEvenement: (id: number) => get<unknown>(`/evenements/${id}/statistiques`),
  previsions: (zone: string, horizon: number) =>
    get<PrevisionsReponse>(`/previsions?zone=${q(zone)}&horizon=${horizon}`),
  previsionQuartier: (id: number) => get<unknown>(`/previsions/quartiers/${id}`),
  fenetresCritiques: (zone: string) => get<unknown>(`/fenetres-critiques?zone=${q(zone)}`),
  projections: (annee: number, ssp: string, borne = 'mediane', mangrove = 'preservee') =>
    get<unknown>(
      `/projections?annee=${annee}&ssp=${q(ssp)}&borne=${borne}&scenario_mangrove=${mangrove}`,
    ),
}
