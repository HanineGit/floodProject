import { useState, useMemo } from 'react'
import { useZone } from '../context/ZoneContext'
import { useQuartiers } from '../hooks/useApi'
import CarteMapLibre from '../components/CarteMapLibre'
import Etat from '../components/Etat'
import type { QuartierFeature } from '../services/api'

export default function Quartiers() {
  const { zone } = useZone()
  const qQuartiers = useQuartiers()
  const [selectedId, setSelectedId] = useState<number | null>(null)

  // Liste triée par score de vulnérabilité décroissant
  const quartiersTries = useMemo<QuartierFeature[]>(() => {
    if (!qQuartiers.data?.features) return []
    return [...qQuartiers.data.features]
      .filter((f) => f.properties.score_vulnerabilite !== null)
      .sort(
        (a, b) =>
          (b.properties.score_vulnerabilite ?? 0) -
          (a.properties.score_vulnerabilite ?? 0)
      )
  }, [qQuartiers.data])

  // Le quartier sélectionné (ou le premier de la liste par défaut)
  const selected: QuartierFeature | null = useMemo(() => {
    if (selectedId !== null) {
      return qQuartiers.data?.features.find((f) => f.properties.id === selectedId) ?? null
    }
    return quartiersTries[0] ?? null
  }, [selectedId, qQuartiers.data, quartiersTries])

  return (
    <div className="space-y-6">
      {/* Titre */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold text-[#0F58B6] uppercase tracking-wider">
            {zone?.nom ?? 'Douala'} · Exposition aux inondations
          </span>
          <h1 className="text-2xl font-bold tracking-tight mt-0.5">Quartiers</h1>
          <p className="text-xs text-[#5E6E81] max-w-3xl mt-1">
            Le score (0 à 100) est la probabilité, apprise sur les épisodes documentés, qu'un
            quartier soit touché lors d'un épisode de fortes pluies.
          </p>
        </div>
        <div className="flex items-end gap-3">
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">
              Rechercher un quartier
            </label>
            <input
              className="w-56 text-xs py-1.5 px-3 border border-slate-300 rounded bg-white"
              placeholder="Nom du quartier"
              type="text"
            />
          </div>
        </div>
      </div>

      {/* Carte + Fiche */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Carte (7 colonnes) */}
        <div className="lg:col-span-7 bg-white rounded-md border border-[#E2E7ED] p-4 flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-xs font-bold uppercase tracking-wider">Carte des scores</h2>
            <span className="text-[11px] text-slate-400">
              Cliquer sur un quartier pour afficher sa fiche
            </span>
          </div>
          <div className="relative w-full h-[420px] mt-3 rounded overflow-hidden border border-slate-200">
            <Etat query={qQuartiers} vide={(d) => d.features.length === 0}>
              {() =>
                zone && (
                  <CarteMapLibre
                    emprise={zone.emprise}
                    quartiers={qQuartiers.data}
                    selectedId={selectedId}
                    onSelect={setSelectedId}
                  />
                )
              }
            </Etat>
            <div className="absolute bottom-1 right-2 text-[9px] text-slate-600 bg-white/80 px-1.5 py-0.5 rounded pointer-events-none">
              © OpenStreetMap · OpenFreeMap
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
            <span className="font-mono text-[10px]">0</span>
            <div className="h-2.5 w-32 rounded-sm bg-gradient-to-r from-[#E6EEF7] via-[#7EA2CB] to-[#17457E] border border-slate-300"></div>
            <span className="font-mono text-[10px]">100</span>
            <span className="ml-1 text-slate-600">Classes de 20 points</span>
            <span className="text-slate-400 ml-auto">
              Contours (Voronoï) à partir d'OpenStreetMap
            </span>
          </div>
        </div>

        {/* Fiche quartier (5 colonnes) */}
        <div className="lg:col-span-5 bg-white rounded-md border border-[#E2E7ED] p-5 flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-xs font-bold uppercase tracking-wider">Fiche du quartier</h2>
            {selected && (
              <div className="text-xs font-mono text-slate-500">
                Rang{' '}
                <span className="font-bold text-[#0F1E2E]">
                  {quartiersTries.findIndex((q) => q.properties.id === selected.properties.id) + 1}
                </span>{' '}
                / {quartiersTries.length}
              </div>
            )}
          </div>

          {selected ? (
            <>
              <div className="flex items-center gap-4 mt-4">
                <div className="relative w-20 h-20 flex-shrink-0 flex items-center justify-center">
                  <svg className="w-20 h-20 -rotate-90" viewBox="0 0 36 36">
                    <path
                      className="text-slate-100"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3.5"
                    />
                    <path
                      className="text-[#0F58B6]"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="currentColor"
                      strokeDasharray={`${selected.properties.score_vulnerabilite ?? 0}, 100`}
                      strokeLinecap="round"
                      strokeWidth="3.5"
                    />
                  </svg>
                  <span className="absolute text-2xl font-bold">
                    {Math.round(selected.properties.score_vulnerabilite ?? 0)}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">
                    {selected.properties.arrondissement}
                  </span>
                  <h3 className="text-xl font-bold tracking-tight">
                    {selected.properties.nom}
                  </h3>
                  <span className="text-[10px] font-semibold text-[#3A4A5C] uppercase tracking-wider">
                    Score d'exposition
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 mt-4">
                <div className="p-2.5 bg-[#F8FAFC] border border-slate-200 rounded">
                  <div className="text-sm font-bold">
                    {selected.properties.population?.toLocaleString('fr-FR') ?? '—'}
                  </div>
                  <div className="text-[10px] text-slate-500">habitants</div>
                </div>
                <div className="p-2.5 bg-[#F8FAFC] border border-slate-200 rounded">
                  <div className="text-sm font-bold">
                    {selected.properties.methode_contour === 'voronoi' ? 'Voronoï' : 'Saisie'}
                  </div>
                  <div className="text-[10px] text-slate-500">contour</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 mt-4 pt-3 border-t border-slate-100">
                <button className="py-2 bg-[#0F58B6] text-white rounded text-xs font-semibold">
                  Prévision du quartier
                </button>
                <button className="py-2 bg-white border border-slate-300 rounded text-xs font-semibold">
                  Projection 2050
                </button>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500 py-8 text-center">
              Cliquez sur un quartier de la carte pour afficher sa fiche.
            </p>
          )}
        </div>
      </section>

      {/* Tableau de classement */}
      <section className="bg-white rounded-md border border-[#E2E7ED] p-5">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <h2 className="text-base font-bold tracking-tight">
            Classement des {quartiersTries.length} quartiers
          </h2>
          <span className="text-xs text-slate-400">{quartiersTries.length} quartiers</span>
        </div>
        <div className="overflow-x-auto mt-2">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[10.5px] uppercase tracking-wider text-slate-500 font-semibold">
                <th className="py-2.5 px-3">Rang</th>
                <th className="py-2.5 px-3">Quartier</th>
                <th className="py-2.5 px-3">Arrondissement</th>
                <th className="py-2.5 px-3 w-48">Score</th>
                <th className="py-2.5 px-3 text-right">Population</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {quartiersTries.map((d, i) => (
                <tr
                  key={d.properties.id}
                  onClick={() => setSelectedId(d.properties.id)}
                  className={`cursor-pointer ${
                    selected?.properties.id === d.properties.id
                      ? 'bg-[#EBF3FB] border-l-4 border-[#0F58B6] font-semibold'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="py-2.5 px-3 text-slate-500 font-mono">{i + 1}</td>
                  <td className="py-2.5 px-3 font-medium text-[#0F1E2E]">
                    {d.properties.nom}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">
                    {d.properties.arrondissement}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-2">
                      <div className="w-24 bg-slate-100 rounded h-2 overflow-hidden">
                        <div
                          className="bg-[#0F58B6] h-full"
                          style={{ width: `${d.properties.score_vulnerabilite ?? 0}%` }}
                        ></div>
                      </div>
                      <span className="font-mono text-[11px] text-slate-700 font-semibold">
                        {(d.properties.score_vulnerabilite ?? 0).toFixed(1).replace('.', ',')}
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right text-slate-600 font-mono">
                    {d.properties.population?.toLocaleString('fr-FR') ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}