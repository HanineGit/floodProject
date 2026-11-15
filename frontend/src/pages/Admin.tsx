import { Link, useLocation } from 'react-router-dom'

export default function Admin() {
  const location = useLocation()

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto">
      {/* Titre */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold tracking-wider uppercase text-[#0F58B6]">Espace équipe</span>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mt-0.5">Administration</h1>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-slate-600">[Prénom Nom] · rôle <strong className="text-slate-900 font-semibold">éditeur</strong></span>
          <button className="px-3.5 py-1.5 border border-slate-300 rounded-md text-[#0F58B6] font-semibold hover:bg-slate-50 bg-white transition-colors">Se déconnecter</button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-slate-200 p-4 flex items-center gap-4 shadow-sm">
          <div className="relative w-12 h-12 rounded-full border-2 border-slate-200 border-t-emerald-500 flex items-center justify-center"><span className="text-xs font-bold text-slate-700">0/45</span></div>
          <div><div className="text-xs font-bold tracking-wide text-slate-500 uppercase">Références vérifiées</div><div className="text-sm text-slate-700 mt-0.5">deuxième personne requise</div></div>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 p-4 flex items-center gap-4 shadow-sm">
          <div className="w-12 h-12 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center text-xl">🗂️</div>
          <div><div className="text-xs font-bold tracking-wide text-slate-500 uppercase">11 Épisodes</div><div className="text-sm text-slate-700 mt-0.5">9 Douala · 2 Extrême-Nord</div></div>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 p-4 flex items-center gap-4 shadow-sm">
          <div className="w-12 h-12 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl">⚙️</div>
          <div><div className="text-xs font-bold tracking-wide text-slate-500 uppercase">3 Modèles actifs</div><div className="text-sm text-slate-700 mt-0.5">un par zone et par usage</div></div>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 p-4 flex items-center gap-4 shadow-sm">
          <div className="relative w-12 h-12 rounded-full border-2 border-slate-200 border-l-[#0F58B6] border-t-[#0F58B6] border-r-[#0F58B6] flex items-center justify-center"><span className="text-xs font-bold text-slate-700">9/11</span></div>
          <div><div className="text-xs font-bold tracking-wide text-slate-500 uppercase">Étapes du pipeline</div><div className="text-sm text-slate-700 mt-0.5">NISAR et 2050 à faire</div></div>
        </div>
      </div>

      {/* Onglets */}
      <nav className="flex border-b border-slate-200 text-sm font-medium space-x-8 mb-6">
        <Link to="/admin/references" className={`pb-3 transition-colors ${location.pathname === '/admin/references' ? 'text-[#0F58B6] font-bold border-b-2 border-[#0F58B6] -mb-px' : 'text-slate-500 hover:text-slate-700'}`}>Références d'impact</Link>
        <Link to="/admin/episodes" className={`pb-3 transition-colors ${location.pathname === '/admin/episodes' ? 'text-[#0F58B6] font-bold border-b-2 border-[#0F58B6] -mb-px' : 'text-slate-500 hover:text-slate-700'}`}>Épisodes</Link>
        <Link to="/admin/pipeline" className={`pb-3 transition-colors ${location.pathname === '/admin/pipeline' ? 'text-[#0F58B6] font-bold border-b-2 border-[#0F58B6] -mb-px' : 'text-slate-500 hover:text-slate-700'}`}>Exécutions du pipeline</Link>
        <Link to="/admin/modeles" className={`pb-3 transition-colors ${location.pathname === '/admin/modeles' ? 'text-[#0F58B6] font-bold border-b-2 border-[#0F58B6] -mb-px' : 'text-slate-500 hover:text-slate-700'}`}>Modèles</Link>
        <Link to="/admin" className={`pb-3 transition-colors ${location.pathname === '/admin' ? 'text-[#0F58B6] font-bold border-b-2 border-[#0F58B6] -mb-px' : 'text-slate-500 hover:text-slate-700'}`}>Journal d'audit</Link>
      </nav>

      {/* Tableau Journal d'audit */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-sm flex-1 flex flex-col">
        <div className="p-4 border-b border-slate-200 flex flex-wrap gap-4 items-center">
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">Période</label>
            <select className="text-sm border border-slate-300 rounded px-3 py-1.5 bg-white text-slate-700 focus:outline-none">
              <option>7 derniers jours</option><option>30 derniers jours</option><option>Tout afficher</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">Action</label>
            <select className="text-sm border border-slate-300 rounded px-3 py-1.5 bg-white text-slate-700 focus:outline-none">
              <option>Toutes</option><option>Vérification d'une référence</option><option>Saisie d'une référence</option><option>Activation de modèle</option><option>Connexion refusée</option>
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-bold tracking-wider text-slate-500 uppercase">
                <th className="py-3 px-4">Horodatage (UTC)</th><th className="py-3 px-4">Personne</th><th className="py-3 px-4">Action</th><th className="py-3 px-4">Objet</th><th className="py-3 px-4">Adresse</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-600">
              {[
                { h: '[AAAA-MM-JJ hh:mm]', p: '[personne B]', a: "Vérification d'une référence", o: '[épisode] · [quartier]' },
                { h: '[AAAA-MM-JJ hh:mm]', p: '[personne A]', a: "Saisie d'une référence", o: '[épisode] · [quartier]' },
                { h: '[AAAA-MM-JJ hh:mm]', p: '[administrateur]', a: 'Activation de modèle', o: 'prev-20261114' },
                { h: '[AAAA-MM-JJ hh:mm]', p: '—', a: 'Connexion refusée', o: '[adresse e-mail masquée]' },
              ].map((row, i) => (
                <tr key={i} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 text-slate-500 whitespace-nowrap">{row.h}</td>
                  <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{row.p}</td>
                  <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{row.a}</td>
                  <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{row.o}</td>
                  <td className="py-3 px-4 text-slate-500 whitespace-nowrap">[IP masquée]</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 bg-white border-t border-slate-100 text-xs text-slate-500">Journal en lecture seule : aucune ligne ne peut être modifiée ni supprimée.</div>
      </div>
    </div>
  )
}