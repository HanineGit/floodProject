export type Niveau = 'faible' | 'modere' | 'eleve'

// Seuils du CDC §8.7 (paramétrables côté backend). Ici : affichage de la jauge uniquement.
export const SEUIL_MODERE = 0.3
export const SEUIL_ELEVE = 0.6

export const NIVEAU_LABEL: Record<Niveau, string> = {
  faible: 'Faible',
  modere: 'Modéré',
  eleve: 'Élevé',
}

export function estNiveau(v: unknown): v is Niveau {
  return v === 'faible' || v === 'modere' || v === 'eleve'
}

/** Nombre au format français : 1 234,5 */
export function nombre(v: number | string | null | undefined, decimales = 0): string {
  if (v === null || v === undefined || v === '') return '—'
  const n = typeof v === 'string' ? Number(v) : v
  if (!Number.isFinite(n)) return '—'
  return new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  }).format(n)
}

/** Date affichée en heure de Douala (NF-14), stockée en UTC. */
export function dateDouala(iso: string | null | undefined, avecHeure = true): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Africa/Douala',
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    ...(avecHeure ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(d)
}

export function dateCourte(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Africa/Douala',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d)
}

export function numerique(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    return Number.isFinite(n) ? n : null
  }
  return null
}

/** « novembre 2024 » */
export function moisAnnee(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat('fr-FR', { timeZone: 'Africa/Douala', month: 'long', year: 'numeric' }).format(d)
}
