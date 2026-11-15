/**
 * Lecture tolérante des réponses dont la forme exacte n'est pas encore figée
 * (images, validation, projections…). Aucune valeur n'est inventée : si la
 * donnée est introuvable, on renvoie null et la page affiche un tiret.
 */
import { numerique } from './format'

export type Emprise = [number, number, number, number] // ouest, sud, est, nord

export type ImageRadar = {
  url: string
  emprise: Emprise
  date?: string
  capteur?: string
}

/** Cherche en profondeur la première clé qui correspond au motif. */
export function trouver(o: unknown, motif: RegExp, profondeur = 4): { cle: string; valeur: unknown } | null {
  if (!o || typeof o !== 'object' || profondeur < 0) return null
  const entries = Array.isArray(o) ? o.map((v, i) => [String(i), v] as const) : Object.entries(o)
  for (const [k, v] of entries) {
    if (motif.test(k) && v !== null && typeof v !== 'object') return { cle: k, valeur: v }
  }
  for (const [, v] of entries) {
    if (v && typeof v === 'object') {
      const r = trouver(v, motif, profondeur - 1)
      if (r) return r
    }
  }
  return null
}

export function nombreDe(o: unknown, motif: RegExp): number | null {
  const r = trouver(o, motif)
  return r ? numerique(r.valeur) : null
}

export function texteDe(o: unknown, motif: RegExp): string | null {
  const r = trouver(o, motif)
  return r && typeof r.valeur === 'string' ? r.valeur : null
}

/** Pourcentage 0-100 à partir d'une valeur donnée en ratio (0-1) ou en pourcent. */
export function pourcent(v: number | null): number | null {
  if (v === null) return null
  return v <= 1 ? v * 100 : v
}

/** Surface en km² : convertit les hectares si la clé le précise. */
export function surfaceKm2(o: unknown, motif: RegExp): number | null {
  const r = trouver(o, motif)
  if (!r) return null
  const n = numerique(r.valeur)
  if (n === null) return null
  return /(^|_)ha($|_)/i.test(r.cle) ? n / 100 : n
}

export function emprise4(v: unknown): Emprise | null {
  if (Array.isArray(v) && v.length === 4) {
    const n = v.map(numerique)
    return n.every((x) => x !== null) ? (n as Emprise) : null
  }
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>
    const t = [
      numerique(o.ouest ?? o.west ?? o.minx ?? o.min_lon),
      numerique(o.sud ?? o.south ?? o.miny ?? o.min_lat),
      numerique(o.est ?? o.east ?? o.maxx ?? o.max_lon),
      numerique(o.nord ?? o.north ?? o.maxy ?? o.max_lat),
    ]
    return t.every((x) => x !== null) ? (t as Emprise) : null
  }
  return null
}

function lireUne(v: unknown): ImageRadar | null {
  if (!v || typeof v !== 'object') return null
  const o = v as Record<string, unknown>
  const brut = o.url ?? o.chemin ?? o.path ?? o.src ?? o.fichier
  const emprise = emprise4(o.emprise ?? o.bounds ?? o.bbox ?? o.coordonnees)
  if (typeof brut !== 'string' || !emprise) return null
  const url = /^(https?:)?\/\//.test(brut) || brut.startsWith('/') ? brut : `/${brut}`
  const date = o.date ?? o.date_acquisition ?? o.date_acquisition_utc
  const capteur = o.capteur ?? o.sensor
  return {
    url,
    emprise,
    date: typeof date === 'string' ? date : undefined,
    capteur: typeof capteur === 'string' ? capteur : undefined,
  }
}

/** Accepte {avant:{…}, apres:{…}} ou une liste d'objets avec un champ « role ». */
export function lireImages(d: unknown): { avant: ImageRadar | null; apres: ImageRadar | null } {
  if (!d || typeof d !== 'object') return { avant: null, apres: null }
  const o = d as Record<string, unknown>
  if (o.avant || o.apres) return { avant: lireUne(o.avant), apres: lireUne(o.apres) }
  const liste = Array.isArray(d) ? d : (o.images ?? o.elements)
  if (Array.isArray(liste)) {
    const trouve = (re: RegExp) =>
      lireUne(liste.find((x) => x && typeof x === 'object' && re.test(String((x as Record<string, unknown>).role ?? (x as Record<string, unknown>).type ?? (x as Record<string, unknown>).nom ?? ''))))
    return { avant: trouve(/avant|before/i), apres: trouve(/apr[eè]s|after/i) }
  }
  return { avant: null, apres: null }
}
