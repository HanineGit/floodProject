import { Link, useLocation } from 'react-router-dom'

export default function AdminPipeline() {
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

      <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 flex items-center justify-between border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">Exécutions du pipeline</h2>
          <button className="bg-[#0F58B6] hover:bg-[#0B4790] text-white font-medium px-4 py-2 rounded shadow-sm text-sm transition-colors">Lancer la prévision</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-white text-slate-500 uppercase text-xs tracking-wider font-semibold">
                <th className="py-3 px-6">Étape</th><th className="py-3 px-6">Commande</th><th className="py-3 px-6">Zone</th><th className="py-3 px-6">Sorties</th><th className="py-3 px-6">Statut</th><th className="py-3 px-6 text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-normal text-slate-600">
              {[
                { e: 'Collecte', c: 'ingest', z: 'DLA + EXN', s: 'data/raw/D01 … D16', st: 'Terminée' },
                { e: 'Téléchargement Earthdata', c: 'download D02 D03', z: 'DLA + EXN', s: 'granules OPERA', st: 'Terminée' },
                { e: 'Pluie IMERG', c: 'imerg', z: 'DLA', s: '4 330 jours', st: 'Terminée' },
                { e: 'Grille 30 m', c: 'preprocess', z: 'DLA + EXN', s: 'data/interim', st: 'Terminée' },
                { e: 'Détection', c: 'detect --zone yagoua', z: 'EXN', s: 'cartes et emprises', st: 'Terminée' },
                { e: 'Validation', c: 'validate --zone yagoua', z: 'EXN', s: 'F1 0,64 et 0,31', st: 'Terminée' },
                { e: 'Quartiers et modèle', c: 'aggregate', z: 'DLA', s: '92 quartiers', st: 'Terminée' },
                { e: 'Prévision', c: 'forecast', z: 'DLA', s: 'previsions_20261114T09.csv', st: 'Terminée' },
                { e: 'Publication', c: 'export', z: 'DLA + EXN', s: 'contrat de données', st: 'Terminée' },
                { e: 'NISAR 2026', c: 'nisar --zone yagoua', z: 'EXN', s: '—', st: 'À faire' },
                { e: 'Projection 2050', c: 'projections', z: 'DLA', s: '—', st: 'À faire' },
              ].map((row, i) => (
                <tr key={i} className="hover:bg-slate-50/75 transition-colors">
                  <td className="py-3 px-6 font-bold text-slate-900 whitespace-nowrap">{row.e}</td>
                  <td className="py-3 px-6 font-mono text-slate-700">{row.c}</td>
                  <td className="py-3 px-6 whitespace-nowrap">{row.z}</td>
                  <td className="py-3 px-6 font-mono text-slate-600">{row.s}</td>
                  <td className="py-3 px-6">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${row.st === 'Terminée' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600 border border-slate-200'}`}>{row.st}</span>
                  </td>
                  <td className="py-3 px-6 text-right whitespace-nowrap">{row.st === 'Terminée' && <a href="#" className="text-slate-600 hover:text-[#0F58B6] font-medium hover:underline">Journal</a>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-6 py-3.5 bg-slate-50/60 border-t border-slate-100 text-xs text-slate-500">Les exécutions sont lancées par le service pipeline (profil Docker « pipeline ») ; chaque sortie est enregistrée dans le catalogue avec son empreinte.</div>
      </div>
    </div>
  )
}