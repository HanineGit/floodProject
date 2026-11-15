import { useState, useEffect } from 'react'

const SOURCES = [
  { code: 'D01', nom: 'NISAR L2 GCOV', desc: 'Radar bande L 2026', licence: 'Données ouvertes NASA', icon: 'M13 2L3 14h9l-1 8 10-12h-9l1-8z' },
  { code: 'D02', nom: 'OPERA DSWx-S1', desc: "Cartes d'eau de surface", licence: 'Données ouvertes NASA', icon: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4' },
  { code: 'D03', nom: 'OPERA RTC-S1', desc: 'Images radar avant / après', licence: 'NASA et Copernicus', icon: 'M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 00-9.78 2.096A4.001 4.001 0 003 15z' },
  { code: 'D04', nom: 'GPM IMERG V07', desc: 'Pluie journalière 2015-2026', licence: 'Données ouvertes NASA', icon: 'M19 14l-7 7m0 0l-7-7m7 7V3' },
  { code: 'D05', nom: 'NASA POWER', desc: 'Climatologie de la pluie', licence: 'Données ouvertes NASA', icon: 'M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 00-9.78 2.096A4.001 4.001 0 003 15z' },
  { code: 'D06', nom: 'Copernicus DEM GLO-30', desc: 'Relief', licence: 'Licence Copernicus', icon: 'M7 11l5-5m0 0l5 5m-5-5v12' },
  { code: 'D07', nom: 'HAND GLO-30', desc: 'Hauteur au-dessus du drainage', licence: 'Données ouvertes ASF', icon: 'M13 17h8m0 0V9m0 8l-8-8-4 4-6-6' },
  { code: 'D08', nom: 'Global Mangrove Watch v3', desc: 'Perte de mangroves', licence: 'CC BY 4.0', icon: 'M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z' },
  { code: 'D09', nom: 'WorldPop 2025', desc: 'Population', licence: 'CC BY 4.0', icon: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z' },
  { code: 'D10', nom: 'OpenStreetMap', desc: "Quartiers, cours d'eau, drains", licence: 'ODbL', icon: 'M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7' },
  { code: 'D11', nom: 'Open-Meteo Forecast', desc: 'Pluie prévue', licence: 'CC BY 4.0', icon: 'M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 00-9.78 2.096A4.001 4.001 0 003 15z' },
  { code: 'D12', nom: 'Open-Meteo Marine', desc: 'Niveau de la mer et marée', licence: 'CC BY 4.0', icon: 'M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M14 4l-2-1-2 1M4 7l2-1M4 7l2 1M4 7v2.5M12 21l-2-1m2 1l2-1m-2 1v-2.5M6 18l-2-1v2.5M18 18l2-1v2.5' },
  { code: 'D13', nom: 'Sea Level Projection Tool (AR6)', desc: 'Montée de la mer 2030-2100', licence: 'Données ouvertes NASA', icon: 'M13 7h8m0 0v8m0-8l-8 8-4-4-6 6' },
  { code: 'D14', nom: "Références d'impact", desc: 'Quartiers touchés, 9 épisodes', licence: 'Citation des sources', icon: 'M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z' },
  { code: 'D15', nom: 'ESA WorldCover 2021', desc: 'Occupation du sol', licence: 'CC BY 4.0', icon: 'M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z' },
  { code: 'D16', nom: 'Copernicus EMS', desc: 'Cartes officielles de crue', licence: 'Copernicus, avec attribution', icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' },
]

const VALIDATION_AUC = [
  { date: '20/06/2015', val: 0.94 }, { date: '28/08/2015', val: 0.86 }, { date: '01/11/2015', val: 0.79 },
  { date: '21/08/2020', val: 0.79 }, { date: '16/09/2021', val: 0.68 }, { date: '23/04/2022', val: 0.85 },
  { date: '19/05/2026', val: 0.86 }, { date: '11/09/2026', val: 0.60 }, { date: '13/09/2026', val: 0.92 }
]

const VALIDATION_RANG = [
  { date: '20/06/2015', val: 73 }, { date: '28/08/2015', val: 91 }, { date: '01/11/2015', val: 92 },
  { date: '21/08/2020', val: 73 }, { date: '16/09/2021', val: 75 }, { date: '23/04/2022', val: 73 },
  { date: '19/05/2026', val: 86 }, { date: '11/09/2026', val: 98 }, { date: '13/09/2026', val: 54 }
]

export default function Methode() {
  const [activeSection, setActiveSection] = useState('deux-zones')

  useEffect(() => {
    const handleScroll = () => {
      const sections = ['deux-zones', 'chaine-traitement', 'modeles', 'validation', 'sources', 'limites']
      let current = ''
      sections.forEach(id => {
        const el = document.getElementById(id)
        if (el && window.scrollY >= el.offsetTop - 150) current = id
      })
      setActiveSection(current)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <div className="space-y-8 p-6 max-w-[1520px] mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <span className="text-[11px] font-bold tracking-widest text-[#0F58B6] uppercase">RÉFÉRENCE</span>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight mt-0.5">Méthode et données</h1>
          <p className="text-sm text-slate-600 mt-1 max-w-3xl">Toutes les données utilisées sont ouvertes. Chaque fichier est enregistré avec sa source, sa date d'acquisition et son empreinte SHA-256.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Nav interne */}
        <nav className="hidden lg:block lg:col-span-2 sticky top-20 text-xs space-y-1">
          {[
            { id: 'deux-zones', label: 'Deux zones' },
            { id: 'chaine-traitement', label: 'Chaîne de traitement' },
            { id: 'modeles', label: 'Modèles' },
            { id: 'validation', label: 'Validation' },
            { id: 'sources', label: 'Sources et licences' },
            { id: 'limites', label: 'Limites' },
          ].map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className={`block px-3 py-1.5 rounded-md transition ${
                activeSection === item.id ? 'font-semibold text-[#0F58B6] bg-blue-50 border-l-2 border-[#0F58B6]' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Contenu */}
        <div className="lg:col-span-10 space-y-10">
          
          {/* Section 1 : Deux zones */}
          <section id="deux-zones" className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs scroll-mt-20">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 pb-3 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">Pourquoi deux zones d'étude</h2>
              <span className="text-xs text-slate-400 italic">hauteur d'eau dans le temps · passages du satellite radar</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-slate-50/80 rounded-lg p-4 border border-slate-100 flex flex-col justify-between">
                <div className="relative w-full h-44 bg-white rounded border border-slate-200/80 overflow-hidden p-2">
                  <svg className="w-full h-full" viewBox="0 0 360 160" preserveAspectRatio="none">
                    <line stroke="#E2E8F0" strokeWidth="1.5" x1="20" x2="340" y1="130" y2="130" />
                    <line stroke="#93C5FD" strokeDasharray="3,3" strokeWidth="1.5" x1="80" x2="80" y1="20" y2="130" />
                    <line stroke="#93C5FD" strokeDasharray="3,3" strokeWidth="1.5" x1="240" x2="240" y1="20" y2="130" />
                    <text fill="#64748B" fontSize="8" fontWeight="600" textAnchor="middle" x="80" y="26">PASSAGE</text>
                    <text fill="#64748B" fontSize="8" fontWeight="600" textAnchor="middle" x="240" y="26">PASSAGE</text>
                    <path d="M 20 130 L 140 130 Q 155 130 165 40 Q 170 30 175 40 Q 185 130 200 130 L 340 130" fill="none" stroke="#0F58B6" strokeWidth="2" />
                    <path d="M 140 130 Q 155 130 165 40 Q 170 30 175 40 Q 185 130 200 130 Z" fill="#0F58B6" fillOpacity="0.12" />
                    <text fill="#0F58B6" fontSize="9" fontWeight="bold" textAnchor="middle" x="170" y="22">QUELQUES HEURES</text>
                    <line stroke="#0F58B6" strokeWidth="1" x1="150" x2="190" y1="28" y2="28" />
                  </svg>
                </div>
                <div className="flex justify-between items-center mt-3 text-xs">
                  <span className="font-bold text-slate-800 tracking-wide uppercase">DOUALA · CRUE ÉCLAIR</span>
                  <span className="text-rose-600 font-semibold tracking-wider text-[11px] uppercase">LE RADAR LA MANQUE</span>
                </div>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">On explique et on prévoit : exposition des quartiers, pluie et marée.</p>
              </div>
              
              <div className="bg-slate-50/80 rounded-lg p-4 border border-slate-100 flex flex-col justify-between">
                <div className="relative w-full h-44 bg-white rounded border border-slate-200/80 overflow-hidden p-2">
                  <svg className="w-full h-full" viewBox="0 0 360 160" preserveAspectRatio="none">
                    <line stroke="#E2E8F0" strokeWidth="1.5" x1="20" x2="340" y1="130" y2="130" />
                    <line stroke="#93C5FD" strokeDasharray="3,3" strokeWidth="1.5" x1="60" x2="60" y1="20" y2="130" />
                    <line stroke="#93C5FD" strokeDasharray="3,3" strokeWidth="1.5" x1="140" x2="140" y1="20" y2="130" />
                    <line stroke="#93C5FD" strokeDasharray="3,3" strokeWidth="1.5" x1="220" x2="220" y1="20" y2="130" />
                    <line stroke="#93C5FD" strokeDasharray="3,3" strokeWidth="1.5" x1="300" x2="300" y1="20" y2="130" />
                    <path d="M 20 130 C 70 130 90 40 180 40 C 270 40 290 130 340 130" fill="none" stroke="#0F58B6" strokeWidth="2" />
                    <path d="M 20 130 C 70 130 90 40 180 40 C 270 40 290 130 340 130 Z" fill="#0F58B6" fillOpacity="0.12" />
                    <text fill="#0F58B6" fontSize="9" fontWeight="bold" textAnchor="middle" x="180" y="26">PLUSIEURS SEMAINES</text>
                    <line stroke="#0F58B6" strokeWidth="1" x1="145" x2="215" y1="32" y2="32" />
                  </svg>
                </div>
                <div className="flex justify-between items-center mt-3 text-xs">
                  <span className="font-bold text-slate-800 tracking-wide uppercase">LOGONE · CRUE LENTE</span>
                  <span className="text-emerald-700 font-semibold tracking-wider text-[11px] uppercase">LE RADAR LA VOIT</span>
                </div>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">On constate et on valide : avant / après radar, comparé à Copernicus EMS.</p>
              </div>
            </div>
          </section>

          {/* Section 2 : Chaîne de traitement */}
          <section id="chaine-traitement" className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs scroll-mt-20">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 pb-3 border-b border-slate-100 gap-3">
              <h2 className="text-base font-bold text-slate-900">Chaîne de traitement</h2>
              <div className="bg-slate-100 border border-slate-200 text-slate-600 px-3 py-1 rounded text-xs font-mono">python -m pipeline [--zone yagoua] &lt;étape&gt;</div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
              {[
                { n: '01', t: 'ingest', l: 'Collecte', d: 'Téléchargement HTTPS, catalogue avec source, date et SHA-256.' },
                { n: '02', t: 'preprocess', l: 'Grille 30 m', d: 'Reprojection de toutes les couches sur une grille commune.' },
                { n: '03', t: 'detect', l: 'Détection', d: "Lee, Otsu, log-rapport, OPERA DSWx, masques d'eau habituelle." },
                { n: '04', t: 'validate', l: 'Validation', d: 'Comparaison pixel à pixel avec Copernicus EMS.' },
                { n: '05', t: 'aggregate', l: 'Quartiers', d: "Indicateurs et modèle d'exposition par quartier." },
                { n: '06', t: 'forecast', l: 'Prévision', d: 'Déclenchement pluie et marée, puis niveau par quartier.' },
                { n: '07', t: 'export', l: 'Publication', d: 'Fichiers du contrat de données, chargés en base PostGIS.' }
              ].map((s) => (
                <div key={s.n} className="flex flex-col border-t-2 border-blue-600 pt-3">
                  <div className="w-8 h-8 rounded-md bg-blue-50 text-blue-600 flex items-center justify-center mb-2 font-bold text-xs">{s.n}</div>
                  <span className="text-[11px] text-slate-400 font-mono">{s.t}</span>
                  <span className="text-xs font-bold text-slate-800 mb-1">{s.l}</span>
                  <p className="text-[11px] text-slate-500 leading-snug">{s.d}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Section 3 : Modèles */}
          <section id="modeles" className="scroll-mt-20">
            <h2 className="sr-only">Modèles</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold text-slate-900">Détection radar</h3>
                    <span className="px-2 py-0.5 text-[10px] font-semibold bg-emerald-100 text-emerald-800 rounded">FUSION</span>
                  </div>
                  <div className="flex items-center gap-3 my-4">
                    <div className="w-12 h-12 rounded-full border-2 border-blue-600/30 flex items-center justify-center text-blue-600"><span className="font-bold">F1</span></div>
                    <div><span className="text-2xl font-bold text-slate-900 tracking-tight">0,64</span><span className="text-xs text-slate-500 block">F1 en octobre 2024</span></div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-3 border-t border-slate-100">
                  {['Filtre de Lee 5×5', "Seuil d'Otsu", 'Log-rapport -3 dB', 'HAND < 15 m', '≥ 0,5 ha'].map(t => <span key={t} className="px-2 py-1 bg-slate-100 text-slate-600 text-[11px] rounded">{t}</span>)}
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold text-slate-900">Exposition des quartiers</h3>
                    <span className="px-2 py-0.5 text-[10px] font-mono bg-emerald-100 text-emerald-800 rounded">rl-20261114</span>
                  </div>
                  <div className="flex items-center gap-3 my-4">
                    <div className="w-12 h-12 rounded-full border-2 border-blue-600/30 flex items-center justify-center text-blue-600"><span className="font-bold">AUC</span></div>
                    <div><span className="text-2xl font-bold text-slate-900 tracking-tight">0,81</span><span className="text-xs text-slate-500 block">AUC sur épisodes non vus</span></div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-3 border-t border-slate-100">
                  {['Régression logistique', '11 variables', '828 exemples', '0,73 arrondissement caché'].map(t => <span key={t} className="px-2 py-1 bg-slate-100 text-slate-600 text-[11px] rounded">{t}</span>)}
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold text-slate-900">Prévision 72 h</h3>
                    <span className="px-2 py-0.5 text-[10px] font-mono bg-emerald-100 text-emerald-800 rounded">prev-20261114</span>
                  </div>
                  <div className="flex items-center gap-3 my-4">
                    <div className="w-12 h-12 rounded-full border-2 border-blue-600/30 flex items-center justify-center text-blue-600"><span className="font-bold">%</span></div>
                    <div><span className="text-2xl font-bold text-slate-900 tracking-tight">79%</span><span className="text-xs text-slate-500 block">rang moyen du jour d'inondation</span></div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-3 border-t border-slate-100">
                  {['Pluie 2 j', 'Marée', 'Pluie 5 j avant', '6 / 9 en modéré', '1353 jours'].map(t => <span key={t} className="px-2 py-1 bg-slate-100 text-slate-600 text-[11px] rounded">{t}</span>)}
                </div>
              </div>
            </div>
          </section>

          {/* Section 4 : Validation */}
          <section id="validation" className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs scroll-mt-20 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">Validation</h2>
              <span className="text-xs text-slate-400 italic">chaque épisode est prédit par un modèle qui ne l'a pas vu</span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h3 className="text-xs font-bold text-slate-800 mb-3">Exposition des quartiers : AUC par épisode caché</h3>
                <div className="space-y-2 text-xs">
                  {VALIDATION_AUC.map((row) => (
                    <div key={row.date} className="flex items-center gap-3">
                      <span className="font-mono text-slate-500 w-20 text-[11px] bg-slate-100 px-1 py-0.5 rounded">{row.date}</span>
                      <div className="flex-1 relative h-3 bg-slate-100 rounded-sm overflow-hidden">
                        <div className="absolute left-1/2 top-0 bottom-0 w-[1px] bg-slate-300 z-10"></div>
                        <div className="h-full bg-[#0F58B6] rounded-sm" style={{ width: `${row.val * 100}%` }}></div>
                      </div>
                      <span className="font-mono text-slate-700 font-semibold w-8 text-right text-[11px]">{row.val.toFixed(2).replace('.', ',')}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 text-[11px] text-slate-400">Trait vertical : 0,5, niveau du hasard.</div>
              </div>

              <div>
                <h3 className="text-xs font-bold text-slate-800 mb-3">Prévision : rang du jour d'inondation dans sa saison</h3>
                <div className="space-y-2 text-xs">
                  {VALIDATION_RANG.map((row) => (
                    <div key={row.date} className="flex items-center gap-3">
                      <span className="font-mono text-slate-500 w-20 text-[11px] bg-slate-100 px-1 py-0.5 rounded">{row.date}</span>
                      <div className="flex-1 relative h-3 bg-slate-100 rounded-sm overflow-hidden">
                        <div className="absolute left-[70%] top-0 bottom-0 w-[1px] bg-slate-300 z-10"></div>
                        <div className="h-full bg-[#0F58B6] rounded-sm" style={{ width: `${row.val}%` }}></div>
                      </div>
                      <span className="font-mono text-slate-700 font-semibold w-8 text-right text-[11px]">{row.val} %</span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 text-[11px] text-slate-400">Trait vertical : 70 %. Un rang de 90 % signifie que le jour était plus à risque que 90 % des jours de la saison.</div>
              </div>
            </div>

            <div className="pt-6 border-t border-slate-100">
              <h3 className="text-xs font-bold text-slate-800 mb-4">Détection radar à Yagoua, face à Copernicus EMS</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-slate-50 rounded-lg p-4 border border-slate-200/70 flex items-center justify-between">
                  <div><h4 className="text-xs font-bold text-slate-900">Octobre 2024</h4><span className="text-[11px] font-mono text-slate-500">EMSR772 · F1 0,64</span></div>
                  <div className="flex items-center gap-6">
                    <div className="flex flex-col items-center">
                      <div className="relative w-12 h-12"><svg className="w-full h-full -rotate-90" viewBox="0 0 36 36"><circle cx="18" cy="18" fill="none" r="14" stroke="#E2E8F0" strokeWidth="3" /><circle cx="18" cy="18" fill="none" r="14" stroke="#0F58B6" strokeDasharray="88" strokeDashoffset="22" strokeLinecap="round" strokeWidth="3" /></svg><div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-slate-800">75%</div></div>
                      <span className="text-[9px] uppercase tracking-wider font-semibold text-slate-400 mt-1">Précision</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="relative w-12 h-12"><svg className="w-full h-full -rotate-90" viewBox="0 0 36 36"><circle cx="18" cy="18" fill="none" r="14" stroke="#E2E8F0" strokeWidth="3" /><circle cx="18" cy="18" fill="none" r="14" stroke="#0F58B6" strokeDasharray="88" strokeDashoffset="38.7" strokeLinecap="round" strokeWidth="3" /></svg><div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-slate-800">56%</div></div>
                      <span className="text-[9px] uppercase tracking-wider font-semibold text-slate-400 mt-1">Rappel</span>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 rounded-lg p-4 border border-slate-200/70 flex items-center justify-between">
                  <div><h4 className="text-xs font-bold text-slate-900">Novembre 2024</h4><span className="text-[11px] font-mono text-slate-500">EMSR779 · F1 0,31</span></div>
                  <div className="flex items-center gap-6">
                    <div className="flex flex-col items-center">
                      <div className="relative w-12 h-12"><svg className="w-full h-full -rotate-90" viewBox="0 0 36 36"><circle cx="18" cy="18" fill="none" r="14" stroke="#E2E8F0" strokeWidth="3" /><circle cx="18" cy="18" fill="none" r="14" stroke="#0F58B6" strokeDasharray="88" strokeDashoffset="53.6" strokeLinecap="round" strokeWidth="3" /></svg><div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-slate-800">39%</div></div>
                      <span className="text-[9px] uppercase tracking-wider font-semibold text-slate-400 mt-1">Précision</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="relative w-12 h-12"><svg className="w-full h-full -rotate-90" viewBox="0 0 36 36"><circle cx="18" cy="18" fill="none" r="14" stroke="#E2E8F0" strokeWidth="3" /><circle cx="18" cy="18" fill="none" r="14" stroke="#0F58B6" strokeDasharray="88" strokeDashoffset="65" strokeLinecap="round" strokeWidth="3" /></svg><div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-slate-800">26%</div></div>
                      <span className="text-[9px] uppercase tracking-wider font-semibold text-slate-400 mt-1">Rappel</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Section 5 : Sources et licences */}
          <section id="sources" className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs scroll-mt-20">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 pb-3 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">Sources et licences</h2>
              <span className="text-xs text-slate-500 font-medium">16 jeux de données</span>
            </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {SOURCES.map((s) => (
                <div key={s.code} className="p-3.5 bg-slate-50 hover:bg-white rounded-lg border border-slate-200 hover:border-blue-400 hover:shadow-sm transition flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="w-7 h-7 rounded bg-blue-100 text-blue-700 flex items-center justify-center text-xs">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path d={s.icon} strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                        </svg>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 font-semibold">{s.code}</span>
                    </div>
                    <h4 className="text-xs font-bold text-slate-800 leading-snug">{s.nom}</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">{s.desc}</p>
                  </div>
                  <div className="mt-3 pt-2 border-t border-slate-200/60">
                    <span className="inline-block px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[9px] text-slate-600">{s.licence}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Section 6 : Limites */}
          <section id="limites" className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs scroll-mt-20">
            <h2 className="text-base font-bold text-slate-900 mb-6 pb-3 border-b border-slate-100">Limites connues</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-start gap-3 p-3.5 bg-amber-50/50 rounded-lg border border-amber-200/60">
                <div className="p-1.5 bg-amber-100 text-amber-700 rounded flex-shrink-0 mt-0.5">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">Contours de quartier approchés (Voronoï à partir d'OpenStreetMap).</p>
              </div>

              <div className="flex items-start gap-3 p-3.5 bg-amber-50/50 rounded-lg border border-amber-200/60">
                <div className="p-1.5 bg-amber-100 text-amber-700 rounded flex-shrink-0 mt-0.5">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">Épisodes connus par la presse : un jour non rapporté compte comme sec.</p>
              </div>

              <div className="flex items-start gap-3 p-3.5 bg-amber-50/50 rounded-lg border border-amber-200/60">
                <div className="p-1.5 bg-amber-100 text-amber-700 rounded flex-shrink-0 mt-0.5">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 00-9.78 2.096A4.001 4.001 0 003 15z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">Pluie IMERG en cases d'environ 11 km : les orages localisés sont lissés.</p>
              </div>

              <div className="flex items-start gap-3 p-3.5 bg-amber-50/50 rounded-lg border border-amber-200/60">
                <div className="p-1.5 bg-amber-100 text-amber-700 rounded flex-shrink-0 mt-0.5">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">Le radar confond parfois l'eau avec des sols lisses ; l'eau habituelle est retirée.</p>
              </div>

              <div className="flex items-start gap-3 p-3.5 bg-amber-50/50 rounded-lg border border-amber-200/60 md:col-span-2">
                <div className="p-1.5 bg-amber-100 text-amber-700 rounded flex-shrink-0 mt-0.5">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">Prévision de pluie incertaine pour les orages : outil de vigilance.</p>
              </div>
            </div>
          </section>

        </div>
      </div>
    </div>
  )
}