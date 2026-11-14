import Etat from '../components/Etat'
import ModuleIndisponible from '../components/ModuleIndisponible'
import { useZone } from '../context/ZoneContext'
import { useEvenements } from '../hooks/useApi'
import { dateCourte, nombre, numerique } from '../lib/format'

/** Page provisoire : la maquette « Observation radar » reste à intégrer. */
export default function ObservationRadar() {
  const { zone } = useZone()
  const ev = useEvenements()

  if (zone && !zone.modules.includes('observer')) {
    return (
      <div className="p-6">
        <ModuleIndisponible module="Observation radar" zoneCible="EXN" lien="/observation-radar" />
      </div>
    )
  }

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div>
        <span className="text-[11px] font-bold text-brand-blue">{zone?.nom} · Observation radar</span>
        <h1 className="mt-0.5 font-barlow text-2xl font-bold tracking-tight text-brand-ink">Observation radar</h1>
        <p className="mt-1 max-w-3xl text-xs leading-relaxed text-brand-ink3">{zone?.description}</p>
      </div>
      <section className="rounded-md border border-brand-line bg-white p-5 shadow-sm">
        <h2 className="text-xs font-bold tracking-wider text-brand-ink">Épisodes</h2>
        <Etat query={ev} vide={(d) => d.elements.length === 0}>
          {(d) => (
            <ul className="mt-3 divide-y divide-slate-100 text-xs">
              {d.elements.map((e) => (
                <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <span className="font-semibold text-brand-ink">{e.nom}</span>
                  <span className="font-mono text-slate-600">
                    {dateCourte(e.date_debut)} → {dateCourte(e.date_fin)} ·{' '}
                    {nombre((numerique(e.surface_inondee_ha) ?? 0) / 100)} km²
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Etat>
      </section>
    </div>
  )
}
