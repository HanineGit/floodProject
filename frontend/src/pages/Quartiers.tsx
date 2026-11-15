export default function Quartiers() {

  return (
    <div className="p-6 max-w-[1520px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F58B6]">Douala • Exposition aux inondations</span>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5">Quartiers</h1>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">Le score (0 à 100) est la probabilité, apprise sur 9 épisodes documentés entre 2015 et 2026, qu'un quartier soit touché lors d'un épisode de fortes pluies.</p>
        </div>
        <div className="flex items-center gap-3">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Rechercher un quartier</label>
            <input className="text-xs border border-slate-300 rounded px-3 py-1.5 w-48 text-slate-700 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" placeholder="Nom du quartier" type="text" defaultValue="New Bell" />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Arrondissement</label>
            <select className="text-xs border border-slate-300 rounded px-2.5 py-1.5 w-32 bg-white text-slate-700 focus:outline-none">
              <option>Tous</option><option>Douala I</option><option defaultValue="Douala II">Douala II</option><option>Douala III</option><option>Douala IV</option><option>Douala V</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Carte */}
        <div className="lg:col-span-7 xl:col-span-8 bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Carte des scores</span>
            <span className="text-slate-400 text-[11px] italic">Cliquer sur un quartier pour afficher sa fiche</span>
          </div>
          <div className="relative w-full h-[480px] bg-[#27382B] overflow-hidden flex items-center justify-center">
            <svg className="absolute inset-0 w-full h-full object-cover pointer-events-none" viewBox="0 0 800 500">
              <defs><linearGradient id="terrainGrad" x1="0" x2="1" y1="0" y2="1"><stop offset="0%" stopColor="#192a1d" /><stop offset="50%" stopColor="#2d422a" /><stop offset="100%" stopColor="#463826" /></linearGradient></defs>
              <rect fill="url(#terrainGrad)" height="100%" width="100%" />
              <path d="M 0,150 C 150,180 200,240 250,290 C 290,330 320,450 310,500 L 0,500 Z" fill="#1e2d27" opacity="0.8" />
            </svg>
            <svg className="absolute inset-0 w-full h-full cursor-crosshair" viewBox="0 0 800 480">
              <g fillOpacity="0.75" stroke="#ffffff" strokeOpacity="0.65" strokeWidth="0.8">
                <polygon fill="#93c5fd" points="260,110 320,80 380,100 340,150 280,140" />
                <polygon fill="#bfdbfe" points="320,80 400,60 450,90 380,100" />
                <polygon fill="#60a5fa" points="380,100 450,90 490,130 430,160 390,140" />
                <polygon fill="#3b82f6" points="280,140 340,150 350,200 290,190" />
                <polygon fill="#1d4ed8" points="340,150 390,140 420,180 370,210 350,200" />
                <polygon fill="#2563eb" points="390,140 430,160 460,200 420,210 420,180" />
                <polygon fill="#dbeafe" points="450,90 520,100 540,150 490,130" />
                <polygon fill="#93c5fd" points="490,130 540,150 560,200 500,210 460,200" />
                <polygon fill="#eff6ff" points="520,100 600,120 590,170 540,150" />
                <polygon fill="#bfdbfe" points="540,150 590,170 580,220 540,230 500,210" />
                <polygon fill="#1e40af" points="350,200 370,210 380,250 340,260 320,220" />
                <polygon fill="#1e3a8a" points="370,210 420,210 410,260 380,250" />
                <polygon fill="#2563eb" points="420,210 460,200 470,240 430,260 410,260" />
                <polygon fill="#3b82f6" points="460,200 500,210 490,250 470,240" />
                <polygon fill="#1d4ed8" points="380,250 410,260 405,295 365,290 355,270" stroke="#f59e0b" strokeWidth="2.5" />
                <circle cx="383" cy="273" fill="#f59e0b" r="3.5" />
                <polygon fill="#3b82f6" points="340,260 380,250 355,270 330,300" />
                <polygon fill="#1e40af" points="355,270 405,295 390,335 345,325 330,300" />
                <polygon fill="#2563eb" points="405,295 430,260 460,290 440,330 390,335" />
                <polygon fill="#60a5fa" points="430,260 470,240 485,280 460,290" />
                <polygon fill="#93c5fd" points="470,240 520,250 510,290 485,280" />
                <polygon fill="#bfdbfe" points="500,210 540,230 535,270 520,250" />
                <polygon fill="#1e3a8a" points="390,335 440,330 430,375 375,365" />
                <polygon fill="#2563eb" points="440,330 480,320 475,370 430,375" />
                <polygon fill="#60a5fa" points="480,320 530,310 520,360 475,370" />
                <polygon fill="#3b82f6" points="345,325 390,335 375,365 330,355" />
              </g>
            </svg>
            <div className="absolute bottom-1 right-2 text-[9px] text-white/70 bg-black/40 px-1.5 py-0.5 rounded">Imagerie © Esri, Maxar</div>
          </div>
          <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between text-[10px] text-slate-600 gap-2">
            <div className="flex items-center space-x-2">
              <span className="font-mono">0</span>
              <div className="w-32 h-2.5 rounded-sm bg-gradient-to-r from-slate-100 via-blue-300 to-blue-900 border border-slate-300"></div>
              <span className="font-mono">100</span>
              <span className="text-slate-400 pl-1">Classes de 20 points</span>
            </div>
            <div className="text-slate-400 italic">Contours approchés (Voronoï) à partir d'OpenStreetMap</div>
          </div>
        </div>

        {/* Fiche New Bell */}
        <div className="lg:col-span-5 xl:col-span-4 bg-white border border-slate-200 rounded-lg shadow-sm p-4 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
            <span className="font-bold text-slate-900 text-xs tracking-tight">Fiche du quartier</span>
            <span className="text-[11px] font-medium text-slate-400 font-mono">Rang <strong className="text-slate-700">10</strong> / 92</span>
          </div>
          
          <div className="flex items-center space-x-4 mb-4">
            <div className="relative w-16 h-16 flex-shrink-0 flex items-center justify-center">
              <svg className="w-16 h-16 transform -rotate-90" viewBox="0 0 36 36">
                <path className="text-slate-100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="3.5" />
                <path className="text-blue-600" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray="73, 100" strokeLinecap="round" strokeWidth="3.5" />
              </svg>
              <span className="absolute font-bold text-xl text-slate-800 tracking-tight font-mono">73</span>
            </div>
            <div>
              <div className="text-[10px] text-slate-400 font-medium">Douala II • DLA2</div>
              <div className="text-base font-bold text-slate-900 leading-tight">New Bell</div>
              <div className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold mt-0.5">Score d'exposition</div>
            </div>
          </div>

          {/* Radar Chart */}
          <div className="border border-slate-100 rounded-lg p-2.5 bg-slate-50/50 mb-3 flex flex-col items-center">
            <svg className="w-full h-44 overflow-visible" viewBox="0 0 240 220">
              <polygon fill="none" points="120,30 189,70 189,150 120,190 51,150 51,70" stroke="#e2e8f0" strokeWidth="1" />
              <polygon fill="none" points="120,50 169,78 169,136 120,165 71,136 71,78" stroke="#e2e8f0" strokeWidth="1" />
              <polygon fill="none" points="120,70 149,87 149,123 120,140 91,123 91,87" stroke="#e2e8f0" strokeWidth="1" />
              <polygon fill="none" points="120,90 129,95 129,115 120,120 111,115 111,95" stroke="#e2e8f0" strokeWidth="1" />
              <line stroke="#cbd5e1" strokeDasharray="1,2" strokeWidth="1" x1="120" x2="120" y1="110" y2="25" />
              <line stroke="#cbd5e1" strokeDasharray="1,2" strokeWidth="1" x1="120" x2="195" y1="110" y2="67" />
              <line stroke="#cbd5e1" strokeDasharray="1,2" strokeWidth="1" x1="120" x2="195" y1="110" y2="153" />
              <line stroke="#cbd5e1" strokeDasharray="1,2" strokeWidth="1" x1="120" x2="120" y1="110" y2="195" />
              <line stroke="#cbd5e1" strokeDasharray="1,2" strokeWidth="1" x1="120" x2="45" y1="110" y2="153" />
              <line stroke="#cbd5e1" strokeDasharray="1,2" strokeWidth="1" x1="120" x2="45" y1="110" y2="67" />
              <polygon fill="none" points="120,68 152,90 155,130 120,145 85,130 80,90" stroke="#94a3b8" strokeDasharray="2,2" strokeWidth="1.2" />
              <polygon fill="#3b82f6" fillOpacity="0.25" points="120,40 185,78 180,146 120,175 60,135 62,72" stroke="#1d4ed8" strokeWidth="2" />
              <text fill="#475569" fontSize="8.5" fontWeight="600" textAnchor="middle" x="120" y="16">COURS D'EAU</text>
              <text fill="#475569" fontSize="8.5" fontWeight="600" textAnchor="start" x="202" y="65">DRAINS</text>
              <text fill="#475569" fontSize="8.5" fontWeight="600" textAnchor="start" x="202" y="157">BÂTI EN LIT</text>
              <text fill="#475569" fontSize="8.5" fontWeight="600" textAnchor="middle" x="120" y="208">DENSITÉ</text>
              <text fill="#475569" fontSize="8.5" fontWeight="600" textAnchor="end" x="40" y="157">ALTITUDE BASSE</text>
              <text fill="#475569" fontSize="8.5" fontWeight="600" textAnchor="end" x="40" y="65">SOL BÂTI</text>
            </svg>
          </div>

          <div className="grid grid-cols-2 gap-2 mb-3">
            <div className="bg-blue-50/50 border border-blue-100 rounded p-2 flex items-center space-x-2.5"><div className="w-7 h-7 rounded bg-blue-100 text-blue-700 flex items-center justify-center text-xs">👥</div><div><div className="font-bold text-slate-800 text-xs font-mono">16 355</div><div className="text-[9px] text-slate-500">habitants</div></div></div>
            <div className="bg-orange-50/50 border border-orange-100 rounded p-2 flex items-center space-x-2.5"><div className="w-7 h-7 rounded bg-orange-100 text-orange-600 flex items-center justify-center text-xs">🌊</div><div><div className="font-bold text-slate-800 text-xs font-mono">75 %</div><div className="text-[9px] text-slate-500">du bâti en couloir</div></div></div>
            <div className="bg-rose-50/50 border border-rose-100 rounded p-2 flex items-center space-x-2.5"><div className="w-7 h-7 rounded bg-rose-100 text-rose-600 flex items-center justify-center text-xs">↕</div><div><div className="font-bold text-slate-800 text-xs font-mono">1,2 m</div><div className="text-[9px] text-slate-500">au-dessus drainage</div></div></div>
            <div className="bg-cyan-50/50 border border-cyan-100 rounded p-2 flex items-center space-x-2.5"><div className="w-7 h-7 rounded bg-cyan-100 text-cyan-600 flex items-center justify-center text-xs">🏠</div><div><div className="font-bold text-slate-800 text-xs font-mono">96 %</div><div className="text-[9px] text-slate-500">surface bâtie</div></div></div>
          </div>

          <div className="bg-slate-50 rounded border border-slate-200/80 p-2.5 mb-4">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center justify-between"><span>Cité lors des épisodes passés</span><span className="font-mono text-slate-700 font-bold">2 / 9</span></div>
            <div className="flex items-center justify-between px-1 text-slate-300">
              <span className="text-blue-600 text-sm">🌧</span><span className="text-blue-600 text-sm">🌧</span><span>🌧</span><span>🌧</span><span>🌧</span><span>🌧</span><span>🌧</span><span>🌧</span><span>🌧</span>
            </div>
          </div>

          <div className="mt-auto grid grid-cols-2 gap-2 pt-1">
            <button className="bg-blue-700 hover:bg-blue-800 text-white font-medium py-1.5 px-3 rounded text-center transition text-xs shadow-sm">Prévision du quartier</button>
            <button className="bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-medium py-1.5 px-3 rounded text-center transition text-xs">Projection 2050</button>
          </div>
        </div>
      </div>

      {/* Tableau */}
      <section className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-bold text-slate-800 text-sm">Classement des 92 quartiers</h2>
          <div className="flex items-center space-x-3"><span className="text-xs text-slate-400">92 quartiers</span><button className="flex items-center space-x-1.5 border border-slate-300 rounded px-2.5 py-1 text-slate-600 hover:bg-slate-50 text-xs font-medium">📥 CSV</button></div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-2.5 px-3 w-12 text-center">Rang</th><th className="py-2.5 px-4">Quartier</th><th className="py-2.5 px-4">Arrondissement</th><th className="py-2.5 px-4 w-44">Score</th><th className="py-2.5 px-4 text-right">Cours d'eau</th><th className="py-2.5 px-4 text-right">Bâti en couloir</th><th className="py-2.5 px-4 text-right">Densité</th><th className="py-2.5 px-4 text-right">HAND moyen</th><th className="py-2.5 px-4 text-center">Épisodes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {[
                { r: 1, n: 'Bonamoussadi', a: 'Douala V', s: 90.7, c: '7,96', b: '62,6 %', d: '19 156', h: '8,4 m', e: 2 },
                { r: 2, n: 'Vallée Bessengué', a: 'Douala I', s: 89.6, c: '9,73', b: '81,3 %', d: '20 286', h: '3,1 m', e: 3 },
                { r: 3, n: 'Bonadouma', a: 'Douala I', s: 89.3, c: '9,83', b: '87,4 %', d: '22 552', h: '1,8 m', e: 0 },
                { r: 4, n: 'Makepe II Bonamoussadi', a: 'Douala V', s: 88.6, c: '5,35', b: '50,8 %', d: '19 287', h: '9,6 m', e: 4 },
                { r: 5, n: 'Yassa', a: 'Douala III', s: 87.4, c: '0,21', b: '0,4 %', d: '2 240', h: '5,4 m', e: 0 },
                { r: 6, n: 'Ndogpassi III', a: 'Douala III', s: 86.5, c: '2,11', b: '21,3 %', d: '16 436', h: '5,8 m', e: 3 },
                { r: 7, n: 'Makepe II Yonyong', a: 'Douala V', s: 78.7, c: '5,83', b: '44,3 %', d: '20 465', h: '4,2 m', e: 3 },
                { r: 8, n: 'Bonamoussongo', a: 'Douala V', s: 78.0, c: '8,55', b: '60,7 %', d: '24 787', h: '7,3 m', e: 0 },
                { r: 9, n: 'KM 6', a: 'Douala II', s: 77.4, c: '12,75', b: '74,3 %', d: '20 946', h: '1,2 m', e: 0 },
                { r: 10, n: 'New Bell', a: 'Douala II', s: 73.0, c: '10,06', b: '75,0 %', d: '24 484', h: '1,2 m', e: 2, active: true },
                { r: 11, n: 'Babylone', a: 'Douala II', s: 71.0, c: '7,34', b: '58,4 %', d: '20 766', h: '1,4 m', e: 0 },
                { r: 12, n: 'Mabanda', a: 'Douala IV', s: 69.9, c: '0,86', b: '5,4 %', d: '2 874', h: '2,6 m', e: 5 },
                { r: 13, n: 'Bépanda', a: 'Douala V', s: 68.2, c: '8,60', b: '60,1 %', d: '20 197', h: '7,2 m', e: 3 },
                { r: 14, n: 'Cité SIC', a: 'Douala V', s: 66.2, c: '6,74', b: '55,5 %', d: '23 428', h: '10,0 m', e: 0 },
                { r: 15, n: 'Kambo', a: 'Douala III', s: 65.3, c: '0,56', b: '2,6 %', d: '8 448', h: '10,9 m', e: 0 },
              ].map((q) => (
                <tr key={q.n} className={q.active ? "bg-blue-50/70 border-l-4 border-l-blue-600 font-medium" : "hover:bg-slate-50"}>
                  <td className={`py-2 px-3 text-center font-mono font-medium ${q.active ? 'text-blue-900 font-bold' : 'text-slate-500'}`}>{q.r}</td>
                  <td className={`py-2 px-4 font-semibold ${q.active ? 'text-blue-900' : 'text-slate-900'}`}>{q.n}</td>
                  <td className={`py-2 px-4 ${q.active ? 'text-blue-800' : 'text-slate-500'}`}>{q.a}</td>
                  <td className="py-2 px-4">
                    <div className="flex items-center space-x-2">
                      <div className="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden"><div className="bg-blue-600 h-1.5 rounded-full" style={{ width: `${q.s}%` }}></div></div>
                      <span className={`font-mono w-8 text-right font-medium ${q.active ? 'text-blue-900 font-bold' : 'text-slate-700'}`}>{q.s.toFixed(1).replace('.', ',')}</span>
                    </div>
                  </td>
                  <td className="py-2 px-4 text-right font-mono">{q.c}</td>
                  <td className="py-2 px-4 text-right font-mono">{q.b}</td>
                  <td className="py-2 px-4 text-right font-mono">{q.d}</td>
                  <td className="py-2 px-4 text-right font-mono">{q.h}</td>
                  <td className="py-2 px-4 text-center font-mono text-slate-600">{q.e}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
          <span>1–15 sur 92</span>
          <div className="flex items-center space-x-1">
            {[1, 2, 3, 4, 5, 6, 7].map((i) => (
              <button key={i} className={`w-6 h-6 rounded font-medium flex items-center justify-center font-mono ${i === 1 ? 'bg-slate-900 text-white' : 'hover:bg-slate-200 text-slate-700'}`}>{i}</button>
            ))}
          </div>
        </div>
      </section>

      {/* Bas de page */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3"><h3 className="font-bold text-slate-800 text-xs">Comparaison avec l'historique</h3><span className="text-[10px] text-slate-400">Bruckmann et al. (2019)</span></div>
          <div className="space-y-2.5">
            {[{ n: 'Makèpè-Missoké', v: 16, r: 4 }, { n: 'Bonapriso', v: 9, r: 37 }, { n: 'Bépanda', v: 8, r: 13 }, { n: 'Akwa', v: 7, r: 16 }, { n: 'New Bell', v: 6, r: 10, act: true }, { n: 'Bonabéri', v: 6, r: 41 }].map((q) => (
              <div key={q.n} className="flex items-center text-xs">
                <span className={`w-28 font-medium truncate ${q.act ? 'text-blue-900 font-bold' : 'text-slate-700'}`}>{q.n}</span>
                <div className="flex-1 flex items-center space-x-2"><div className="bg-blue-600 h-2.5 rounded-sm" style={{ width: `${(q.v / 20) * 100}%` }}></div><span className="text-[10px] font-mono text-slate-500 w-4">{q.v}</span></div>
                <span className={`w-7 h-5 rounded-full font-mono text-[10px] font-bold flex items-center justify-center ml-2 ${q.act ? 'bg-blue-700 text-white ring-2 ring-blue-300' : q.r < 20 ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-600 border border-slate-300'}`}>{q.r}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3"><h3 className="font-bold text-slate-800 text-xs">Modèle et limites</h3><span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-semibold border border-emerald-200">Actif • r1-20261114</span></div>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="border border-slate-200 rounded p-2.5 bg-slate-50/50"><div className="font-bold text-slate-800 text-xs">Régression logistique</div><div className="font-mono text-[10px] text-slate-500">r1-20261114</div><div className="text-[9px] text-slate-400">828 exemples • 38 touchés</div></div>
            <div className="border border-slate-200 rounded p-2.5 bg-slate-50/50"><div className="text-[10px] font-bold text-slate-700 uppercase">AUC épisode caché</div><div className="font-bold font-mono text-base text-slate-900 leading-tight">0,81</div><div className="text-[9px] text-slate-400">0,73 sur un arrondissement caché</div></div>
          </div>
          <div className="space-y-1.5 text-[11px] text-slate-600">
            <div>• Limites de quartier approchées (Voronoï)</div>
            <div>• Score élevé = exposition, pas certitude</div>
            <div>• Épisodes connus par la presse et les rapports</div>
          </div>
        </div>
      </div>
    </div>
  )
}