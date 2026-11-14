/*
 * Copyright (c) - All Rights Reserved.
 * 
 * See the LICENSE file for more information.
 */

import { useState } from 'react';

const DISTRICTS = [
  { id: 1, name: 'Bonamoussadi', arr: 'Douala V', score: 90.7, pop: '47 123', hand: '8,4 m', episodes: 2 },
  { id: 2, name: 'Vallée Bessengué', arr: 'Douala I', score: 89.6, pop: '28 400', hand: '3,1 m', episodes: 3 },
  { id: 3, name: 'Bonadouma', arr: 'Douala I', score: 89.3, pop: '31 100', hand: '1,8 m', episodes: 0 },
  { id: 4, name: 'Makepe II Bonamoussadi', arr: 'Douala V', score: 88.6, pop: '35 900', hand: '9,6 m', episodes: 4 },
  { id: 5, name: 'Yassa', arr: 'Douala III', score: 87.4, pop: '18 200', hand: '5,4 m', episodes: 0 },
  { id: 6, name: 'Ndogpassi III', arr: 'Douala III', score: 86.5, pop: '32 500', hand: '5,8 m', episodes: 3 },
  { id: 7, name: 'Makepe II Yonyong', arr: 'Douala V', score: 78.7, pop: '29 800', hand: '4,2 m', episodes: 3 },
  { id: 8, name: 'Bonamoussongo', arr: 'Douala V', score: 78.0, pop: '26 500', hand: '7,3 m', episodes: 0 },
  { id: 9, name: 'KM 6', arr: 'Douala II', score: 77.4, pop: '14 300', hand: '1,2 m', episodes: 0 },
  { id: 10, name: 'New Bell', arr: 'Douala II', score: 73.0, pop: '16 355', hand: '1,2 m', episodes: 2 },
  { id: 11, name: 'Babylone', arr: 'Douala II', score: 71.0, pop: '12 100', hand: '1,4 m', episodes: 0 },
  { id: 12, name: 'Mabanda', arr: 'Douala IV', score: 69.9, pop: '9 800', hand: '2,6 m', episodes: 5 },
  { id: 13, name: 'Bépanda', arr: 'Douala V', score: 68.2, pop: '38 200', hand: '7,2 m', episodes: 3 },
  { id: 14, name: 'Cité SIC', arr: 'Douala V', score: 66.2, pop: '22 100', hand: '10,0 m', episodes: 0 },
  { id: 15, name: 'Kambo', arr: 'Douala III', score: 65.3, pop: '11 400', hand: '10,9 m', episodes: 0 },
];

