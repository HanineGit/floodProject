const BASE = import.meta.env.VITE_API_URL ?? '/api/v1'

export type ModuleZone = 'observer' | 'prevoir' | 'projeter'

export type Zone = {
  code: 'DLA' | 'EXN'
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

// ⬇️ TYPES POUR LES PRÉVISIONS ⬇️
export type NiveauRisque = 'faible' | 'modere' | 'eleve'

export type PrevisionQuartier = {
  quartier_id: number
  quartier: string
  date_cible: string
  probabilite: string
  niveau: NiveauRisque
}

export type PrevisionsReponse = {
  zone: string
  date_emission: string
  horizon_h: 24 | 48 | 72
  modele: { nom: string; version: string; algorithme: string }
  quartiers: PrevisionQuartier[]
}
// ⬆️ FIN DES TYPES PRÉVISIONS ⬆️

async function get<T>(path: string): Promise<T> {
  const r = await fetch(`${BASE}${path}`)
  if (!r.ok) {
    let titre = `Erreur ${r.status}`
    try {
      const p = (await r.json()) as { title?: string }
      if (p.title) titre = p.title
    } catch {
      /* corps non JSON */
    }
    throw new Error(titre)
  }

  // ⚠️ PARADE TEMPORAIRE : le backend renvoie parfois
  // des nombres invalides (ex : 48.40 au lieu de 48.4).
  // On nettoie avant de parser.
  const texte = await r.text()
  const textePropre = texte.replace(/(\d+\.\d*?)0+(?=[,}\]])/g, '$1')
  return JSON.parse(textePropre) as T
}

export const api = {
  zones: () => get<Zone[]>('/zones'),
  quartiers: (zone: string) =>
    get<QuartiersGeoJSON>(`/quartiers?zone=${encodeURIComponent(zone)}`),
  quartier: (id: number) => get<unknown>(`/quartiers/${id}`),
  evenements: (zone: string) =>
    get<unknown>(`/evenements?zone=${encodeURIComponent(zone)}`),
  emprise: (id: number) => get<unknown>(`/evenements/${id}/emprise`),
  previsions: (zone: string, horizon = 24) =>
    get<PrevisionsReponse>(
      `/previsions?zone=${encodeURIComponent(zone)}&horizon=${horizon}`
    ),
}

// ⬇️ TYPES POUR LES ÉVÉNEMENTS ⬇️
export type Evenement = {
  id: number
  zone: string
  nom: string
  date_debut: string
  date_fin: string | null
  pluie_24h_mm: number | null
  pluie_72h_mm: string | null
  surface_inondee_ha: string | null
}

export type EvenementsReponse = {
  total: number
  limit: number
  offset: number
  elements: Evenement[]
}
// ⬆️ FIN DES TYPES ÉVÉNEMENTS ⬆️