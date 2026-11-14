import { Link } from 'react-router-dom'
import { useQuartierDetail } from '../hooks/useApi'
import { nombre, numerique } from '../lib/format'
import type { QuartierDetail } from '../services/api'
import Etat from './Etat'
import Icone, { type NomIcone } from './Icone'
import RadarChart, { type AxeRadar } from './RadarChart'

function libelleComposante(cle: string): string {
  const k = cle.toLowerCase()
  if (k.includes('freq')) return 'FRÉQUENCE'
  if (k.includes('hand')) return 'HAND BAS'
  if (k.includes('pop')) return 'POPULATION'
  if (k.includes('mangrove')) return 'MANGROVE'
  if (k.includes('bati')) return 'BÂTI'
  return cle.replace(/_/g, ' ').toUpperCase()
}

/** Accepte {cle: 0.4} ou {cle: {valeur_normalisee: 0.4, poids: 0.35}} ou une liste d'objets. */
export function composantesVersAxes(c: unknown): AxeRadar[] {
  const valeurDe = (v: unknown): number | null => {
    const direct = numerique(v)
    if (direct !== null) return direct
    if (v && typeof v === 'object') {
      const o = v as Record<string, unknown>
      return numerique(o.valeur_normalisee ?? o.normalisee ?? o.valeur ?? o.value)
    }
    return null
  }
  const axes: AxeRadar[] = []
  if (Array.isArray(c)) {
    for (const item of c) {
      if (item && typeof item === 'object') {
        const o = item as Record<string, unknown>
        const nom = String(o.nom ?? o.cle ?? o.composante ?? '')
        const v = valeurDe(o)
        if (nom && v !== null) axes.push({ label: libelleComposante(nom), valeur: v })
      }
    }
  } else if (c && typeof c === 'object') {
    for (const [k, v] of Object.entries(c as Record<string, unknown>)) {
      const val = valeurDe(v)
      if (val !== null) axes.push({ label: libelleComposante(k), valeur: val })
    }
  }
  return axes
}

function nomArrondissement(a: QuartierDetail['arrondissement']): string {
  if (!a) return ''
  return typeof a === 'string' ? a : (a.nom ?? '')
}

function Mesure({
  icone,
  valeur,
  unite,
  fond,
}: {
  icone: NomIcone
  valeur: string
  unite: string
  fond: string
}) {
  return (
    <div className="flex items-center gap-2.5 rounded border border-slate-200/80 bg-[#F8FAFC] p-2.5">
      <div className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded ${fond}`}>
        <Icone nom={icone} />
      </div>
      <div>
        <div className="font-mono-val text-sm font-bold leading-tight text-brand-ink">{valeur}</div>
        <div className="text-[11px] text-brand-ink3">{unite}</div>
      </div>
    </div>
  )
}

type Props = { id: number | null; rang?: number; total?: number }

export default function FicheQuartier({ id, rang, total }: Props) {
  const q = useQuartierDetail(id)

  if (id === null) {
    return <p className="p-4 text-xs text-brand-ink3">Cliquez sur un quartier pour afficher sa fiche.</p>
  }

  return (
    <Etat query={q}>
      {(d) => {
        const score = numerique(d.indice_vulnerabilite?.score)
        const axes = composantesVersAxes(d.indice_vulnerabilite?.composantes)
        const bati = numerique(d.taux_bati)
        const episodes = d.nb_episodes_inondes ?? 0
        const arr = nomArrondissement(d.arrondissement)
        return (
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-xs font-bold tracking-wider text-brand-ink">Fiche du quartier</h2>
              {rang !== undefined && total !== undefined && (
                <div className="font-mono text-xs text-slate-500">
                  Rang <span className="font-bold text-brand-ink">{rang}</span> / {total}
                </div>
              )}
            </div>

            <div className="mt-4 flex items-center gap-4">
              <div
                className="relative flex h-20 w-20 flex-shrink-0 items-center justify-center"
                role="img"
                aria-label={`Score d’exposition : ${score === null ? 'non disponible' : Math.round(score)} sur 100`}
              >
                <svg className="h-20 w-20 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
                  <path
                    className="text-slate-100"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.5"
                  />
                  <path
                    className="text-brand-blue"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="currentColor"
                    strokeDasharray={`${Math.max(0, Math.min(100, score ?? 0))}, 100`}
                    strokeLinecap="round"
                    strokeWidth="3.5"
                  />
                </svg>
                <span className="absolute font-barlow text-2xl font-bold text-brand-ink">
                  {score === null ? '—' : Math.round(score)}
                </span>
              </div>
              <div>
                {arr && <span className="block text-[11px] font-medium text-slate-500">{arr}</span>}
                <h3 className="font-barlow text-xl font-bold tracking-tight text-brand-ink">{d.nom}</h3>
                <span className="text-[11px] font-semibold text-brand-ink3">
                  Score d’exposition
                  {d.indice_vulnerabilite?.version ? ` · méthode ${d.indice_vulnerabilite.version}` : ''}
                </span>
              </div>
            </div>

            {axes.length >= 3 ? (
              <div className="mt-4 flex flex-col items-center rounded border border-slate-100 bg-[#F8FAFC] p-3">
                <RadarChart axes={axes} />
                <p className="text-[11px] text-slate-500">Composantes normalisées de l’indice (0 à 100)</p>
              </div>
            ) : (
              <p className="mt-4 rounded border border-slate-100 bg-[#F8FAFC] p-3 text-[11px] text-slate-500">
                Détail des composantes indisponible pour ce quartier.
              </p>
            )}

            <div className="mt-3.5 grid grid-cols-2 gap-2.5">
              <Mesure
                icone="habitants"
                valeur={nombre(d.population)}
                unite="habitants"
                fond="bg-blue-50 text-brand-blue"
              />
              <Mesure
                icone="hauteur"
                valeur={`${nombre(numerique(d.hand_moyen_m), 1)} m`}
                unite="au-dessus du drainage (HAND)"
                fond="bg-blue-50 text-brand-blue"
              />
              <Mesure
                icone="fleche"
                valeur={`${nombre(numerique(d.altitude_moyenne_m), 1)} m`}
                unite="altitude moyenne"
                fond="bg-amber-50 text-amber-600"
              />
              <Mesure
                icone="bati"
                valeur={bati === null ? '—' : `${nombre(bati * 100)} %`}
                unite="de surface bâtie"
                fond="bg-slate-100 text-slate-600"
              />
            </div>

            <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
              <span className="text-[11px] font-bold text-slate-500">Touché lors d’épisodes passés</span>
              <span className="font-mono text-xs font-semibold text-slate-700">
                {episodes} épisode{episodes > 1 ? 's' : ''}
              </span>
            </div>

            {d.sources && d.sources.length > 0 && (
              <p className="mt-2 text-[11px] text-slate-400">Sources : {d.sources.join(', ')}</p>
            )}

            <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-3">
              <Link
                to={`/prevision?quartier=${d.id}`}
                className="rounded bg-brand-blue py-2 text-center text-xs font-semibold text-white shadow-sm hover:bg-brand-blueHover"
              >
                Prévision du quartier
              </Link>
              <Link
                to="/projection-2050"
                className="rounded border border-slate-300 bg-white py-2 text-center text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Projection 2050
              </Link>
            </div>
          </div>
        )
      }}
    </Etat>
  )
}