export default function Quartiers() {
  const [selected, setSelected] = useState(DISTRICTS[0]);

  return (
    <div className="space-y-6">
      {/* Titre */}
      <div className="flex flex-col lg:flex-row justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold text-[#0F58B6] uppercase tracking-wider">Douala · Exposition aux inondations</span>
          <h1 className="text-2xl font-bold tracking-tight mt-0.5">Quartiers</h1>
          <p className="text-xs text-[#5E6E81] max-w-3xl mt-1">
            Le score (0 à 100) est la probabilité, apprise sur 9 épisodes documentés entre 2015 et 2026, qu'un quartier soit touché lors d'un épisode de fortes pluies.
          </p>
        </div>
        <div className="flex items-end gap-3">
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Rechercher</label>
            <input className="w-56 text-xs py-1.5 px-3 border border-slate-300 rounded" placeholder="Nom du quartier" />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Arrondissement</label>
            <select className="w-36 text-xs py-1.5 px-3 border border-slate-300 rounded">
              <option>Tous</option><option>Douala I</option><option>Douala II</option><option>Douala III</option><option>Douala IV</option><option>Douala V</option>
            </select>
          </div>
        </div>
      </div>

      {/* Carte + Fiche */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-md border border-[#E2E7ED] p-4 shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-xs font-bold uppercase tracking-wider">Carte des scores</h2>
            <span className="text-[11px] text-slate-400">Cliquer sur un quartier pour afficher sa fiche</span>
          </div>
          <div className="relative w-full h-[400px] mt-3 bg-[#1e2f1e] rounded flex items-center justify-center text-slate-400 text-sm">
            [Carte Voronoï interactive]
            <div className="absolute bottom-1 right-2 text-[9px] text-slate-300">Imagerie © Esri, Maxar</div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-2 text-[11px] text-slate-500">
            <span className="font-mono text-[10px]">0</span>
            <div className="h-2.5 w-32 rounded-sm bg-gradient-to-r from-[#E6EEF7] via-[#7EA2CB] to-[#17457E] border border-slate-300"></div>
            <span className="font-mono text-[10px]">100</span>
            <span className="ml-1 text-slate-600">Classes de 20 points</span>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-md border border-[#E2E7ED] p-5 shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-xs font-bold uppercase tracking-wider">Fiche du quartier</h2>
            <div className="text-xs font-mono text-slate-500">Rang <span className="font-bold text-[#0F1E2E]">{selected.id}</span> / 92</div>
          </div>
          <div className="flex items-center gap-4 mt-4">
            <div className="relative w-20 h-20 flex-shrink-0 flex items-center justify-center">
              <svg className="w-20 h-20 -rotate-90" viewBox="0 0 36 36">
                <path className="text-slate-100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="3.5"/>
                <path className="text-[#0F58B6]" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray={`${selected.score}, 100`} strokeLinecap="round" strokeWidth="3.5"/>
              </svg>
              <span className="absolute text-2xl font-bold">{Math.round(selected.score)}</span>
            </div>
            <div>
              <span className="text-[11px] text-slate-500 block">{selected.arr}</span>
              <h3 className="text-xl font-bold tracking-tight">{selected.name}</h3>
              <span className="text-[10px] font-semibold text-[#3A4A5C] uppercase tracking-wider">Score d'exposition</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5 mt-4">
            <div className="p-2.5 bg-[#F8FAFC] border border-slate-200 rounded">
              <div className="text-sm font-bold">{selected.pop}</div>
              <div className="text-[10px] text-slate-500">habitants</div>
            </div>
            <div className="p-2.5 bg-[#F8FAFC] border border-slate-200 rounded">
              <div className="text-sm font-bold">{selected.hand}</div>
              <div className="text-[10px] text-slate-500">au-dessus du drainage</div>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 text-xs">
            <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">Cité lors des épisodes passés</span>
            <span className="font-mono font-semibold">{selected.episodes} / 9</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 mt-4 pt-3 border-t border-slate-100">
            <button className="py-2 bg-[#0F58B6] text-white rounded text-xs font-semibold">Prévision du quartier</button>
            <button className="py-2 bg-white border border-slate-300 rounded text-xs font-semibold">Projection 2050</button>
          </div>
        </div>
      </section>

      {/* Tableau */}
      <section className="bg-white rounded-md border border-[#E2E7ED] p-5 shadow-sm">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <h2 className="text-base font-bold tracking-tight">Classement des 92 quartiers</h2>
          <span className="text-xs text-slate-400">92 quartiers</span>
        </div>
        <div className="overflow-x-auto mt-2">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[10.5px] uppercase tracking-wider text-slate-500 font-semibold">
                <th className="py-2.5 px-3">Rang</th><th className="py-2.5 px-3">Quartier</th><th className="py-2.5 px-3">Arrondissement</th><th className="py-2.5 px-3 w-48">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {DISTRICTS.map((d, i) => (
                <tr key={d.id} onClick={() => setSelected(d)} className={`cursor-pointer ${selected.id === d.id ? 'bg-[#EBF3FB] border-l-4 border-[#0F58B6] font-semibold' : 'hover:bg-slate-50'}`}>
                  <td className="py-2.5 px-3 text-slate-500 font-mono">{d.id}</td>
                  <td className="py-2.5 px-3 font-medium text-[#0F1E2E]">{d.name}</td>
                  <td className="py-2.5 px-3 text-slate-600">{d.arr}</td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-2">
                      <div className="w-24 bg-slate-100 rounded h-2 overflow-hidden"><div className="bg-[#0F58B6] h-full" style={{ width: `${d.score}%` }}></div></div>
                      <span className="font-mono text-[11px] text-slate-700 font-semibold">{d.score.toFixed(1).replace('.', ',')}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}