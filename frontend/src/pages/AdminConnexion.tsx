/*
 * Copyright (c) - All Rights Reserved.
 * 
 * See the LICENSE file for more information.
 */

export default function AdminConnexion() {
  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F8FAFC]">
      {/* Colonne gauche */}
      <aside className="w-full md:w-1/2 bg-[#081F3A] text-white flex flex-col justify-between p-8 sm:p-12 lg:p-16 min-h-[320px] md:min-h-screen">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded border border-white/30 flex items-center justify-center p-1">
            <svg className="w-full h-full text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M2 10c2.5-2.5 5.5-2.5 8 0s5.5 2.5 8 0 5.5-2.5 8 0" /><path d="M2 14c2.5-2.5 5.5-2.5 8 0s5.5 2.5 8 0 5.5-2.5 8 0" /></svg>
          </div>
          <span className="text-xl font-bold tracking-tight">floodProject</span>
        </div>
        <div className="my-auto py-12 md:py-0"><h1 className="text-3xl sm:text-4xl lg:text-[40px] font-bold tracking-normal">Espace équipe</h1></div>
        <div className="hidden md:block h-6"></div>
      </aside>

      {/* Colonne droite */}
      <main className="w-full md:w-1/2 flex flex-col justify-center items-center px-6 py-12 sm:px-12 lg:px-20 min-h-screen">
        <div className="w-full max-w-[420px] space-y-6">
          <div className="space-y-1.5">
            <h2 className="text-2xl lg:text-[28px] font-bold text-slate-900 tracking-tight">Connexion</h2>
            <p className="text-[13px] text-slate-500">Utilisez le compte fourni par l'administrateur.</p>
          </div>
          <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold tracking-wider text-slate-600 uppercase" htmlFor="email">Adresse e-mail</label>
              <input id="email" type="email" placeholder="prenom.nom@domaine" className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 shadow-sm focus:border-[#0E5EB6] focus:outline-none focus:ring-1 focus:ring-[#0E5EB6]" required />
            </div>
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold tracking-wider text-slate-600 uppercase" htmlFor="password">Mot de passe</label>
              <input id="password" type="password" placeholder="••••••••••••" className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 shadow-sm focus:border-[#0E5EB6] focus:outline-none focus:ring-1 focus:ring-[#0E5EB6]" required />
            </div>
            <div className="rounded-md border border-[#F9D8A6] bg-[#FEEFD6] p-3.5 text-xs text-[#9A5B13] flex items-start gap-2.5 leading-relaxed">
              <span className="text-[#C97B1A] mt-0.5">⚠</span>
              <p>Identifiants incorrects. Après 5 essais, la connexion est bloquée 15 minutes.</p>
            </div>
            <div className="pt-1">
              <button type="submit" className="w-full rounded-md bg-[#0E5EB6] hover:bg-[#0b4f9c] active:bg-[#093e7d] text-white font-medium text-sm py-2.5 px-4 shadow-sm transition text-center">Se connecter</button>
            </div>
            <div className="pt-2 text-left">
              <a href="#" className="text-xs text-[#0E5EB6] hover:underline font-normal">Retour au site public</a>
            </div>
          </form>
        </div>
      </main>
    </div>
  )
}