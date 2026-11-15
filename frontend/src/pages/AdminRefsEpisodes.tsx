import { Link, useLocation } from 'react-router-dom'

export default function AdminRefsEpisodes() {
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

      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-slate-500">
        <p className="mb-2 font-semibold text-slate-800">
          {location.pathname === '/admin/references' ? 'Références d\'impact' : 'Épisodes'}
        </p>
        <p className="text-sm">Le contenu complet de cette page est en cours d'intégration. Le tableau et le formulaire de la maquette seront ajoutés ici.</p>
      </div>
    </div>
  )
}