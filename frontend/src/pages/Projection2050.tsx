export default function Projection2050() {
  return (
    <div className="p-6 max-w-[1520px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
        <div className="max-w-2xl">
          <div className="text-[11px] font-bold tracking-wider text-[#0F58B6] uppercase mb-1">Douala · Montée du niveau de la mer</div>
          <h1 className="text-3xl font-extrabold text-[#0a192f] tracking-tight">Projection 2100</h1>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">Douala est construite sur l'estuaire du Wouri. Une mer plus haute ralentit l'évacuation des pluies, surtout à marée haute. Valeurs du GIEC (AR6) au point le plus proche de Douala.</p>
        </div>
        <div className="flex items-center gap-6 flex-wrap">
          <div>
            <div className="text-[10px] font-semibold text-slate-600 uppercase mb-1.5 tracking-wider">Année</div>
            <div className="inline-flex rounded border border-slate-200 bg-white p-0.5 shadow-sm text-sm font-medium">
              <button className="px-3.5 py-1 text-slate-700 hover:text-[#0F58B6] transition">2030</button>
              <button className="px-3.5 py-1 text-slate-700 hover:text-[#0F58B6] transition">2050</button>
              <button className="px-3.5 py-1 text-slate-700 hover:text-[#0F58B6] transition">2070</button>
              <button className="px-3.5 py-1 bg-[#0F58B6] text-white rounded-sm font-semibold shadow-sm">2100</button>
            </div>
          </div>
          <div>
            <div className="text-[10px] font-semibold text-slate-600 uppercase mb-1.5 tracking-wider">Scénario</div>
            <div className="inline-flex rounded border border-slate-200 bg-white p-0.5 shadow-sm text-sm font-medium">
              <button className="px-3.5 py-1 text-slate-700 hover:text-[#0F58B6] transition">SSP2-4.5</button>
              <button className="px-3.5 py-1 bg-[#0F58B6] text-white rounded-sm font-semibold shadow-sm">SSP5-8.5</button>
            </div>
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm"><div className="text-xs font-bold text-slate-600 uppercase tracking-wide">Montée médiane</div><div className="mt-2 flex items-baseline"><span className="text-3xl font-extrabold text-slate-900 tracking-tight">+0,82</span><span className="ml-1 text-base text-slate-600 font-medium">m</span></div><div className="text-xs text-slate-600 mt-2">SSP5-8.5, année 2100</div></div>
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm"><div className="text-xs font-bold text-slate-600 uppercase tracking-wide">Fourchette probable (17 – 83 %)</div><div className="mt-2 flex items-baseline"><span className="text-2xl font-extrabold text-slate-900 tracking-tight">0,61 – 1,12</span><span className="ml-1 text-base text-slate-600 font-medium">m</span></div><div className="text-xs text-slate-600 mt-2">Incertitude du GIEC</div></div>
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm"><div className="text-xs font-bold text-slate-600 uppercase tracking-wide">Hausse depuis 2020</div><div className="mt-2 flex items-baseline"><span className="text-3xl font-extrabold text-slate-900 tracking-tight">+0,76</span><span className="ml-1 text-base text-slate-600 font-medium">m</span></div><div className="text-xs text-slate-600 mt-2">Écart entre médianes</div></div>
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm"><div className="text-xs font-bold text-slate-600 uppercase tracking-wide">Surface et population</div><div className="mt-2 flex items-baseline gap-2"><span className="text-xl font-bold text-slate-600">[km²]</span><span className="text-xl font-bold text-slate-400">·</span><span className="text-xl font-bold text-slate-600">[hab.]</span></div><div className="text-xs text-slate-600 mt-2">Calcul du pipeline</div></div>
      </div>

      {/* Carte et Graphique */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-lg border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between text-sm">
            <span className="font-bold text-slate-800">Zones basses reliées à l'estuaire</span>
            <span className="text-slate-600 font-mono text-xs">2100 · SSP5-8.5 · +0,82 m</span>
          </div>
          <div className="relative h-[380px] w-full bg-[#2b3922] overflow-hidden flex items-center justify-center">
            {/* Fond de carte simulé (tu pourras le remplacer par MapLibre plus tard) */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-85" preserveAspectRatio="none" viewBox="0 0 700 400">
              <path d="M-10,210 Q 90,200 130,230 T 220,180 T 310,240 T 420,170 T 520,200 T 630,130 T 720,150" fill="none" stroke="#68d391" strokeWidth="1.8" />
              <path d="M120,410 C 140,320 180,290 220,280 C 260,270 330,340 380,310 C 430,280 470,240 500,290 C 530,340 570,330 600,410" fill="none" stroke="#f6ad55" strokeDasharray="3,3" strokeWidth="1.6" />
            </svg>
            <div className="relative bg-white/95 p-4 rounded-lg shadow-lg border border-slate-200/80 max-w-sm mx-4 text-center z-10">
              <div className="font-bold text-slate-800 text-xs text-left mb-1.5 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-500 inline-block"></span>Couche en cours de production</div>
              <p className="text-[11px] text-slate-600 text-left leading-relaxed">Le pipeline écrira <br/><code className="font-mono text-[10px] text-blue-700 bg-blue-50 px-1 py-0.5 rounded">projections/{"{année}"}_{"{ssp}"}...geojson</code> :<br/>zones sous le niveau « marée haute + montée projetée », reliées à l'estuaire.</p>
            </div>
            <div className="absolute bottom-1 right-2 text-[9px] text-white/70 bg-black/40 px-1.5 py-0.5 rounded">Imagerie © Esri, Maxar</div>
          </div>
          <div className="p-3 bg-white border-t border-slate-100 flex flex-wrap items-center justify-between text-[11px] text-slate-600 gap-2">
            <div className="flex items-center gap-4"><div className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 border border-slate-400 bg-white inline-block"></span><span>Zones basses aujourd'hui</span></div><div className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 bg-blue-100 border border-blue-400 border-dashed inline-block"></span><span>Zones basses à l'année choisie</span></div></div>
            <div className="text-[10px] text-slate-600">GIEC AR6 · Copernicus DEM GLO-30 · HAND GLO-30</div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3"><h3 className="font-bold text-slate-800 text-sm">Trajectoires 2020 – 2100</h3><span className="text-[10px] text-slate-600">m, réf. 1995-2014</span></div>
            <div className="relative h-44 w-full pt-2">
              <svg className="w-full h-full overflow-visible" viewBox="0 0 280 140">
                <line stroke="#e2e8f0" strokeDasharray="2,2" strokeWidth="1" x1="28" x2="270" y1="12" y2="12" /><text fill="#94a3b8" fontSize="9" x="5" y="15">1,2</text>
                <line stroke="#e2e8f0" strokeDasharray="2,2" strokeWidth="1" x1="28" x2="270" y1="42" y2="42" /><text fill="#94a3b8" fontSize="9" x="5" y="45">0,9</text>
                <line stroke="#e2e8f0" strokeDasharray="2,2" strokeWidth="1" x1="28" x2="270" y1="72" y2="72" /><text fill="#94a3b8" fontSize="9" x="5" y="75">0,6</text>
                <line stroke="#e2e8f0" strokeDasharray="2,2" strokeWidth="1" x1="28" x2="270" y1="102" y2="102" /><text fill="#94a3b8" fontSize="9" x="5" y="105">0,3</text>
                <line stroke="#94a3b8" strokeWidth="1" x1="28" x2="270" y1="126" y2="126" /><text fill="#94a3b8" fontSize="9" x="5" y="129">0,0</text>
                <text fill="#94a3b8" fontSize="8" x="26" y="138">2020</text><text fill="#94a3b8" fontSize="8" x="86" y="138">2040</text><text fill="#94a3b8" fontSize="8" x="146" y="138">2060</text><text fill="#94a3b8" fontSize="8" x="206" y="138">2080</text><text fill="#94a3b8" fontSize="8" x="250" y="138">2100</text>
                <path d="M 30,124 Q 90,120 150,105 T 270,30 L 270,80 Q 150,115 30,124 Z" fill="#fee2e2" opacity="0.6" />
                <path d="M 30,124 Q 90,121 150,110 T 270,72 L 270,98 Q 150,120 30,124 Z" fill="#dbeafe" opacity="0.6" />
                <path d="M 30,124 Q 90,121 150,110 T 270,84" fill="none" stroke="#2563eb" strokeWidth="2" />
                <path d="M 30,124 Q 90,120 150,105 T 270,55" fill="none" stroke="#dc2626" strokeWidth="2" />
                <line stroke="#94a3b8" strokeDasharray="2,2" strokeWidth="1" x1="270" x2="270" y1="12" y2="126" /><circle cx="270" cy="55" fill="#ffffff" r="3.5" stroke="#0a192f" strokeWidth="2" />
              </svg>
            </div>
            <div className="mt-4 space-y-1.5 text-xs">
              <div className="flex items-center gap-2"><span className="w-3 h-2.5 bg-[#2563eb] rounded-xs inline-block"></span><span className="text-slate-700">SSP2-4.5 (intermédiaire)</span></div>
              <div className="flex items-center gap-2"><span className="w-3 h-2.5 bg-[#dc2626] rounded-xs inline-block"></span><span className="text-slate-700">SSP5-8.5 (émissions fortes)</span></div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-800 text-sm mb-3 border-b border-slate-100 pb-2">Quartiers les plus concernés</h3>
            <p className="text-xs text-slate-600 leading-relaxed">Liste calculée avec la couche de projection : nom du quartier, part de surface sous le niveau, population concernée, lien vers la fiche.</p>
          </div>
        </div>
      </div>

      {/* Bas de page : Schémas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-4"><h3 className="font-bold text-slate-800 text-sm">Le niveau de la mer sur le quai</h3><span className="text-[10px] text-slate-600 font-mono">GIEC AR6 · point 4,0° N · 10,0° E</span></div>
            <div className="relative bg-gradient-to-b from-blue-50/50 to-slate-100/70 border border-slate-200 rounded p-4 h-64 flex items-end overflow-hidden">
              <div className="absolute top-3 left-3 text-left"><div className="text-[10px] text-slate-600 font-mono font-medium">SSP5-8.5 · 2100</div><div className="text-lg font-extrabold text-slate-900 tracking-tight leading-none mt-0.5">+0,82 m</div></div>
              <div className="absolute top-12 right-12 flex flex-col items-center"><div className="w-16 h-10 border-2 border-slate-400 bg-white relative"><div className="absolute top-1 left-2 w-3 h-3 border border-slate-400"></div><div className="absolute top-1 right-2 w-3 h-3 border border-slate-400"></div></div><div className="w-20 h-4 border-t-2 border-slate-400"></div></div>
              <div className="absolute right-0 bottom-0 w-36 h-36 bg-slate-200 border-t-2 border-l-2 border-slate-400 z-10"></div>
              <div className="w-full bg-[#4186d9] opacity-90 relative transition-all duration-300 z-10" style={{ height: '60%' }}><div className="absolute bottom-1 left-2 text-[9px] text-white/90 font-mono">NIVEAU 1995-2014</div></div>
              <div className="absolute left-0 right-36 bg-blue-200/50 z-0" style={{ bottom: 0, height: '75%' }}></div>
              <div className="absolute left-1/2 -translate-x-12 bottom-0 h-48 w-8 border-l border-r border-slate-500 bg-white/40 flex flex-col justify-between py-1 z-20 text-[9px] font-mono text-slate-700"><div className="border-b border-slate-400 pl-1">1,0 m</div><div className="border-b border-slate-400 pl-1 font-semibold text-slate-900">0,8 m</div><div className="border-b border-slate-400 pl-1">0,6 m</div><div className="border-b border-slate-400 pl-1">0,4 m</div><div className="border-b border-slate-400 pl-1">0,2 m</div><div className="pl-1">0,0 m</div></div>
              <div className="absolute left-1/2 -translate-x-4 top-24 right-16 flex items-center z-20"><div className="w-16 h-[2px] bg-slate-900"></div><div className="text-[11px] font-bold text-slate-900 font-mono ml-2 whitespace-nowrap">2100 · +0,82</div></div>
            </div>
            <div className="mt-3 flex items-center gap-4 text-[11px] text-slate-600"><div className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 bg-[#4186d9] inline-block rounded-xs"></span><span>médiane</span></div><div className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 bg-blue-100 border border-blue-300 inline-block rounded-xs"></span><span>fourchette probable</span></div></div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm flex flex-col justify-between">
          <div><h3 className="font-bold text-slate-800 text-sm border-b border-slate-100 pb-2 mb-4">À lire avant d'interpréter</h3>
            <div className="space-y-4 text-sm text-slate-600">
              <div className="flex items-start gap-3.5"><div className="w-7 h-7 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0 mt-0.5">🕒</div><p className="leading-relaxed pt-1">Une projection, pas une prévision : là où l'eau s'évacuera plus mal.</p></div>
              <div className="flex items-start gap-3.5"><div className="w-7 h-7 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0 mt-0.5">🏗️</div><p className="leading-relaxed pt-1">Digues futures, affaissement du sol et urbanisation non pris en compte.</p></div>
              <div className="flex items-start gap-3.5"><div className="w-7 h-7 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0 mt-0.5">🌊</div><p className="leading-relaxed pt-1">Seules les zones basses reliées à l'estuaire sont comptées.</p></div>
              <div className="flex items-start gap-3.5"><div className="w-7 h-7 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0 mt-0.5">📍</div><p className="leading-relaxed pt-1">Point du GIEC le plus proche : environ 35 km du centre.</p></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}