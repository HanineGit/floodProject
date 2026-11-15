import { Link, useLocation } from 'react-router-dom'

export default function AdminModeles() {
  const location = useLocation()

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div><span className="text-[11px] font-bold tracking-wider uppercase text-[#0F58B6]">Espace équipe</span><h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mt-0.5">Administration</h1></div>
        <div className="flex items-center gap-3 text-sm"><span className="text-slate-600">[Prénom Nom] · rôle <strong className="text-slate-900 font-semibold">éditeur</strong></span><button className="px-3.5 py-1.5 border border-slate-300 rounded-md text-[#0F58B6] font-semibold hover:bg-slate-50 bg-white">Se déconnecter</button></div>
      </div>

      <nav className="flex border-b border-slate-200 text-sm font-medium space-x-8 mb-6">
        <Link to="/admin/references" className={`pb-3 transition-colors ${location.pathname === '/admin/references' ? 'text-[#0F58B6] font-bold border-b-2 border-[#0F58B6] -mb-px' : 'text-slate-500 hover:text-slate-700'}`}>Références d'impact</Link>
        <Link to="/admin/episodes" className={`pb-3 transition-colors ${location.pathname === '/admin/episodes' ? 'text-[#0F58B6] font-bold border-b-2 border-[#0F58B6] -mb-px' : 'text-slate-500 hover:text-slate-700'}`}>Épisodes</Link>
        <Link to="/admin/pipeline" className={`pb-3 transition-colors ${location.pathname === '/admin/pipeline' ? 'text-[#0F58B6] font-bold border-b-2 border-[#0F58B6] -mb-px' : 'text-slate-500 hover:text-slate-700'}`}>Exécutions du pipeline</Link>
        <Link to="/admin/modeles" className={`pb-3 transition-colors ${location.pathname === '/admin/modeles' ? 'text-[#0F58B6] font-bold border-b-2 border-[#0F58B6] -mb-px' : 'text-slate-500 hover:text-slate-700'}`}>Modèles</Link>
        <Link to="/admin" className={`pb-3 transition-colors ${location.pathname === '/admin' ? 'text-[#0F58B6] font-bold border-b-2 border-[#0F58B6] -mb-px' : 'text-slate-500 hover:text-slate-700'}`}>Journal d'audit</Link>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {[
          { n: 'Exposition des quartiers · DLA', v: 'r1-20261114', m1: 'AUC épisode caché', m1v: '0,81', m2: 'Exemples', m2v: '828', f: 'SHA-256 c2b132cd...c167c903e' },
          { n: 'Prévision 72 h · DLA', v: 'prev-20261114', m1: 'Rang moyen jour caché', m1v: '79 %', m2: 'Seuils', m2v: '0,50 / 0,75', f: 'Émission 2026-11-14 09:00:00' },
          { n: 'Détection radar · EXN', v: 'FUSION', m1: 'F1 octobre 2024', m1v: '0,64', m2: 'F1 novembre 2024', m2v: '0,31', f: 'Référence Copernicus EMS EMSR772 / EMSR779' }
        ].map((m, i) => (
          <article key={i} className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4"><h3 className="font-bold text-slate-900 text-sm">{m.n}</h3><span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-50 text-emerald-700">Actif</span></div>
              <dl className="space-y-3 text-sm text-slate-600">
                <div className="flex justify-between border-b border-slate-50 pb-1"><dt className="text-slate-500">Version</dt><dd className="font-mono text-slate-800 font-medium">{m.v}</dd></div>
                <div className="flex justify-between border-b border-slate-50 pb-1"><dt className="text-slate-500">{m.m1}</dt><dd className="font-semibold text-slate-800">{m.m1v}</dd></div>
                <div className="flex justify-between border-b border-slate-50 pb-1"><dt className="text-slate-500">{m.m2}</dt><dd className="font-medium text-slate-800">{m.m2v}</dd></div>
              </dl>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100"><p className="font-mono text-[11px] text-slate-400 break-all leading-tight">{m.f}</p></div>
          </article>
        ))}
      </div>

      <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h2 className="text-sm font-bold text-slate-900">Historique des versions</h2>
          <span className="text-xs text-slate-400">un seul modèle actif par zone et par usage</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                <th className="py-2.5">Usage</th><th className="py-2.5">Version</th><th className="py-2.5">Algorithme</th><th className="py-2.5">Métrique</th><th className="py-2.5">Statut</th><th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-normal">
              {[
                { u: 'Exposition des quartiers · DLA', v: 'r1-20261114', a: 'Régression logistique', m: 'AUC 0,81', s: 'Actif' },
                { u: 'Exposition des quartiers · DLA', v: 'indice-pondere', a: 'Indice à poids fixés', m: 'AUC 0,50', s: 'Retiré' },
                { u: 'Prévision 72 h · DLA', v: 'prev-20261114', a: 'Régression logistique', m: '6 / 9 épisodes', s: 'Actif' },
                { u: 'Détection radar · EXN', v: 'FUSION', a: 'Log-rapport + DSWx', m: 'F1 0,64', s: 'Actif' },
              ].map((row, i) => (
                <tr key={i} className="hover:bg-slate-50/70 transition">
                  <td className="py-3 font-semibold text-slate-900">{row.u}</td><td className="py-3 font-mono text-slate-700">{row.v}</td><td className="py-3 text-slate-600">{row.a}</td><td className="py-3 font-mono text-slate-800">{row.m}</td>
                  <td className="py-3"><span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${row.s === 'Actif' ? 'bg-emerald-50 text-emerald-700' : 'border border-slate-200 bg-white text-slate-600'}`}>{row.s}</span></td>
                  <td className="py-3 text-right">{row.s === 'Retiré' && <a href="#" className="text-[#0F58B6] font-medium hover:underline">Comparer</a>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}