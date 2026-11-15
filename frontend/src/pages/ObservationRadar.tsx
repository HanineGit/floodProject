import { useState } from 'react'

export default function ObservationRadar() {
  const [split, setSplit] = useState(50)
  const [period, setPeriod] = useState<'octobre' | 'novembre'>('octobre')
  const [showRadar, setShowRadar] = useState(true)
  const [showEms, setShowEms] = useState(true)

  const data = period === 'octobre' ? {
    title: 'Crue du Logone, octobre 2024',
    dateBefore: '19/10/2025', dateAfter: '18/10/2024',
    ems: 'EMSR772', off: '39,5', com: '49,5', det: '16,6',
    precision: 75, rappel: 56, f1: '0,64', f1Val: 64,
    note: "Trois quarts de ce que le radar détecte sont confirmés par la carte officielle."
  } : {
    title: 'Crue du Logone, novembre 2024',
    dateBefore: '24/11/2025', dateAfter: '23/11/2024',
    ems: 'EMSR779', off: '17,6', com: '6,2', det: '9,7',
    precision: 39, rappel: 26, f1: '0,31', f1Val: 31,
    note: "En décrue, les surfaces sont petites et morcelées : limite connue de la méthode."
  }

  return (
    <div className="space-y-6 p-6 max-w-[1520px] mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold tracking-wider text-[#0F58B6] uppercase">EXTRÊME-NORD · YAGOUA · PLAINE DU LOGONE</span>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5">{data.title}</h1>
          <p className="text-xs text-slate-600 mt-1 max-w-3xl">Comparaison d'une image radar sans crue, prise à la même saison, et d'une image pendant la crue. Sur le radar, l'eau calme apparaît en noir.</p>
        </div>
        <div className="flex items-center rounded-md border border-slate-300 bg-white p-0.5 text-xs font-medium shadow-sm flex-shrink-0">
          <button onClick={() => setPeriod('octobre')} className={`px-4 py-1.5 rounded transition-all ${period === 'octobre' ? 'bg-[#0055b8] text-white' : 'text-slate-600 hover:text-slate-900'}`}>Octobre 2024</button>
          <button onClick={() => setPeriod('novembre')} className={`px-4 py-1.5 rounded transition-all ${period === 'novembre' ? 'bg-[#0055b8] text-white' : 'text-slate-600 hover:text-slate-900'}`}>Novembre 2024</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Comparateur Gauche */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between text-xs pb-1 border-b border-slate-100">
            <h2 className="font-bold text-slate-800 text-sm">Comparateur avant / après</h2>
            <span className="text-[11px] text-slate-400 font-mono">Sentinel-1 · OPERA RTC-S1 · polarisation VV · pixel 30 m</span>
          </div>

          <div className="relative w-full h-[470px] bg-slate-900 rounded border border-slate-300 overflow-hidden cursor-ew-resize select-none">
            <div className="absolute inset-0 w-full h-full overflow-hidden">
              <svg className="w-full h-full" viewBox="0 0 800 480" preserveAspectRatio="none">
                <defs>
                  <filter id="radar-noise-after">
                    <feTurbulence baseFrequency="0.04" numOctaves="4" type="fractalNoise" />
                    <feColorMatrix type="matrix" values="0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0 0 0 1 0" />
                  </filter>
                  <linearGradient id="speckle-grad" x1="0%" x2="100%" y1="0%" y2="100%">
                    <stop offset="0%" stopColor="#7a8288" /><stop offset="50%" stopColor="#4e565c" /><stop offset="100%" stopColor="#8a9298" />
                  </linearGradient>
                </defs>
                <rect fill="url(#speckle-grad)" height="480" width="800" />
                <rect fill="#9ca3af" filter="url(#radar-noise-after)" height="480" opacity="0.35" width="800" />
                <path d="M 490 -10 C 510 40, 480 80, 520 120 C 560 160, 500 210, 530 260 C 550 300, 510 380, 525 490" fill="none" stroke="#0f172a" strokeWidth="12" />
                <path d="M 520 120 C 470 140, 430 180, 420 230 C 410 270, 390 320, 380 490" fill="none" stroke="#111827" strokeWidth="7" />
                <path d="M 430 100 C 480 90, 530 105, 540 140 C 550 170, 480 200, 460 230 C 440 260, 450 310, 410 350 C 370 380, 360 440, 370 480 L 330 480 C 320 420, 350 360, 370 320 C 390 270, 400 210, 380 170 C 370 140, 400 110, 430 100 Z" fill="#111827" opacity="0.85" />
                {showRadar && (
                  <g opacity="0.95">
                    <path d="M 428 102 C 478 92, 528 107, 538 142 C 548 172, 478 202, 458 232 C 438 262, 448 312, 408 352 C 368 382, 358 442, 368 478 L 332 478 C 322 418, 352 358, 372 318 C 392 268, 402 208, 382 168 C 372 138, 398 112, 428 102 Z" fill="#38bdf8" fillOpacity="0.55" stroke="#0284c7" strokeWidth="1.5" />
                  </g>
                )}
                {showEms && (
                  <g opacity="1">
                    <path d="M 420 95 C 490 80, 550 100, 560 150 C 570 190, 490 220, 475 250 C 460 280, 470 330, 425 370 C 380 410, 370 450, 380 485 L 315 485 C 305 410, 340 345, 360 300 C 380 250, 390 190, 365 150 C 350 120, 385 105, 420 95 Z" fill="#f97316" fillOpacity="0.18" stroke="#ea580c" strokeDasharray="5,4" strokeWidth="2.2" />
                  </g>
                )}
              </svg>
            </div>
            <div className="absolute inset-y-0 left-0 overflow-hidden border-r-2 border-white shadow-2xl" style={{ width: `${split}%` }}>
              <div className="absolute inset-0 w-[800px] h-[470px]">
                <svg className="w-full h-full" viewBox="0 0 800 480" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="dry-grad" x1="0%" x2="100%" y1="0%" y2="100%">
                      <stop offset="0%" stopColor="#949ca2" /><stop offset="50%" stopColor="#737c83" /><stop offset="100%" stopColor="#8b939a" />
                    </linearGradient>
                  </defs>
                  <rect fill="url(#dry-grad)" height="480" width="800" />
                  <path d="M 490 -10 C 510 40, 480 80, 520 120 C 560 160, 500 210, 530 260 C 550 300, 510 380, 525 490" fill="none" stroke="#111827" strokeWidth="5" />
                </svg>
              </div>
            </div>
            <div className="absolute top-3 left-14 bg-white/95 text-slate-800 text-[11px] font-medium px-2.5 py-1 rounded shadow pointer-events-none">Sans crue · {data.dateBefore}</div>
            <div className="absolute top-3 right-3 bg-black/90 text-white text-[11px] font-medium px-2.5 py-1 rounded shadow pointer-events-none">Pendant la crue · {data.dateAfter}</div>
            <div className="absolute top-0 bottom-0 pointer-events-none flex items-center justify-center" style={{ left: `calc(${split}% - 14px)` }}>
              <div className="w-7 h-7 rounded-full bg-white shadow-lg border border-slate-300 flex items-center justify-center text-slate-700">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"></polyline><polyline points="9 18 3 12 9 6" transform="translate(12,0)"></polyline></svg>
              </div>
            </div>
          </div>
          
          <div className="pt-2">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-[11px] font-bold text-slate-500 uppercase">Position du séparateur</span>
              <span className="font-mono text-slate-700 font-semibold">{Math.round(split)} %</span>
            </div>
            <input type="range" min="0" max="100" value={split} onChange={(e) => setSplit(Number(e.target.value))} className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer" />
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-2 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={showRadar} onChange={(e) => setShowRadar(e.target.checked)} className="rounded border-slate-300 text-blue-600 focus:ring-0 w-4 h-4" />
              <span className="w-3.5 h-3.5 bg-sky-400 border border-sky-600 rounded-sm inline-block"></span>
              <span className="text-slate-700 font-medium">Eau détectée par le radar</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={showEms} onChange={(e) => setShowEms(e.target.checked)} className="rounded border-slate-300 text-blue-600 focus:ring-0 w-4 h-4" />
              <span className="w-3.5 h-3.5 border-2 border-dashed border-orange-500 rounded-sm inline-block"></span>
              <span className="text-slate-700 font-medium">Contour officiel Copernicus EMS</span>
            </label>
          </div>
          
          <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-400 leading-normal space-y-0.5">
            <p>Contient des données Copernicus Sentinel-1 modifiées, traitées par NASA JPL OPERA.</p>
            <p>Référence : © Copernicus Emergency Management Service.</p>
          </div>
        </div>

        {/* Colonne Droite */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-800 text-sm">Face à la carte officielle</h2>
              <span className="text-[11px] font-mono font-medium text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">{data.ems}</span>
            </div>
            <div className="flex flex-col items-center justify-center pt-2">
              <div className="relative w-64 h-32">
                <svg className="w-full h-full" viewBox="0 0 260 130">
                  <circle cx="85" cy="65" fill="#fff7ed" fillOpacity="0.6" r="50" stroke="#f97316" strokeDasharray="4,3" strokeWidth="2" />
                  <circle cx="150" cy="65" fill="#f0f9ff" fillOpacity="0.6" r="50" stroke="#0055b8" strokeWidth="2" />
                  <path d="M 117.5 28.5 A 50 50 0 0 1 117.5 101.5 A 50 50 0 0 1 117.5 28.5 Z" fill="#cbd5e1" fillOpacity="0.4" />
                  <text fill="#f97316" fontSize="9" fontWeight="700" textAnchor="middle" x="75" y="16">OFFICIEL</text>
                  <text fill="#0055b8" fontSize="9" fontWeight="700" textAnchor="middle" x="165" y="16">DÉTECTÉ</text>
                  <text fill="#1e293b" fontSize="14" fontWeight="500" textAnchor="middle" x="65" y="70">{data.off}</text>
                  <text fill="#0f172a" fontSize="16" fontWeight="700" textAnchor="middle" x="120" y="70">{data.com}</text>
                  <text fill="#1e293b" fontSize="14" fontWeight="500" textAnchor="middle" x="175" y="70">{data.det}</text>
                </svg>
              </div>
            </div>
            <div className="flex items-center justify-center gap-4 text-[10px] text-slate-600 mt-2">
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 border border-dashed border-orange-500 rounded-sm"></span>Officiel seul</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-blue-600 rounded-sm"></span>Détecté seul</span>
              <span className="text-slate-400">km²</span>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center text-xs">
              <div className="flex flex-col items-center">
                <div className="relative w-14 h-14"><svg className="w-full h-full -rotate-90" viewBox="0 0 36 36"><path className="text-slate-100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="3.5" /><path className="text-blue-600" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray={`${data.precision}, 100`} strokeLinecap="round" strokeWidth="3.5" /></svg><span className="absolute inset-0 flex items-center justify-center font-bold text-xs text-slate-800">{data.precision}%</span></div>
                <span className="text-[9px] font-bold text-slate-700 uppercase mt-1.5">PRÉCISION</span>
                <span className="text-[8px] text-slate-400 leading-tight">du détecté est confirmé</span>
              </div>
              <div className="flex flex-col items-center">
                <div className="relative w-14 h-14"><svg className="w-full h-full -rotate-90" viewBox="0 0 36 36"><path className="text-slate-100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="3.5" /><path className="text-blue-600" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray={`${data.rappel}, 100`} strokeLinecap="round" strokeWidth="3.5" /></svg><span className="absolute inset-0 flex items-center justify-center font-bold text-xs text-slate-800">{data.rappel}%</span></div>
                <span className="text-[9px] font-bold text-slate-700 uppercase mt-1.5">RAPPEL</span>
                <span className="text-[8px] text-slate-400 leading-tight">de l'officiel est retrouvé</span>
              </div>
              <div className="flex flex-col items-center">
                <div className="relative w-14 h-14"><svg className="w-full h-full -rotate-90" viewBox="0 0 36 36"><path className="text-slate-100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="3.5" /><path className="text-blue-600" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray={`${data.f1Val}, 100`} strokeLinecap="round" strokeWidth="3.5" /></svg><span className="absolute inset-0 flex items-center justify-center font-bold text-xs text-slate-800">{data.f1}</span></div>
                <span className="text-[9px] font-bold text-slate-700 uppercase mt-1.5">F1</span>
                <span className="text-[8px] text-slate-400 leading-tight">score global</span>
              </div>
            </div>
            <div className="text-[11px] text-slate-600 leading-snug bg-slate-50 p-2.5 rounded border border-slate-100">{data.note}</div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-800 text-xs">Images comparées</h3>
              <a className="text-[11px] text-blue-600 hover:underline" href="#">SHA-256 (CSV)</a>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="w-full h-24 bg-slate-800 rounded border border-slate-200 relative overflow-hidden flex flex-col justify-center items-center text-slate-400 font-mono text-[9px]"><span>SAR Dry VV</span></div>
                <div className="mt-1 flex items-center justify-between text-[10px]"><span className="text-slate-500">Sans crue</span><span className="font-mono font-medium text-slate-700">{data.dateBefore}</span></div>
              </div>
              <div>
                <div className="w-full h-24 bg-slate-900 rounded border border-slate-200 relative overflow-hidden flex flex-col justify-center items-center text-sky-400 font-mono text-[9px]"><span>SAR Flood VV</span></div>
                <div className="mt-1 flex items-center justify-between text-[10px]"><span className="text-slate-500">Pendant la crue</span><span className="font-mono font-medium text-slate-700">{data.dateAfter}</span></div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button className="flex items-center justify-center gap-1.5 py-2 px-3 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 font-medium text-xs transition-colors">
                <svg className="w-3.5 h-3.5 text-slate-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" x2="12" y1="15" y2="3"></line></svg>Emprise GeoJSON
              </button>
              <button className="flex items-center justify-center gap-1.5 py-2 px-3 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 font-medium text-xs transition-colors">
                <svg className="w-3.5 h-3.5 text-slate-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" x2="12" y1="15" y2="3"></line></svg>Carte GeoTIFF
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bas de page : Deux crues & NISAR */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-800 text-sm">Deux crues, deux résultats</h2>
            <span className="text-[11px] text-slate-400 font-mono">Copernicus EMS EMSR772 et EMSR779</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Octobre 2024 */}
            <div className={`border rounded-lg p-4 cursor-pointer transition-all ${period === 'octobre' ? 'border-2 border-blue-600 bg-white' : 'border border-slate-200 bg-white hover:bg-slate-50'}`} onClick={() => setPeriod('octobre')}>
              <div className="flex items-center justify-between"><span className="font-bold text-blue-700 text-xs">Octobre 2024</span><span className="text-[10px] font-mono text-slate-400">EMSR772</span></div>
              <div className="flex items-center justify-between mt-3">
                <div className="flex items-center gap-3">
                  <div className="relative w-10 h-10"><svg className="w-full h-full -rotate-90" viewBox="0 0 36 36"><path className="text-slate-100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="4" /><path className="text-blue-600" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray="75, 100" strokeWidth="4" /></svg><span className="absolute inset-0 flex items-center justify-center font-bold text-[10px] text-slate-800">75%</span></div>
                  <div className="relative w-10 h-10"><svg className="w-full h-full -rotate-90" viewBox="0 0 36 36"><path className="text-slate-100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="4" /><path className="text-sky-500" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray="56, 100" strokeWidth="4" /></svg><span className="absolute inset-0 flex items-center justify-center font-bold text-[10px] text-slate-800">56%</span></div>
                </div>
                <div className="text-right"><span className="text-xl font-bold text-slate-900 block leading-tight">66,1</span><span className="text-[10px] text-slate-500">km² détectés / 89,0</span></div>
              </div>
              <div className="flex items-center gap-3 text-[10px] mt-2 text-slate-600"><span className="flex items-center gap-1"><span className="w-2 h-2 bg-blue-600 rounded-xs"></span> précision</span><span className="flex items-center gap-1"><span className="w-2 h-2 bg-sky-500 rounded-xs"></span> rappel</span></div>
            </div>
            {/* Novembre 2024 */}
            <div className={`border rounded-lg p-4 cursor-pointer transition-all ${period === 'novembre' ? 'border-2 border-blue-600 bg-white' : 'border border-slate-200 bg-white hover:bg-slate-50'}`} onClick={() => setPeriod('novembre')}>
              <div className="flex items-center justify-between"><span className="font-bold text-blue-700 text-xs">Novembre 2024</span><span className="text-[10px] font-mono text-slate-400">EMSR779</span></div>
              <div className="flex items-center justify-between mt-3">
                <div className="flex items-center gap-3">
                  <div className="relative w-10 h-10"><svg className="w-full h-full -rotate-90" viewBox="0 0 36 36"><path className="text-slate-100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="4" /><path className="text-blue-600" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray="39, 100" strokeWidth="4" /></svg><span className="absolute inset-0 flex items-center justify-center font-bold text-[10px] text-slate-800">39%</span></div>
                  <div className="relative w-10 h-10"><svg className="w-full h-full -rotate-90" viewBox="0 0 36 36"><path className="text-slate-100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="4" /><path className="text-sky-500" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray="26, 100" strokeWidth="4" /></svg><span className="absolute inset-0 flex items-center justify-center font-bold text-[10px] text-slate-800">26%</span></div>
                </div>
                <div className="text-right"><span className="text-xl font-bold text-slate-900 block leading-tight">15,9</span><span className="text-[10px] text-slate-500">km² détectés / 23,8</span></div>
              </div>
              <div className="flex items-center gap-3 text-[10px] mt-2 text-slate-600"><span className="flex items-center gap-1"><span className="w-2 h-2 bg-blue-600 rounded-xs"></span> précision</span><span className="flex items-center gap-1"><span className="w-2 h-2 bg-sky-500 rounded-xs"></span> rappel</span></div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between"><h2 className="font-bold text-slate-800 text-sm">NISAR · saison 2026</h2><span className="text-[11px] font-medium text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">En préparation</span></div>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0 mt-0.5"><svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M4 11a9 9 0 0 1 9 9"></path><path d="M4 4a16 16 0 0 1 16 16"></path><circle cx="5" cy="19" r="1"></circle></svg></div>
            <div><h4 className="font-bold text-slate-800 text-xs">Radar bande L</h4><p className="text-[11px] text-slate-600 leading-snug mt-0.5">Traverse mieux la végétation que la bande C de Sentinel-1</p></div>
          </div>
          <div className="pt-3">
            <span className="text-[10px] font-bold text-slate-400 block mb-2">2026</span>
            <div className="relative flex items-center justify-between">
              <div className="absolute left-2 right-2 top-2 border-b border-dashed border-blue-400 -z-0"></div>
              <div className="flex flex-col items-center z-10"><div className="w-4 h-4 rounded-full bg-white border-2 border-slate-700"></div><span className="text-[9px] font-mono text-slate-700 font-semibold mt-1">21/06</span><span className="text-[8px] text-slate-400 uppercase tracking-tighter">RÉFÉRENCE</span></div>
              <div className="flex flex-col items-center z-10"><div className="w-4 h-4 rounded-full bg-blue-600 border-2 border-white shadow-xs"></div><span className="text-[9px] font-mono text-slate-700 font-semibold mt-1">25/09</span><span className="text-[8px] text-slate-400 uppercase tracking-tighter">CRUE</span></div>
              <div className="flex flex-col items-center z-10"><div className="w-4 h-4 rounded-full bg-blue-600 border-2 border-white shadow-xs"></div><span className="text-[9px] font-mono text-slate-700 font-semibold mt-1">19/10</span><span className="text-[8px] text-slate-400 uppercase tracking-tighter">CRUE</span></div>
            </div>
          </div>
        </div>
      </div>

      <footer className="pt-2 pb-6 text-[10px] text-slate-400 leading-relaxed border-t border-slate-200">
        Images : Copernicus Sentinel-1 (2024-2025), produits NASA JPL OPERA RTC-S1. Cartes de référence : Copernicus EMS, activations EMSR772 et EMSR779. Fond de carte © Esri.
      </footer>
    </div>
  )
}