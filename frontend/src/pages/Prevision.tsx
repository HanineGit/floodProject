import { useState } from 'react'
import { useZone } from '../context/ZoneContext'
import { usePrevisions } from '../hooks/useApi'
import CarteMapLibre from '../components/CarteMapLibre'
import Etat from '../components/Etat'
import type { PrevisionsReponse } from '../services/api'

export default function Prevision() {
  const { zone } = useZone()
  const [horizon, setHorizon] = useState<24 | 48 | 72>(24)
  const qPrevisions = usePrevisions(horizon)

  return (
    <div className="space-y-6 p-6">
      {/* Warning */}
      <div className="bg-amber-50 border border-amber-200 px-4 py-2.5 rounded text-xs text-amber-900 flex items-center gap-2">
        <span className="text-amber-600">⚠</span>
        <span>
          <strong>Prévision expérimentale.</strong> Elle ne remplace pas les alertes et les consignes des autorités.
        </span>
      </div>

      {/* Titre */}
      <div className="flex flex-col md:flex-row justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F58B6] font-mono">
            {zone?.nom ?? 'Douala'} · RISQUE D'INONDATION
          </span>
          <h1 className="text-2xl font-bold tracking-tight mt-0.5">Prévision à 72 heures</h1>
          <p className="text-xs text-slate-500 mt-1">Données actualisées automatiquement via l'API.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded border border-slate-300 p-0.5 bg-white text-xs">
            <button className="px-3 py-1.5 font-medium rounded bg-[#0F58B6] text-white shadow-sm">
              Prévision en cours
            </button>
            <button className="px-3 py-1.5 font-medium text-slate-600 hover:text-slate-900">
              Rejeu d'un épisode
            </button>
          </div>
        </div>
      </div>

      {/* Onglets horizon */}
      <div className="flex items-center space-x-2 border-b border-slate-200 pb-2">
        {([24, 48, 72] as const).map((h) => (
          <button
            key={h}
            onClick={() => setHorizon(h)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center space-x-1.5 border ${
              horizon === h
                ? 'border-[#0F58B6] bg-blue-50 text-[#0F58B6]'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <span>+{h} h</span>
          </button>
        ))}
      </div>

      {/* KPI statiques (à brancher plus tard) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider font-mono">
            Niveau pour la ville
          </span>
          <div className="flex flex-col items-center my-2">
            <div className="text-3xl font-extrabold text-slate-900 font-mono">0,05</div>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-300 mt-2">
              <span className="w-2 h-2 rounded-full bg-slate-400 mr-1.5" /> Faible
            </span>
          </div>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider font-mono">
            Quartiers
          </span>
          <div className="h-8 w-full rounded flex overflow-hidden border border-slate-300 my-3">
            <div className="bg-slate-300 text-slate-700 text-xs flex items-center justify-center w-full">
              92
            </div>
          </div>
          <div className="flex justify-between text-[11px] text-slate-600 font-mono">
            <span>Élevé <strong className="text-slate-900">0</strong></span>
            <span>Modéré <strong className="text-slate-900">0</strong></span>
            <span>Faible <strong className="text-slate-900">92</strong></span>
          </div>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider font-mono">
            Conditions retenues
          </span>
          <div className="grid grid-cols-3 gap-2.5 my-2">
            <div className="border border-slate-200 rounded p-2.5">
              <div className="text-lg font-bold font-mono">5,5</div>
              <div className="text-[10px] text-slate-500">mm · pluie 2j</div>
            </div>
            <div className="border border-slate-200 rounded p-2.5">
              <div className="text-lg font-bold font-mono">0,67</div>
              <div className="text-[10px] text-slate-500">m · marée</div>
            </div>
            <div className="border border-slate-200 rounded p-2.5">
              <div className="text-lg font-bold font-mono">54</div>
              <div className="text-[10px] text-slate-500">mm · 5j avant</div>
            </div>
          </div>
        </div>
      </div>

      {/* Carte + Exposés */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white rounded-lg border border-slate-200 shadow-sm flex flex-col">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-bold">Niveau par quartier</h3>
            <span className="text-xs text-slate-500 font-mono">+{horizon} h</span>
          </div>
          <div className="relative flex-1 min-h-[380px] bg-slate-100">
            {zone && (
              <CarteMapLibre
                emprise={zone.emprise}
                mode="niveau"
                libelle="Carte des risques d'inondation"
              />
            )}
          </div>
          <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-slate-300 border border-slate-400" />Faible
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-amber-500 border border-amber-700" />Modéré
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-red-700 border border-red-900" />Élevé
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-lg border border-slate-200 p-4 shadow-sm flex flex-col">
          <h3 className="text-xs font-bold uppercase tracking-wider mb-3">
            Quartiers les plus exposés
          </h3>
          <Etat
            query={qPrevisions}
            vide={(d: PrevisionsReponse) => d.quartiers.length === 0}
          >
            {(data: PrevisionsReponse) => (
              <div className="grid grid-cols-2 gap-2 text-xs overflow-y-auto max-h-[320px]">
                {data.quartiers.map((q) => (
                  <div
                    key={q.quartier_id}
                    className="p-2 rounded border border-slate-200 bg-slate-50/70"
                  >
                    <div className="font-semibold text-slate-800 truncate">{q.quartier}</div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      {q.niveau} · {q.probabilite}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Etat>
        </div>
      </div>
    </div>
  )
}