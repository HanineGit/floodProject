import { Outlet, Link, useLocation } from 'react-router-dom'

export default function Layout() {
  const location = useLocation()
  const isActive = (path: string) => location.pathname === path

  return (
    <div className="flex min-h-screen bg-[#F4F6F9] font-sans text-[#0F1E2E] text-sm">
      {/* SIDEBAR */}
      <aside className="w-[232px] bg-[#081F3A] flex-shrink-0 flex flex-col justify-between text-slate-300 z-20">
        <div>
          <div className="p-5 border-b border-[#122b49]">
            <Link to="/" className="flex items-start gap-2.5">
              <div className="w-7 h-7 rounded bg-[#0F58B6] flex items-center justify-center text-white mt-0.5">
                <svg className="w-4 h-4 stroke-white stroke-[2.2] fill-none" viewBox="0 0 24 24">
                  <path d="M2 12c3-4 6-4 9 0s6 4 9 0"></path>
                  <path d="M2 17c3-4 6-4 9 0s6 4 9 0" opacity="0.6"></path>
                </svg>
              </div>
              <div>
                <div className="font-bold text-lg leading-tight tracking-wide text-white">floodProject</div>
                <div className="text-xs font-medium text-slate-400">Douala · Extrême-Nord</div>
              </div>
            </Link>
          </div>

          <nav className="py-4 space-y-6 text-sm">
            <div>
              <div className="px-5 pb-2 text-xs tracking-wider uppercase font-semibold text-slate-400">Vue Générale</div>
              <Link to="/" className={`flex items-center gap-3 px-5 py-2 ${isActive('/') ? 'text-white bg-white/10 font-medium' : 'hover:text-white hover:bg-white/5'}`}>
                <span className="text-base">⌂</span> Accueil
              </Link>
            </div>
            <div>
              <div className="px-5 pb-2 text-xs tracking-wider uppercase font-semibold text-slate-400">Douala</div>
              <Link to="/quartiers" className={`flex items-center gap-3 px-5 py-2 ${isActive('/quartiers') ? 'text-white bg-white/10' : 'hover:text-white hover:bg-white/5'}`}>
                <span className="text-base">▦</span> Quartiers
              </Link>
              <Link to="/prevision" className={`flex items-center gap-3 px-5 py-2 ${isActive('/prevision') ? 'text-white bg-white/10' : 'hover:text-white hover:bg-white/5'}`}>
                <span className="text-base">📈</span> Prévision 72 h
              </Link>
              <Link to="/projection" className={`flex items-center gap-3 px-5 py-2 ${isActive('/projection') ? 'text-white bg-white/10' : 'hover:text-white hover:bg-white/5'}`}>
                <span className="text-base">☁</span> Projection 2050
              </Link>
            </div>
            <div>
              <div className="px-5 pb-2 text-xs tracking-wider uppercase font-semibold text-slate-400">Extrême-Nord</div>
              <Link to="/radar" className={`flex items-center gap-3 px-5 py-2 ${isActive('/radar') ? 'text-white bg-white/10' : 'hover:text-white hover:bg-white/5'}`}>
                <span className="text-base">◎</span> Observation radar
              </Link>
            </div>
            <div>
              <div className="px-5 pb-2 text-xs tracking-wider uppercase font-semibold text-slate-400">Référence</div>
              <Link to="/methode" className={`flex items-center gap-3 px-5 py-2 ${isActive('/methode') ? 'text-white bg-white/10' : 'hover:text-white hover:bg-white/5'}`}>
                <span className="text-base">📄</span> Méthode et données
              </Link>
            
            </div>
            <div>
              <div className="px-5 pb-2 text-xs tracking-wider uppercase font-semibold text-slate-400">Équipe</div>
              <Link to="/admin" className={`flex items-center gap-3 px-5 py-2 ${location.pathname.startsWith('/admin') ? 'text-white bg-white/10' : 'hover:text-white hover:bg-white/5'}`}>
                <span className="text-base">👤</span> Administration
              </Link>
            </div>
          </nav>
        </div>
        <div className="p-4 border-t border-[#122b49] text-xs">
          <p className="text-slate-300 font-medium">NASA Space Apps Challenge 2026</p>
          <p className="text-slate-500">Défi « Dancing with the SARs »</p>
        </div>
      </aside>

      {/* MAIN */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-[52px] bg-white border-b border-[#E2E7ED] flex items-center justify-between px-6 sticky top-0 z-10 text-sm">
          <div className="flex items-center gap-2 text-slate-500">
            <span>floodProject</span><span className="text-slate-300">/</span>
            <span className="text-[#0F1E2E] font-semibold">
              {location.pathname === '/' ? 'Accueil' : location.pathname.includes('quartiers') ? 'Quartiers' : location.pathname.includes('prevision') ? 'Prévision 72 h' : location.pathname.includes('admin') ? 'Administration' : 'Page'}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 text-xs font-mono bg-slate-50 px-2.5 py-1 rounded border border-[#E2E7ED]">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>PIPELINE 14/11/2026 · OK</span>
            </div>
            <select className="bg-white border border-[#E2E7ED] rounded text-sm py-1 pl-2 pr-6">
              <option>Douala</option><option>Extrême-Nord</option>
            </select>
            <div className="inline-flex rounded border border-[#E2E7ED] overflow-hidden text-xs">
              <button className="px-2.5 py-1 font-semibold text-white bg-[#0F58B6]">FR</button>
              <button className="px-2.5 py-1 text-[#5E6E81]">EN</button>
            </div>
          </div>
        </header>
        <main className="flex-1 p-6 w-full">
          <Outlet />
        </main>
      </div>
    </div>
  )
}