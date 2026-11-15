/*
 * Copyright (c) - All Rights Reserved.
 * 
 * See the LICENSE file for more information.
 */

import { Link, useLocation } from 'react-router-dom'

export default function AdminReferences() {
  const location = useLocation()

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold tracking-wider text-[#1e64cf] uppercase">ESPACE ÉQUIPE</span>
          <h1 className="text-3xl font-extrabold text-[#081c37] tracking-tight mt-0.5">Administration</h1>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <div className="text-slate-600">[Prénom Nom] · rôle <span className="font-bold text-slate-800">éditeur</span></div>
          <button className="px-3.5 py-1.5 rounded border border-slate-300 bg-white text-slate-700 font-medium hover:bg-slate-50 transition shadow-sm">Se déconnecter</button>
        </div>
      </div>

      {/* KPI Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm flex items-center gap-4">
          <div className="relative w-12 h-12 flex-shrink-0 flex items-center justify-center">
            <svg className="w-12 h-12 transform -rotate-90" viewBox="0 0 36 36">
              <path className="text-slate-200" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="3" />
              <path className="text-[#1e64cf]" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray="0, 100" strokeLinecap="round" strokeWidth="3" />
            </svg>
            <span className="absolute text-[11px] font-bold text-slate-700">0/45</span>
          </div>
          <div className="leading-tight"><div className="text-[11px] font-bold uppercase tracking-wider text-slate-600">RÉFÉRENCES VÉRIFIÉES</div><div className="text-xs text-slate-500 mt-0.5">deuxième personne requise</div></div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-sky-50 flex items-center justify-center flex-shrink-0 text-sky-600 border border-sky-100"><span className="text-xl">🗂️</span></div>
          <div className="leading-tight"><div className="text-[11px] font-bold uppercase tracking-wider text-slate-700">11 ÉPISODES</div><div className="text-xs text-slate-500 mt-0.5">9 Douala · 2 Extrême-Nord</div></div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-emerald-50 flex items-center justify-center flex-shrink-0 text-emerald-600 border border-emerald-100"><span className="text-xl">⚙️</span></div>
          <div className="leading-tight"><div className="text-[11px] font-bold uppercase tracking-wider text-slate-700">3 MODÈLES ACTIFS</div><div className="text-xs text-slate-500 mt-0.5">un par zone et par usage</div></div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm flex items-center gap-4">
          <div className="relative w-12 h-12 flex-shrink-0 flex items-center justify-center">
            <svg className="w-12 h-12 transform -rotate-90" viewBox="0 0 36 36">
              <path className="text-slate-200" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="3.5" />
              <path className="text-[#1e64cf]" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray="81, 100" strokeLinecap="round" strokeWidth="3.5" />
            </svg>
            <span className="absolute text-[11px] font-bold text-slate-700">9/11</span>
          </div>
          <div className="leading-tight"><div className="text-[11px] font-bold uppercase tracking-wider text-slate-700">ÉTAPES DU PIPELINE</div><div className="text-xs text-slate-500 mt-0.5">NISAR et 2050 à faire</div></div>
        </div>
      </section>

      {/* Tabs */}
      <nav className="flex border-b border-slate-200 text-sm font-medium space-x-8 mb-6">
        <Link to="/admin/references" className={`pb-3 transition-colors ${location.pathname === '/admin/references' ? 'text-[#0F58B6] font-bold border-b-2 border-[#0F58B6] -mb-px' : 'text-slate-500 hover:text-slate-700'}`}>Références d'impact</Link>
        <Link to="/admin/episodes" className={`pb-3 transition-colors ${location.pathname === '/admin/episodes' ? 'text-[#0F58B6] font-bold border-b-2 border-[#0F58B6] -mb-px' : 'text-slate-500 hover:text-slate-700'}`}>Épisodes</Link>
        <Link to="/admin/pipeline" className={`pb-3 transition-colors ${location.pathname === '/admin/pipeline' ? 'text-[#0F58B6] font-bold border-b-2 border-[#0F58B6] -mb-px' : 'text-slate-500 hover:text-slate-700'}`}>Exécutions du pipeline</Link>
        <Link to="/admin/modeles" className={`pb-3 transition-colors ${location.pathname === '/admin/modeles' ? 'text-[#0F58B6] font-bold border-b-2 border-[#0F58B6] -mb-px' : 'text-slate-500 hover:text-slate-700'}`}>Modèles</Link>
        <Link to="/admin" className={`pb-3 transition-colors ${location.pathname === '/admin' ? 'text-[#0F58B6] font-bold border-b-2 border-[#0F58B6] -mb-px' : 'text-slate-500 hover:text-slate-700'}`}>Journal d'audit</Link>
      </nav>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-4">
          {/* Filters */}
          <div className="bg-white p-3 rounded-lg border border-slate-200 flex flex-wrap items-center gap-4 text-sm">
            <div className="flex items-center gap-2"><span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">ÉPISODE</span><select className="text-sm py-1 px-3 border border-slate-300 rounded text-slate-700"><option>Tous</option></select></div>
            <div className="flex items-center gap-2"><span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">STATUT</span><select className="text-sm py-1 px-3 border border-slate-300 rounded text-slate-700"><option>Tous</option></select></div>
            <div className="flex-1 flex items-center gap-2 min-w-[200px]"><span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">RECHERCHE</span><input className="w-full text-sm py-1 px-3 border border-slate-300 rounded placeholder:text-slate-400" placeholder="Quartier, source" type="text" /></div>
            <div className="text-[11px] text-slate-400 whitespace-nowrap">45 références · 10 dates</div>
          </div>
          {/* Table */}
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                  <tr><th className="py-3 px-4">Épisode</th><th className="py-3 px-4">Quartier</th><th className="py-3 px-4">Impact</th><th className="py-3 px-4">Source</th><th className="py-3 px-4">Saisi par</th><th className="py-3 px-4">Statut</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {[
                    { d: '13/09/2026', q: 'Makèpè', i: 'Inondation', s: 'OCHA via PagesJaunes Magazine' },
                    { d: '13/09/2026', q: 'Bépanda', i: 'Inondation', s: 'OCHA via PagesJaunes Magazine' },
                    { d: '13/09/2026', q: 'Bonamoussadi', i: 'Inondation', s: 'OCHA via PagesJaunes Magazine' },
                    { d: '13/09/2026', q: 'Sable', i: 'Inondation', s: 'OCHA via PagesJaunes Magazine' },
                    { d: '13/09/2026', q: 'Ndogpassi', i: 'Inondation', s: 'OCHA via PagesJaunes Magazine' },
                    { d: '13/09/2026', q: 'Mabanda', i: 'Inondation', s: 'OCHA via PagesJaunes Magazine' },
                    { d: '13/09/2026', q: 'Bessenguè', i: 'Inondation', s: 'OCHA via PagesJaunes Magazine' },
                    { d: '13/09/2026', q: 'Douala (ensemble)', i: 'Ménages touchés', s: 'OCHA via PagesJaunes Magazine' },
                    { d: '11/09/2026', q: 'Bonabo', i: 'Décès · 1 décès', s: 'Africanews' },
                    { d: '11/09/2026', q: 'Bonamoussadi', i: 'Inondation', s: 'Camer.be' },
                    { d: '11/09/2026', q: 'Sable', i: 'Inondation', s: 'Camer.be' },
                    { d: '11/09/2026', q: 'Logbessou', i: 'Inondation', s: '237online' },
                    { d: '11/09/2026', q: 'Logpom', i: 'Inondation', s: '237online' },
                    { d: '11/09/2026', q: 'PK12 à PK14', i: 'Inondation', s: '237online' },
                  ].map((r, i) => (
                    <tr key={i} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-600">{r.d}</td>
                      <td className="py-3 px-4 font-semibold text-slate-900">{r.q}</td>
                      <td className="py-3 px-4 text-slate-600">{r.i}</td>
                      <td className="py-3 px-4 text-[#1e64cf] hover:underline cursor-pointer">{r.s}</td>
                      <td className="py-3 px-4 text-slate-600">pipeline</td>
                      <td className="py-3 px-4"><span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800">À vérifier</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 py-3 bg-white border-t border-slate-200 flex items-center justify-between text-sm text-slate-500">
              <div>1–14 sur 45</div>
              <button className="text-[#1e64cf] hover:underline font-medium">Exporter (CSV)</button>
            </div>
          </div>
        </div>
        
        {/* Right Sidebar Form */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-[#f0f6fd] border border-[#d6e6f9] rounded-lg p-3.5 flex gap-3 text-sm leading-relaxed text-slate-700">
            <span className="text-[#1e64cf] mt-0.5">ℹ</span>
            <div>Une référence n'entre dans l'apprentissage qu'après vérification par une <strong className="font-semibold text-slate-900">deuxième personne</strong>, différente de celle qui l'a saisie.</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">Ajouter une référence</h2>
            <form className="space-y-3.5 text-sm" onSubmit={(e) => e.preventDefault()}>
              <div><label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">DATE DE L'ÉPISODE</label><input className="w-full text-sm py-2 px-3 border border-slate-300 rounded" placeholder="jj / mm / aaaa" type="text" /></div>
              <div><label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">QUARTIER</label><input className="w-full text-sm py-2 px-3 border border-slate-300 rounded" placeholder="Nom tel qu'écrit dans la source" type="text" /></div>
              <div><label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">TYPE D'IMPACT</label><select className="w-full text-sm py-2 px-3 border border-slate-300 rounded text-slate-800"><option>Inondation</option><option>Ménages touchés</option><option>Décès</option><option>Destruction matérielle</option></select></div>
              <div className="grid grid-cols-2 gap-3"><div><label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">MÉNAGES</label><input className="w-full text-sm py-2 px-3 border border-slate-300 rounded" type="number" /></div><div><label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">DÉCÈS</label><input className="w-full text-sm py-2 px-3 border border-slate-300 rounded" type="number" /></div></div>
              <div><label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">SOURCE</label><input className="w-full text-sm py-2 px-3 border border-slate-300 rounded" placeholder="Média, rapport, étude" type="text" /></div>
              <div><label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">ADRESSE DE LA SOURCE</label><input className="w-full text-sm py-2 px-3 border border-slate-300 rounded" placeholder="https://" type="url" /></div>
              <div className="pt-2 flex items-center gap-2.5">
                <button className="px-4 py-2 rounded bg-[#1e64cf] text-white font-semibold text-sm hover:bg-[#1652ab] transition shadow-sm" type="button">Enregistrer</button>
                <button className="px-4 py-2 rounded border border-slate-300 bg-white text-slate-700 font-medium text-sm hover:bg-slate-50 transition shadow-sm" type="button">Annuler</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}