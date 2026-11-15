export default function ObservationRadar() {
  return (
    <div className="space-y-6 p-6 max-w-[1520px] mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold tracking-wider text-[#0F58B6] uppercase">EXTRÊME-NORD · YAGOUA · PLAINE DU LOGONE</span>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5">Crue du Logone, novembre 2024</h1>
          <p className="text-xs text-slate-600 mt-1 max-w-3xl">Comparaison d'une image radar sans crue, prise à la même saison, et d'une image pendant la crue. Sur le radar, l'eau calme apparaît en noir.</p>
        </div>
        <div className="flex items-center rounded-md border border-slate-300 bg-white p-0.5 text-xs font-medium shadow-sm flex-shrink-0">
          <button className="px-4 py-1.5 rounded text-slate-600 hover:text-slate-900 transition-all">Octobre 2024</button>
          <button className="px-4 py-1.5 rounded bg-[#0055b8] text-white transition-all">Novembre 2024</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Comparateur */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between text-xs pb-1 border-b border-slate-100">
            <h2 className="font-bold text-slate-800 text-sm">Comparateur avant / après</h2>
            <span className="text-[11px] text-slate-400 font-mono">Sentinel-1 · OPERA RTC-S1 · polarisation VV · pixel 30 m</span>
          </div>
          
          <div className="relative w-full h-[470px] bg-slate-900 rounded border border-slate-300 overflow-hidden select-none">
            <img alt="Comparaison radar" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDZLvKf1zzWMKb5XECC6YxovUS8r2jDt1ymYGpOzUPoO7R5hiFSwQm2r-1R_Z5CkBdAqxidiJo2JBWPCSdoaCHaKtlI1bGWxlfWWJ772SdVBBR8pSFdS52ojbyBQhyUiposL8oU5QlwcU7zIjpfHQAyAWM0FketgmLlJRuFVNdSOTYTW_R3llpzdIqFAK7Mi1FJ9rt1zEE22rIKXsXhtK11OwA7xaGp9h101or10McEkggzsYPxejmT" />
            
            <div className="absolute top-3 left-14 bg-white/95 text-slate-800 text-[11px] font-medium px-2.5 py-1 rounded shadow pointer-events-none">Sans crue · 24/11/2025</div>
            <div className="absolute top-3 right-3 bg-black/90 text-white text-[11px] font-medium px-2.5 py-1 rounded shadow pointer-events-none">Pendant la crue · 23/11/2024</div>
            
            <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-0.5 bg-white shadow-lg z-10 flex items-center justify-center">
              <div className="w-7 h-7 bg-white rounded-full shadow-md border border-slate-300 flex items-center justify-center text-slate-600">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M8 9l4-4 4 4m0 6l-4 4-4-4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" /></svg>
              </div>
            </div>
          </div>

          <div className="pt-2">
            <div className="flex items-center justify-between text-xs mb-1.5"><span className="text-[11px] font-bold text-slate-500 uppercase">Position du séparateur</span></div>
            <div className="text-xs font-semibold text-slate-600 mb-1">50 %</div>
            <input type="range" min="0" max="100" defaultValue={50} className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer" />
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-2 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" defaultChecked className="rounded border-slate-300 text-blue-600 focus:ring-0 w-4 h-4" />
              <span className="w-3.5 h-3.5 bg-sky-300/70 border border-sky-500 rounded-sm inline-block"></span>
              <span className="text-slate-700 font-medium">Eau détectée par le radar</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" className="rounded border-slate-300 text-amber-600 focus:ring-0 w-4 h-4" />
              <span className="w-3.5 h-3.5 border-2 border-dashed border-amber-500 rounded-sm inline-block"></span>
              <span className="text-slate-700 font-medium">Contour officiel Copernicus EMS</span>
            </label>
          </div>
        </div>

        {/* Validation */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-5">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h2 className="font-bold text-slate-900 text-sm">Face à la carte officielle</h2>
              <span className="text-[11px] font-semibold text-slate-400">EMSR779</span>
            </div>
            
            <div className="flex flex-col items-center pt-1 pb-2">
              <div className="relative w-64 h-36 flex items-center justify-center">
                <div className="absolute left-4 w-32 h-32 rounded-full border-2 border-dashed border-amber-500/80 bg-amber-50/40 flex items-center justify-start pl-6"><span className="text-sm font-semibold text-slate-700">17,6</span></div>
                <div className="absolute right-4 w-32 h-32 rounded-full border-2 border-blue-600 bg-blue-100/30 flex items-center justify-end pr-6"><span className="text-sm font-semibold text-slate-700">9,7</span></div>
                <div className="absolute z-10 flex flex-col items-center justify-center pointer-events-none"><span className="text-base font-bold text-slate-900">6,2</span></div>
                <span className="absolute -top-1 left-12 text-[10px] font-bold text-amber-700 uppercase tracking-wider">Officiel</span>
                <span className="absolute -top-1 right-12 text-[10px] font-bold text-blue-700 uppercase tracking-wider">Détecté</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center text-xs">
              <div className="flex flex-col items-center">
                <div className="relative w-14 h-14 flex items-center justify-center">
                  <svg className="w-14 h-14 -rotate-90" viewBox="0 0 36 36"><circle className="stroke-slate-100" cx="18" cy="18" fill="none" r="15" strokeWidth="3" /><circle className="stroke-blue-600" cx="18" cy="18" fill="none" r="15" strokeDasharray="94.2" strokeDashoffset="57.4" strokeLinecap="round" strokeWidth="3" /></svg>
                  <span className="absolute text-xs font-bold text-slate-800">39%</span>
                </div>
                <div className="mt-2 text-[10px] font-bold uppercase tracking-wider text-slate-700 leading-tight">Précision</div>
              </div>
              <div className="flex flex-col items-center">
                <div className="relative w-14 h-14 flex items-center justify-center">
                  <svg className="w-14 h-14 -rotate-90" viewBox="0 0 36 36"><circle className="stroke-slate-100" cx="18" cy="18" fill="none" r="15" strokeWidth="3" /><circle className="stroke-blue-600" cx="18" cy="18" fill="none" r="15" strokeDasharray="94.2" strokeDashoffset="69.7" strokeLinecap="round" strokeWidth="3" /></svg>
                  <span className="absolute text-xs font-bold text-slate-800">26%</span>
                </div>
                <div className="mt-2 text-[10px] font-bold uppercase tracking-wider text-slate-700 leading-tight">Rappel</div>
              </div>
              <div className="flex flex-col items-center">
                <div className="relative w-14 h-14 flex items-center justify-center">
                  <svg className="w-14 h-14 -rotate-90" viewBox="0 0 36 36"><circle className="stroke-slate-100" cx="18" cy="18" fill="none" r="15" strokeWidth="3" /><circle className="stroke-blue-600" cx="18" cy="18" fill="none" r="15" strokeDasharray="94.2" strokeDashoffset="65" strokeLinecap="round" strokeWidth="3" /></svg>
                  <span className="absolute text-xs font-bold text-slate-800">0,31</span>
                </div>
                <div className="mt-2 text-[10px] font-bold uppercase tracking-wider text-slate-700 leading-tight">F1</div>
              </div>
            </div>
            <div className="text-center text-[11px] text-slate-600 italic bg-slate-50 p-2.5 rounded border border-slate-200/70">En décrue, les surfaces sont petites et morcelées : limite connue de la méthode.</div>
          </div>
        </div>
      </div>

      {/* Deux crues, deux résultats & NISAR */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 pb-2">
            <h2 className="font-bold text-slate-900 text-sm">Deux crues, deux résultats</h2>
            <span className="text-[11px] text-slate-400 font-mono">Copernicus EMS EMSR772 et EMSR779</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-slate-200 rounded-lg p-4 bg-white hover:border-slate-300 transition">
              <div className="flex justify-between items-center mb-3"><span className="font-bold text-slate-800 text-sm">Octobre 2024</span><span className="text-[10px] text-slate-400 font-medium">EMSR772</span></div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="relative w-11 h-11 flex items-center justify-center"><svg className="w-11 h-11 -rotate-90" viewBox="0 0 36 36"><circle className="stroke-slate-100" cx="18" cy="18" fill="none" r="15" strokeWidth="3" /><circle className="stroke-blue-700" cx="18" cy="18" fill="none" r="15" strokeDasharray="94.2" strokeDashoffset="23.5" strokeWidth="3" /></svg><span className="absolute text-[11px] font-bold text-slate-800">75%</span></div>
                  <div className="relative w-11 h-11 flex items-center justify-center"><svg className="w-11 h-11 -rotate-90" viewBox="0 0 36 36"><circle className="stroke-slate-100" cx="18" cy="18" fill="none" r="15" strokeWidth="3" /><circle className="stroke-slate-400" cx="18" cy="18" fill="none" r="15" strokeDasharray="94.2" strokeDashoffset="41.4" strokeWidth="3" /></svg><span className="absolute text-[11px] font-bold text-slate-800">56%</span></div>
                </div>
                <div className="text-right"><div className="text-xl font-bold text-slate-900 tracking-tight">66,1</div><div className="text-[10px] text-slate-500">km² détectés / 89,0</div></div>
              </div>
            </div>
            <div className="border-2 border-blue-600 rounded-lg p-4 bg-white relative shadow-sm">
              <div className="flex justify-between items-center mb-3"><span className="font-bold text-blue-900 text-sm">Novembre 2024</span><span className="text-[10px] text-slate-400 font-medium">EMSR779</span></div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="relative w-11 h-11 flex items-center justify-center"><svg className="w-11 h-11 -rotate-90" viewBox="0 0 36 36"><circle className="stroke-slate-100" cx="18" cy="18" fill="none" r="15" strokeWidth="3" /><circle className="stroke-blue-700" cx="18" cy="18" fill="none" r="15" strokeDasharray="94.2" strokeDashoffset="57.4" strokeWidth="3" /></svg><span className="absolute text-[11px] font-bold text-slate-800">39%</span></div>
                  <div className="relative w-11 h-11 flex items-center justify-center"><svg className="w-11 h-11 -rotate-90" viewBox="0 0 36 36"><circle className="stroke-slate-100" cx="18" cy="18" fill="none" r="15" strokeWidth="3" /><circle className="stroke-slate-400" cx="18" cy="18" fill="none" r="15" strokeDasharray="94.2" strokeDashoffset="69.7" strokeWidth="3" /></svg><span className="absolute text-[11px] font-bold text-slate-800">26%</span></div>
                </div>
                <div className="text-right"><div className="text-xl font-bold text-slate-900 tracking-tight">15,9</div><div className="text-[10px] text-slate-500">km² détectés / 23,8</div></div>
              </div>
            </div>
          </div>
        </div>
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
          <div className="flex justify-between items-center"><span className="font-bold text-slate-900 text-sm">NISAR · saison 2026</span><span className="text-[10px] bg-slate-100 text-blue-700 font-semibold px-2 py-0.5 rounded border border-slate-200">En préparation</span></div>
          <div className="flex items-start gap-3 pt-1">
            <div className="w-7 h-7 rounded bg-blue-50 text-blue-700 flex items-center justify-center shrink-0 border border-blue-100"><span className="text-xs">⚡</span></div>
            <div><div className="font-bold text-xs text-slate-800">Radar bande L</div><p className="text-[11px] text-slate-500 leading-snug mt-0.5">Traverse mieux la végétation que la bande C de Sentinel-1</p></div>
          </div>
          <div className="pt-3">
            <div className="text-[10px] font-semibold text-slate-400 mb-2">2026</div>
            <div className="relative flex items-center justify-between">
              <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-0.5 border-t-2 border-dashed border-blue-400 z-0"></div>
              <div className="relative z-10 flex flex-col items-center"><div className="w-3.5 h-3.5 rounded-full border-2 border-blue-600 bg-white"></div><span className="text-[9px] font-bold text-slate-700 mt-1 leading-none">21/06</span><span className="text-[8px] text-slate-400 uppercase">Référence</span></div>
              <div className="relative z-10 flex flex-col items-center"><div className="w-3.5 h-3.5 rounded-full bg-blue-600"></div><span className="text-[9px] font-bold text-slate-700 mt-1 leading-none">25/09</span><span className="text-[8px] text-slate-400 uppercase">Crue</span></div>
              <div className="relative z-10 flex flex-col items-center"><div className="w-3.5 h-3.5 rounded-full bg-blue-600"></div><span className="text-[9px] font-bold text-slate-700 mt-1 leading-none">19/10</span><span className="text-[8px] text-slate-400 uppercase">Crue</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}