import { useState } from 'react'

export default function Prevision() {
  const [activeTab, setActiveTab] = useState('Jour')

  return (
    <div className="p-6 space-y-6 w-full">
      {/* Bandeau d'avertissement */}
      <div className="bg-amber-50 border border-amber-200 rounded-md p-3 text-xs text-amber-900 flex items-center gap-2">
        <svg className="w-4 h-4 text-amber-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
        </svg>
        <p><strong className="font-semibold">Prévision expérimentale.</strong> Elle ne remplace pas les alertes et les consignes des autorités. En cas de danger, suivez les consignes officielles.</p>
      </div>

      {/* Titre et sélection */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F58B6]">Douala • Risque d'inondation</span>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">Rejeu de l'épisode du 11/09/2026</h1>
            <p className="text-xs text-slate-600 mt-1 max-w-3xl">Le modèle est réentraîné sans cet épisode, puis appliqué à la pluie IMERG observée et à la marée reconstruite : c'est ce qu'il aurait annoncé.</p>
          </div>
          <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
            <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase">Épisode</span>
            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5 shadow-sm text-xs font-medium">
                <button className="px-3 py-1 text-slate-600 hover:text-slate-900 rounded">Prévision en cours</button>
                <button className="px-3 py-1 bg-[#0F58B6] text-white rounded font-medium shadow-sm">Rejeu d'un épisode</button>
              </div>
              <select className="text-xs border border-slate-200 rounded-md py-1 px-2.5 bg-white text-slate-800 font-medium shadow-sm focus:outline-none">
                <option>11/09/2026</option>
                <option>18/08/2026</option>
                <option>02/07/2026</option>
              </select>
            </div>
          </div>
        </div>

        {/* Onglets J-2 / J-1 / Jour */}
        <div className="flex items-center gap-2 border-b border-slate-200 pt-1 text-xs">
          <button onClick={() => setActiveTab('J-2')} className={`px-4 py-2 border-b-2 flex items-center gap-2 ${activeTab === 'J-2' ? 'border-slate-900 text-slate-900 font-semibold' : 'border-transparent text-slate-600 hover:text-slate-900'}`}>
            <span>J-2 <span className="font-normal text-slate-500">09/09/2026</span></span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium bg-amber-100 text-amber-800">
              <span className="w-2.5 h-2.5 bg-amber-600 rounded-sm"></span> Modéré
            </span>
          </button>
          <button onClick={() => setActiveTab('J-1')} className={`px-4 py-2 border-b-2 flex items-center gap-2 ${activeTab === 'J-1' ? 'border-slate-900 text-slate-900 font-semibold' : 'border-transparent text-slate-600 hover:text-slate-900'}`}>
            <span>J-1 <span className="font-normal text-slate-500">10/09/2026</span></span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium bg-red-100 text-red-800">
              <span className="w-2.5 h-2.5 bg-red-700 rounded-sm"></span> Élevé
            </span>
          </button>
          <button onClick={() => setActiveTab('Jour')} className={`px-4 py-2 border-b-2 flex items-center gap-2 ${activeTab === 'Jour' ? 'border-slate-900 text-slate-900 font-semibold' : 'border-transparent text-slate-600 hover:text-slate-900'}`}>
            <span>Jour de l'épisode <span className="underline">11/09/2026</span></span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium bg-red-100 text-red-800">
              <span className="w-2.5 h-2.5 bg-red-700 rounded-sm"></span> Élevé
            </span>
          </button>
        </div>
      </section>

      {/* KPI */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* Jauge */}
        <div className="md:col-span-4 bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between shadow-sm">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block text-center">Niveau pour la ville</span>
          <div className="relative flex flex-col items-center justify-center my-2">
            <svg className="w-52 h-28" viewBox="0 0 200 110">
              <path d="M 20 100 A 80 80 0 0 1 70 35" fill="none" stroke="#cbd5e1" strokeLinecap="round" strokeWidth="14" />
              <path d="M 72 34 A 80 80 0 0 1 128 34" fill="none" stroke="#fcd34d" strokeWidth="14" />
              <path d="M 130 35 A 80 80 0 0 1 180 100" fill="none" stroke="#f87171" strokeLinecap="round" strokeWidth="14" />
              <line stroke="#0f172a" strokeLinecap="round" strokeWidth="3.5" x1="100" x2="160" y1="100" y2="45" />
              <circle cx="100" cy="100" fill="#0f172a" r="5" />
              <text fill="#64748b" fontSize="10" fontWeight="600" textAnchor="middle" x="100" y="24">0,50</text>
              <text fill="#64748b" fontSize="10" fontWeight="600" textAnchor="middle" x="165" y="38">0,75</text>
            </svg>
            <div className="text-3xl font-bold text-slate-900 tracking-tight -mt-4">0,86</div>
            <div className="mt-2">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-semibold bg-red-100 text-red-800">
                <span className="w-2.5 h-2.5 bg-red-700 rounded-sm"></span> Élevé
              </span>
            </div>
          </div>
          <div className="text-center text-[11px] text-slate-500 font-medium">Journée du 11/09/2026</div>
        </div>

        {/* 92 Quartiers */}
        <div className="md:col-span-4 bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between shadow-sm">
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-3">92 Quartiers</span>
            <div className="h-9 w-full flex rounded overflow-hidden shadow-inner text-white font-bold text-xs">
              <div className="h-full bg-red-700 flex items-center justify-center border-r border-red-800/20" style={{ width: '29.3%' }}>27</div>
              <div className="h-full bg-amber-600 flex items-center justify-center" style={{ width: '70.7%' }}>65</div>
            </div>
            <div className="flex items-center justify-between text-xs font-medium text-slate-700 mt-3 pt-2">
              <div className="flex items-center gap-1.5"><span className="w-3 h-3 bg-red-700 rounded-sm"></span><span>Élevé <strong className="font-bold text-slate-900">27</strong></span></div>
              <div className="flex items-center gap-1.5"><span className="w-3 h-3 bg-amber-600 rounded-sm"></span><span>Modéré <strong className="font-bold text-slate-900">65</strong></span></div>
              <div className="flex items-center gap-1.5 text-slate-400"><span className="w-3 h-3 bg-slate-200 rounded-sm"></span><span>Faible <strong className="font-bold text-slate-500">0</strong></span></div>
            </div>
            <div className="mt-5 flex items-center justify-center gap-1 text-red-700">
              <svg className="w-5 h-5 fill-current" viewBox="0 0 20 20"><path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" /></svg>
              <svg className="w-5 h-5 fill-current" viewBox="0 0 20 20"><path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" /></svg>
              <svg className="w-5 h-5 fill-current" viewBox="0 0 20 20"><path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" /></svg>
              <svg className="w-5 h-5 text-amber-600 fill-current" viewBox="0 0 20 20"><path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" /></svg>
              <svg className="w-5 h-5 text-amber-600 fill-current" viewBox="0 0 20 20"><path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" /></svg>
              <svg className="w-5 h-5 text-amber-600 fill-current" viewBox="0 0 20 20"><path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" /></svg>
              <svg className="w-5 h-5 text-amber-600 fill-current" viewBox="0 0 20 20"><path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" /></svg>
              <svg className="w-5 h-5 text-amber-600 fill-current" viewBox="0 0 20 20"><path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" /></svg>
              <svg className="w-5 h-5 text-amber-600 fill-current" viewBox="0 0 20 20"><path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" /></svg>
              <svg className="w-5 h-5 text-amber-600 fill-current" viewBox="0 0 20 20"><path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" /></svg>
            </div>
          </div>
          <div className="text-[11px] text-slate-500 mt-2 text-center">part des quartiers en modéré ou élevé, sur 10</div>
        </div>

        {/* Conditions */}
        <div className="md:col-span-4 bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between shadow-sm">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-3">Conditions retenues</span>
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-slate-50 border border-slate-100 rounded-lg p-2.5">
              <div className="w-6 h-6 rounded bg-red-100 flex items-center justify-center text-red-600 mb-2">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 14l-7 7m0 0l-7-7m7 7V3" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" /></svg>
              </div>
              <div><span className="text-lg font-bold text-slate-900 block leading-tight">30,8 <span className="text-xs font-normal text-slate-600">mm</span></span><span className="text-[10px] text-slate-500 mt-1 block">pluie max 2j</span></div>
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-lg p-2.5">
              <div className="w-6 h-6 rounded bg-amber-100 flex items-center justify-center text-amber-700 mb-2">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" /></svg>
              </div>
              <div><span className="text-lg font-bold text-slate-900 block leading-tight">1,11 <span className="text-xs font-normal text-slate-600">m</span></span><span className="text-[10px] text-slate-500 mt-1 block">marée haute</span></div>
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-lg p-2.5">
              <div className="w-6 h-6 rounded bg-red-100 flex items-center justify-center text-red-600 mb-2">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" /></svg>
              </div>
              <div><span className="text-lg font-bold text-slate-900 block leading-tight">163 <span className="text-xs font-normal text-slate-600">mm</span></span><span className="text-[10px] text-slate-500 mt-1 block">pluie 5j avant</span></div>
            </div>
          </div>
          <div className="h-4"></div>
        </div>
      </section>

      {/* Carte & Quartiers */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm flex flex-col">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <span className="font-bold text-slate-900 text-sm">Niveau par quartier</span>
            <span className="text-xs text-slate-500">Jour de l'épisode • 11/09/2026</span>
          </div>
          <div className="relative flex-1 min-h-[460px] bg-[#3f4e34] overflow-hidden flex items-center justify-center">
            <div className="absolute top-4 left-4 z-10 flex flex-col bg-white border border-slate-300 rounded shadow-sm text-sm">
              <button className="w-7 h-7 flex items-center justify-center font-bold text-slate-700 hover:bg-slate-50 border-b border-slate-200">+</button>
              <button className="w-7 h-7 flex items-center justify-center font-bold text-slate-700 hover:bg-slate-50">-</button>
            </div>
            <svg className="w-full h-full max-h-[440px] p-6 drop-shadow" viewBox="0 0 600 450">
              <path d="M 0,220 C 120,200 150,230 220,180 C 270,140 280,70 290,0 L 0,0 Z" fill="#2d3725" opacity="0.6" />
              <path d="M 170,240 C 210,210 240,260 260,340 C 270,390 250,450 250,450 L 0,450 L 0,270 Z" fill="#2d3725" opacity="0.6" />
              <path d="M 290,0 Q 280,100 230,170 T 260,340 Q 270,410 240,450" fill="none" opacity="0.5" stroke="#60a5fa" strokeWidth="2.5" />
              <polygon fill="#b91c1c" points="270,170 330,150 360,190 320,220 250,190" stroke="#f1f5f9" strokeWidth="1.5" />
              <polygon fill="#dc2626" points="330,150 400,140 430,180 360,190" stroke="#f1f5f9" strokeWidth="1.5" />
              <polygon fill="#d97706" points="400,140 470,160 480,210 430,180" stroke="#f1f5f9" strokeWidth="1.5" />
              <polygon fill="#b91c1c" points="250,190 320,220 310,270 240,240" stroke="#f1f5f9" strokeWidth="1.5" />
              <polygon fill="#b91c1c" points="320,220 360,190 410,240 370,270 310,270" stroke="#f1f5f9" strokeWidth="1.5" />
              <polygon fill="#d97706" points="360,190 430,180 460,230 410,240" stroke="#f1f5f9" strokeWidth="1.5" />
              <polygon fill="#d97706" points="430,180 480,210 520,230 460,230" stroke="#f1f5f9" strokeWidth="1.5" />
              <polygon fill="#d97706" points="190,190 250,190 240,240 180,230" stroke="#f1f5f9" strokeWidth="1.5" />
              <polygon fill="#b91c1c" points="240,240 310,270 280,310 220,280" stroke="#f1f5f9" strokeWidth="1.5" />
              <polygon fill="#991b1b" points="310,270 370,270 360,330 280,310" stroke="#f1f5f9" strokeWidth="1.5" />
              <polygon fill="#d97706" points="370,270 410,240 460,290 420,330 360,330" stroke="#f1f5f9" strokeWidth="1.5" />
              <polygon fill="#b91c1c" points="280,310 360,330 350,390 290,370" stroke="#f1f5f9" strokeWidth="1.5" />
              <polygon fill="#991b1b" points="360,330 420,330 430,400 350,390" stroke="#f1f5f9" strokeWidth="1.5" />
              <polygon fill="#b91c1c" points="420,330 480,320 490,380 430,400" stroke="#f1f5f9" strokeWidth="1.5" />
              <polygon fill="#d97706" points="460,230 530,240 520,310 460,290" stroke="#f1f5f9" strokeWidth="1.5" />
              <polygon fill="#d97706" points="460,290 520,310 500,370 480,320" stroke="#f1f5f9" strokeWidth="1.5" />
              <polygon fill="#d97706" points="480,320 550,340 540,410 490,380" stroke="#f1f5f9" strokeWidth="1.5" />
              <polygon fill="#b91c1c" points="290,370 350,390 340,430 280,420" stroke="#f1f5f9" strokeWidth="1.5" />
              <polygon fill="#b91c1c" points="350,390 430,400 420,440 340,430" stroke="#f1f5f9" strokeWidth="1.5" />
            </svg>
            <div className="absolute bottom-2 right-2 bg-white/90 text-[10px] text-slate-600 px-2 py-0.5 rounded shadow-sm">Imagerie © Esri, Maxar</div>
          </div>
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between text-xs text-slate-600 gap-3">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-slate-200 border border-slate-300 rounded-sm"></span> Faible</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-amber-600 rounded-sm"></span> Modéré</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-red-700 rounded-sm"></span> Élevé</span>
            </div>
            <div className="text-[11px] text-slate-500">Couleur, motif et libellé : le niveau ne repose jamais sur la couleur seule.</div>
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm flex-1">
            <div className="flex items-center justify-between mb-3">
              <span className="font-bold text-slate-900 text-sm">Quartiers les plus exposés</span>
              <a className="text-xs text-[#0F58B6] hover:underline font-medium" href="#">Tous (92)</a>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { nom: 'Bonamoussadi', proba: '0,78' }, { nom: 'Vallée Bessengué', proba: '0,77' },
                { nom: 'Bonadouma', proba: '0,77' }, { nom: 'Makepe II Bonamoussadi', proba: '0,76' },
                { nom: 'Yassa', proba: '0,75' }, { nom: 'Ndogpassi III', proba: '0,74' },
                { nom: 'Makepe II Yonyong', proba: '0,67' }, { nom: 'Bonamoussongo', proba: '0,67' },
                { nom: 'KM 6', proba: '0,66' }, { nom: 'New Bell', proba: '0,63' },
                { nom: 'Babylone', proba: '0,61' }, { nom: 'Mabanda', proba: '0,60' }
              ].map((q) => (
                <div key={q.nom} className="p-2 rounded border border-red-200 bg-red-50/70">
                  <span className="font-bold text-slate-800 block truncate">{q.nom}</span>
                  <span className="text-[11px] text-red-700 font-medium">Élevé • {q.proba}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <span className="font-bold text-slate-900 text-sm">Pourquoi ce niveau</span>
              <span className="text-[11px] text-slate-500">par rapport à un jour moyen</span>
            </div>
            <div className="space-y-4 text-xs">
              <div className="space-y-1">
                <div className="flex items-center justify-between font-medium">
                  <div className="flex items-center gap-2"><span className="w-5 h-5 rounded bg-red-100 text-red-600 flex items-center justify-center text-[10px]">☔</span><span className="text-slate-800">Pluie sur 2 jours</span></div>
                  <span className="text-red-600 font-bold">↑</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden"><div className="bg-red-600 h-1.5 rounded-full" style={{ width: '78%' }}></div></div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between font-medium">
                  <div className="flex items-center gap-2"><span className="w-5 h-5 rounded bg-amber-100 text-amber-700 flex items-center justify-center text-[10px]">≈</span><span className="text-slate-800">Marée haute</span></div>
                  <span className="text-red-600 font-bold">↑</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden"><div className="bg-amber-600 h-1.5 rounded-full" style={{ width: '60%' }}></div></div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between font-medium">
                  <div className="flex items-center gap-2"><span className="w-5 h-5 rounded bg-red-100 text-red-600 flex items-center justify-center text-[10px]">💧</span><span className="text-slate-800">Pluie des 5 jours avant</span></div>
                  <span className="text-red-600 font-bold">↑</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden"><div className="bg-red-700 h-1.5 rounded-full" style={{ width: '92%' }}></div></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Histogramme */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-slate-900 text-sm">Pluie observée autour de l'épisode</h2>
          <span className="text-xs text-slate-500">IMERG, cumul journalier de la case la plus arrosée</span>
        </div>
        <div className="relative h-44 w-full flex items-end justify-between gap-3 pt-6 pb-2 px-4 border-b border-slate-200">
          {[
            { d: '03/09', v: 1, h: 4 }, { d: '04/09', v: 3, h: 6 }, { d: '05/09', v: 16, h: 18 },
            { d: '06/09', v: 118, h: 120, peak: true }, { d: '07/09', v: 1, h: 4 }, { d: '08/09', v: 20, h: 22 },
            { d: '09/09', v: 9, h: 12 }, { d: '10/09', v: 26, h: 30 }, { d: '11/09', v: 31, h: 38, episode: true },
            { d: '12/09', v: 9, h: 12 }
          ].map((item, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-1 group">
              <span className={`text-[11px] ${item.peak || item.episode ? 'font-bold text-slate-900 text-xs' : 'font-semibold text-slate-600'}`}>{item.v}</span>
              <div className={`w-full rounded-t ${item.episode ? 'bg-red-700 shadow' : 'bg-blue-900'}`} style={{ height: `${item.h}px` }}></div>
              <span className={`text-[11px] mt-2 ${item.episode ? 'font-bold text-slate-900' : 'text-slate-500'}`}>{item.d}</span>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-slate-500 mt-2">Barre foncée : jour de l'épisode documenté. Le niveau annoncé pour la ville la veille et le jour même figure dans les onglets ci-dessus.</p>
      </section>

      {/* Alerte & Méthode */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="font-bold text-slate-900 text-sm">Alerte simulée</span>
              <span className="text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">Aucun message n'est envoyé</span>
            </div>
            <div className="border border-slate-200 rounded-md p-3.5 bg-slate-50 text-xs text-slate-800 leading-relaxed mb-4 shadow-sm">
              <span className="font-bold text-slate-900">floodProject</span> • Bonamoussadi : risque <strong className="text-red-700 font-bold">ÉLEVÉ</strong> d'inondation le 11/09/2026. Évitez les bas-fonds et les passages sur les cours d'eau. Prévision expérimentale, suivez les consignes officielles.
            </div>
          </div>
          <div>
            <label className="text-[10px] uppercase font-bold text-slate-500 block mb-1">Quartier</label>
            <select className="w-full text-xs font-medium border border-slate-200 rounded-md py-1.5 px-3 bg-white text-slate-800">
              <option>Bonamoussadi</option><option>Vallée Bessengué</option><option>Bonadouma</option>
            </select>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="font-bold text-slate-900 text-sm">Méthode</span>
              <span className="text-[11px] font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">prev-20261114</span>
            </div>
            <div className="py-3 px-2 flex items-center justify-between text-xs">
              <div className="space-y-1.5 text-center font-medium">
                <div className="bg-blue-100 text-blue-900 rounded-full px-3 py-1 text-[11px]">PLUIE 2 J</div>
                <div className="bg-blue-100 text-blue-900 rounded-full px-3 py-1 text-[11px]">MARÉE</div>
                <div className="bg-blue-100 text-blue-900 rounded-full px-3 py-1 text-[11px]">PLUIE 5 J</div>
              </div>
              <div className="text-blue-900 font-bold text-lg px-2">)</div>
              <div className="bg-blue-800 text-white font-bold rounded-lg px-3 py-2.5 text-center text-[11px] tracking-wider leading-tight">RÉGRESSION<br/>LOGISTIQUE</div>
              <div className="text-slate-400 font-bold text-sm">×</div>
              <div className="text-center">
                <span className="text-[10px] font-bold text-slate-500 block mb-1">QUARTIER</span>
                <div className="space-y-1">
                  <div className="w-10 h-3 bg-red-700 rounded-sm"></div>
                  <div className="w-10 h-3 bg-amber-500 rounded-sm"></div>
                  <div className="w-10 h-3 bg-slate-300 rounded-sm"></div>
                </div>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 border-t border-slate-100 pt-3 mt-2 text-xs">
            <div className="border-r border-slate-100 pr-2"><span className="text-[#0F58B6] block mb-1">🕒</span><span className="font-bold text-slate-900 text-sm block">2015-26</span><span className="text-[10px] text-slate-500 leading-tight block">pluie IMERG</span></div>
            <div className="border-r border-slate-100 pr-2"><span className="text-[#0F58B6] block mb-1">✓</span><span className="font-bold text-slate-900 text-sm block">6 / 9</span><span className="text-[10px] text-slate-500 leading-tight block">épisodes vus</span></div>
            <div><span className="text-[#0F58B6] block mb-1">⚲</span><span className="font-bold text-slate-900 text-sm block">× 1,26</span><span className="text-[10px] text-slate-500 leading-tight block">correction pluie</span></div>
          </div>
          <div className="mt-3"><a className="text-xs text-[#0F58B6] font-medium hover:underline" href="#">Méthode complète</a></div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto px-8 py-4 bg-white border-t border-slate-200 text-[11px] text-slate-500">
        Prévisions : Open-Meteo Forecast et Marine (CC BY 4.0). Pluie observée : NASA GPM IMERG Late Run V07. Marée reconstruite par analyse harmonique. Modèles floodProject prev-20261114 et rl-20261114. Fond de carte © Esri.
      </footer>
    </div>
  )
}