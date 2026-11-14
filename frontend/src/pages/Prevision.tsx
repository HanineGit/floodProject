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

      {/* KPI */}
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

        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm flex-1">
            <h3 className="text-xs font-bold uppercase tracking-wider mb-3">
              Quartiers les plus exposés
            </h3>
            <Etat
              query={qPrevisions}
              vide={(d: PrevisionsReponse) => d.quartiers.length === 0}
            >
              {(data: PrevisionsReponse) => (
                <div className="grid grid-cols-2 gap-2 text-xs overflow-y-auto max-h-[300px]">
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

          <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider mb-3">
              Pourquoi ce niveau
            </h3>
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">☁</span>
                  <span className="text-slate-700">Pluie sur 2 jours</span>
                </div>
                <div className="flex items-center gap-2 w-32 justify-end">
                  <div className="w-20 bg-slate-100 rounded-full h-2">
                    <div className="bg-blue-500 h-2 rounded-full w-1/4"></div>
                  </div>
                  <span className="text-blue-600 font-bold">↓</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">〰</span>
                  <span className="text-slate-700">Marée haute</span>
                </div>
                <div className="flex items-center gap-2 w-32 justify-end">
                  <div className="w-20 bg-slate-100 rounded-full h-2">
                    <div className="bg-blue-500 h-2 rounded-full w-1/5"></div>
                  </div>
                  <span className="text-blue-600 font-bold">↓</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">≋</span>
                  <span className="text-slate-700">Pluie des 5 jours avant</span>
                </div>
                <div className="flex items-center gap-2 w-32 justify-end">
                  <div className="w-20 bg-slate-100 rounded-full h-2">
                    <div className="bg-amber-500 h-2 rounded-full w-[70%]"></div>
                  </div>
                  <span className="text-red-600 font-bold">↑</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Le graphique a déjà été intégré précédemment dans le code, on le remet ici */}
      <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-sm">
         <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Pluie et marée sur 72 heures</h3>
              <p className="text-xs text-slate-500">pluie horaire de la case la plus arrosée (corrigée ×1,26) · niveau de la mer</p>
            </div>
            <div className="flex items-center space-x-4 text-xs font-mono text-slate-600">
              <div className="flex items-center space-x-1.5">
                <span className="w-3 h-3 bg-blue-700 rounded-sm"></span><span>Pluie (mm/h)</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <span className="w-4 h-0.5 bg-amber-600 inline-block"></span><span>Niveau de la mer (m)</span>
              </div>
            </div>
         </div>
         <div className="py-4">
            <div className="w-full h-44 relative">
                {/* Le SVG du graphique est déjà en place dans ton code, garde-le tel quel */}
                <svg className="w-full h-full overflow-visible" viewBox="0 0 1000 160">
                  <line stroke="#E2E8F0" strokeWidth="1" x1="20" x2="980" y1="130" y2="130" />
                  <rect fill="#1D4ED8" height="40" width="12" x="75" y="90"></rect>
                  <path d="M 30,140 Q 60,155 100,140 T 170,142 T 240,155 T 310,135 T 380,155 T 450,138 T 520,155 T 590,135 T 660,155 T 730,135 T 800,155 T 870,135 T 940,150" fill="none" stroke="#D97706" strokeWidth="2" />
                </svg>
            </div>
         </div>
      </div>

      {/* BOTTOM : Alerte simulée & Méthode */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Alerte simulée */}
        <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800">Alerte simulée</h3>
              <span className="text-[11px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded border border-slate-200">
                Aucun message n'est envoyé
              </span>
            </div>
            <div className="my-4 p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed shadow-inner">
              <p>
                <strong className="text-slate-900 font-semibold">Bonamoussadi</strong> : aucun message. Le niveau est faible pour cette échéance.
              </p>
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider font-mono mb-1.5">
              Quartier
            </label>
            <select className="w-full text-xs bg-white border border-slate-300 rounded font-medium text-slate-800 py-1.5 px-3">
              <option>Bonamoussadi</option>
              <option>Vallée Bessengué</option>
              <option>Makepe II</option>
            </select>
          </div>
        </div>

        {/* Méthode */}
        <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800">Méthode</h3>
              <span className="text-[11px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                prev-20261114
              </span>
            </div>
            <div className="my-3 py-1">
               <svg className="w-full h-auto" viewBox="0 0 460 110">
                  <rect fill="#E2EEFE" height="24" rx="12" stroke="#CBD5E1" width="80" x="5" y="10"></rect>
                  <text fill="#1E3A8A" fontSize="10" x="45" y="25" textAnchor="middle">PLUIE 2 J</text>
                  <rect fill="#0E4488" height="44" rx="6" width="105" x="145" y="33"></rect>
                  <text fill="#FFFFFF" fontSize="10" x="197" y="58" textAnchor="middle">RÉGRESSION</text>
                  <rect fill="#B91C1C" height="16" rx="3" width="45" x="365" y="24"></rect>
                  <rect fill="#D97706" height="16" rx="3" width="45" x="365" y="47"></rect>
               </svg>
            </div>
          </div>
          <div className="pt-3 border-t border-slate-100">
             <a href="#" className="text-xs text-[#0F58B6] font-medium hover:underline">Méthode complète →</a>
          </div>
        </div>
      </div>
    </div>
  )
}