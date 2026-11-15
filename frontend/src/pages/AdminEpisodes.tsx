/*
 * Copyright (c) - All Rights Reserved.
 * 
 * See the LICENSE file for more information.
 */

import { Link, useLocation } from 'react-router-dom'

export default function AdminEpisodes() {
  const location = useLocation()
  return (
    <div className="space-y-6 max-w-[1400px] mx-auto">
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold tracking-wider text-[#1e64cf] uppercase">ESPACE ÉQUIPE</span>
          <h1 className="text-3xl font-extrabold text-[#081c37] tracking-tight mt-0.5">Administration</h1>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <div className="text-slate-600">[Prénom Nom] · rôle <span className="font-bold text-slate-800">éditeur</span></div>
          <button className="px-3.5 py-1.5 rounded border border-slate-300 bg-white text-slate-700 font-medium hover:bg-slate-50 transition shadow-sm">
            Se déconnecter
          </button>
        </div>
      </div>

      {/* KPIs */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm flex items-center gap-4">
          <div className="relative w-12 h-12 flex-shrink-0 flex items-center justify-center">
            <svg className="w-12 h-12 transform -rotate-90" viewBox="0 0 36 36">
              <path className="text-slate-200" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="3" />
              <path className="text-emerald-500" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray="0, 100" strokeLinecap="round" strokeWidth="3" />
            </svg>
            <span className="absolute text-[11px] font-bold text-slate-700">0/45</span>
          </div>
          <div className="leading-tight">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600">RÉFÉRENCES VÉRIFIÉES</div>
            <div className="text-xs text-slate-500 mt-0.5">deuxième personne requise</div>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-sky-50 flex items-center justify-center flex-shrink-0 text-sky-600 border border-sky-100 text-xl">🗂️</div>
          <div className="leading-tight">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-700">11 ÉPISODES</div>
            <div className="text-xs text-slate-500 mt-0.5">9 Douala · 2 Extrême-Nord</div>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-emerald-50 flex items-center justify-center flex-shrink-0 text-emerald-600 border border-emerald-100 text-xl">⚙️</div>
          <div className="leading-tight">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-700">3 MODÈLES ACTIFS</div>
            <div className="text-xs text-slate-500 mt-0.5">un par zone et par usage</div>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm flex items-center gap-4">
          <div className="relative w-12 h-12 flex-shrink-0 flex items-center justify-center">
            <svg className="w-12 h-12 transform -rotate-90" viewBox="0 0 36 36">
              <path className="text-slate-200" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="3.5" />
              <path className="text-[#1e64cf]" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray="81, 100" strokeLinecap="round" strokeWidth="3.5" />
            </svg>
            <span className="absolute text-[11px] font-bold text-slate-700">9/11</span>
          </div>
          <div className="leading-tight">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-700">ÉTAPES DU PIPELINE</div>
            <div className="text-xs text-slate-500 mt-0.5">NISAR et 2050 à faire</div>
          </div>
        </div>
      </section>

      {/* Navigation Tabs */}
      <nav className="flex border-b border-slate-200 text-sm font-medium space-x-8 mb-6">
        <Link to="/admin/references" className={`pb-3 transition-colors ${location.pathname === '/admin/references' ? 'text-[#0F58B6] font-bold border-b-2 border-[#0F58B6] -mb-px' : 'text-slate-500 hover:text-slate-700'}`}>
          Références d'impact
        </Link>
        <Link to="/admin/episodes" className={`pb-3 transition-colors ${location.pathname === '/admin/episodes' ? 'text-[#0F58B6] font-bold border-b-2 border-[#0F58B6] -mb-px' : 'text-slate-500 hover:text-slate-700'}`}>
          Épisodes
        </Link>
        <Link to="/admin/pipeline" className={`pb-3 transition-colors ${location.pathname === '/admin/pipeline' ? 'text-[#0F58B6] font-bold border-b-2 border-[#0F58B6] -mb-px' : 'text-slate-500 hover:text-slate-700'}`}>
          Exécutions du pipeline
        </Link>
        <Link to="/admin/modeles" className={`pb-3 transition-colors ${location.pathname === '/admin/modeles' ? 'text-[#0F58B6] font-bold border-b-2 border-[#0F58B6] -mb-px' : 'text-slate-500 hover:text-slate-700'}`}>
          Modèles
        </Link>
        <Link to="/admin" className={`pb-3 transition-colors ${location.pathname === '/admin' ? 'text-[#0F58B6] font-bold border-b-2 border-[#0F58B6] -mb-px' : 'text-slate-500 hover:text-slate-700'}`}>
          Journal d'audit
        </Link>
      </nav>

      {/* Tableau des épisodes */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-6 py-4 flex items-center justify-between border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-900 tracking-tight">Épisodes de référence</h3>
          <button className="border border-blue-600 text-blue-600 hover:bg-blue-50 text-sm px-3.5 py-1.5 rounded-md font-semibold transition-colors">
            Nouvel épisode
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 bg-white">
                <th className="py-3 px-6">Zone</th>
                <th className="py-3 px-6">Épisode</th>
                <th className="py-3 px-6">Date</th>
                <th className="py-3 px-6">Références</th>
                <th className="py-3 px-6">Observation radar</th>
                <th className="py-3 px-6">Apprentissage</th>
                <th className="py-3 px-6 text-center">Publié</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
              {[
                { z: 'DLA', e: 'Douala', d: '20/06/2015', r: '5', o: 'Non visible (crue éclair)', a: 'Utilisé' },
                { z: 'DLA', e: 'Douala', d: '28/08/2015', r: '1', o: 'Non visible (crue éclair)', a: 'Utilisé' },
                { z: 'DLA', e: 'Douala', d: '01/11/2015', r: '5', o: 'Non visible (crue éclair)', a: 'Utilisé' },
                { z: 'DLA', e: 'Douala', d: '21/08/2020', r: '12', o: 'Non visible (crue éclair)', a: 'Utilisé' },
                { z: 'DLA', e: 'Douala', d: '16/09/2021', r: '3', o: 'Non visible (crue éclair)', a: 'Utilisé' },
                { z: 'DLA', e: 'Douala', d: '23/04/2022', r: '3', o: 'Non visible (crue éclair)', a: 'Utilisé' },
                { z: 'DLA', e: 'Douala, Banya', d: '19/05/2026', r: '2', o: 'Non visible (crue éclair)', a: 'Utilisé' },
                { z: 'DLA', e: 'Douala, épisode 1', d: '11/09/2026', r: '6', o: 'Non visible (crue éclair)', a: 'Utilisé' },
                { z: 'DLA', e: 'Douala, épisode 2', d: '13/09/2026', r: '8', o: 'Non visible (crue éclair)', a: 'Utilisé' },
                { z: 'EXN', e: 'Crue du Logone, octobre 2024', d: '22/10/2024', r: 'EMS', o: 'Validée EMS', a: '—' },
                { z: 'EXN', e: 'Crue du Logone, novembre 2024', d: '21/11/2024', r: 'EMS', o: 'Validée EMS', a: '—' },
              ].map((row, i) => (
                <tr key={i} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-6 font-semibold text-slate-600">{row.z}</td>
                  <td className="py-3.5 px-6 font-bold text-slate-900">{row.e}</td>
                  <td className="py-3.5 px-6 text-slate-500">{row.d}</td>
                  <td className="py-3.5 px-6 text-slate-600">{row.r}</td>
                  <td className="py-3.5 px-6">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium ${row.o === 'Validée EMS' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-700 border border-slate-200'}`}>
                      {row.o}
                    </span>
                  </td>
                  <td className="py-3.5 px-6">
                    {row.a === 'Utilisé' ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-50 text-blue-600">Utilisé</span>
                    ) : (
                      <span className="text-slate-400 font-semibold">—</span>
                    )}
                  </td>
                  <td className="py-3.5 px-6 text-center">
                    <label className="inline-flex items-center gap-1.5 cursor-default select-none">
                      <input type="checkbox" defaultChecked disabled className="rounded border-blue-600 text-blue-600 focus:ring-0 w-3.5 h-3.5" />
                      <span className="text-xs font-semibold text-slate-800">Oui</span>
                    </label>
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