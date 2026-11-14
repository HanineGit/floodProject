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

async function get<T>(path: string): Promise<T> {
  const r = await fetch(`${BASE}${path}`)
  if (!r.ok) {
    // erreurs au format problem+json : on affiche seulement le titre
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

export const api = {
  zones: () => get<Zone[]>('/zones'),
  quartiers: (zone: string) =>
    get<QuartiersGeoJSON>(`/quartiers?zone=${encodeURIComponent(zone)}`),
  quartier: (id: number) => get<unknown>(`/quartiers/${id}`),
  evenements: (zone: string) =>
    get<unknown>(`/evenements?zone=${encodeURIComponent(zone)}`),
  emprise: (id: number) => get<unknown>(`/evenements/${id}/emprise`),
  previsions: (zone: string, horizon = 24) =>
    get<unknown>(`/previsions?zone=${encodeURIComponent(zone)}&horizon=${horizon}`),
}