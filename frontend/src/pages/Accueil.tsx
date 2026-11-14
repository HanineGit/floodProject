import { Link } from 'react-router-dom';

export default function Accueil() {
  return (
    <div className="space-y-6">
      {/* HERO */}
      <section className="relative rounded-lg overflow-hidden bg-[#0c1f38] text-white border border-[#16355b]">
        <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[380px]">
          <div className="lg:col-span-5 p-7 flex flex-col justify-between z-10 bg-gradient-to-r from-[#081a30] via-[#091e38]/95 to-transparent">
            <div>
              <div className="text-[11px] tracking-wider font-semibold text-slate-300 uppercase mb-2">Douala · Littoral, Cameroun</div>
              <h1 className="text-4xl font-bold tracking-tight leading-none mb-3">Douala<br/>sous l'eau</h1>
              <p className="text-[13px] text-slate-300 leading-relaxed max-w-sm mb-6">
                Voir les crues depuis l'espace, comprendre pourquoi certains quartiers sont touchés, anticiper les 72 prochaines heures.
              </p>
              <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-700/60">
                <div><div className="text-2xl font-bold">92</div><div className="text-[9px] uppercase text-slate-300 mt-1">Quartiers suivis</div></div>
                <div><div className="text-2xl font-bold">9</div><div className="text-[9px] uppercase text-slate-300 mt-1">Épisodes étudiés</div></div>
                <div><div className="text-2xl font-bold">0,81</div><div className="text-[9px] uppercase text-slate-300 mt-1">AUC du modèle</div></div>
              </div>
            </div>
            <div className="flex items-center gap-3 pt-6">
              <Link to="/quartiers" className="px-4 py-2 bg-[#0F58B6] hover:bg-[#0B4790] text-white text-xs font-semibold rounded">Explorer les quartiers</Link>
              <Link to="/prevision" className="px-4 py-2 bg-white text-[#081F3A] text-xs font-semibold rounded">Prévision 72 h</Link>
            </div>
          </div>
          <div className="lg:col-span-7 relative bg-[#13283c] overflow-hidden min-h-[300px]">
            <div className="absolute inset-0 flex items-center justify-center text-slate-500">[Carte satellite interactive]</div>
          </div>
        </div>
      </section>

      {/* VIGILANCE */}
      <section className="bg-white rounded-md border border-[#E2E7ED] p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
          <div className="border-r border-[#E2E7ED] pr-4">
            <div className="text-[10px] uppercase font-bold tracking-wider text-[#5E6E81]">Vigilance Douala</div>
            <div className="text-[12px] mt-0.5 font-medium">Émise le sam. 14/11 10:00</div>
            <Link to="/prevision" className="inline-block mt-2 text-[12px] font-semibold text-[#0F58B6] hover:underline">Détail par quartier →</Link>
          </div>
          {['+24 h · Dim. 15/11', '+48 h · Lun. 16/11', '+72 h · Mar. 17/11'].map((h, i) => (
            <div key={i} className="flex items-center gap-3.5 border-l border-[#E2E7ED] pl-4">
              <div className="w-10 h-10 rounded border border-[#C9D2DC] flex items-center justify-center bg-slate-50"></div>
              <div>
                <div className="text-[10px] font-mono uppercase text-[#5E6E81]">{h}</div>
                <div className="text-base font-bold text-[#0F1E2E]">FAIBLE</div>
                <div className="text-[11px] text-[#5E6E81] font-mono">pluie 5,5 mm · marée 0,67 m</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2 CARTES EXPLORATION */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <article className="bg-white rounded-md border border-[#E2E7ED] overflow-hidden h-60 relative">
          <div className="absolute inset-0 bg-[#162a1b] flex items-center justify-center text-slate-500">[Carte Douala]</div>
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 p-4 text-white flex items-end justify-between">
            <div>
              <h2 className="text-xl font-bold">Douala</h2>
              <p className="text-xs text-slate-200">Crues éclair : exposition des quartiers et prévision</p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold">27</div>
              <div className="text-[9px] uppercase text-slate-300">Quartiers en élevé</div>
            </div>
          </div>
        </article>
        <article className="bg-white rounded-md border border-[#E2E7ED] overflow-hidden h-60 relative">
          <div className="grid grid-cols-2 h-full">
            <div className="bg-[#424446] relative"><span className="absolute top-2 left-2 bg-black/75 text-white text-[9px] px-2 py-0.5 rounded">Sans crue</span></div>
            <div className="bg-[#555a5e] relative"><span className="absolute top-2 right-2 bg-[#0F58B6] text-white text-[9px] px-2 py-0.5 rounded">Crue</span></div>
          </div>
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 p-4 text-white flex items-end justify-between">
            <div>
              <h2 className="text-xl font-bold">Extrême-Nord · Logone</h2>
              <p className="text-xs text-slate-200">Crues lentes : observation radar avant / après</p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold">66 <span className="text-sm font-normal">km²</span></div>
              <div className="text-[9px] uppercase text-slate-300">Détectés · 75 % de précision</div>
            </div>
          </div>
        </article>
      </section>

      {/* 3 ÉTAPES */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { n: '01', t: 'CONSTATER', title: 'Le radar voit l\'eau à travers les nuages', desc: 'L\'eau calme renvoie peu d\'écho : elle apparaît noire sur l\'image, de jour comme de nuit.' },
          { n: '02', t: 'COMPRENDRE', title: 'Pourquoi ce quartier et pas un autre', desc: 'Cours d\'eau et drains, bâti construit dans les lits, densité de population, relief.' },
          { n: '03', t: 'PRÉVOIR', title: 'Les 72 prochaines heures, puis 2050', desc: 'Pluie prévue et marée, croisées avec l\'exposition de chaque quartier ; montée de la mer selon le GIEC.' },
        ].map((s, i) => (
          <div key={i} className="bg-white rounded-md border border-[#E2E7ED] p-5">
            <div className="text-[10px] font-mono font-semibold tracking-wider text-[#5E6E81] uppercase mb-3">{s.n} · {s.t}</div>
            <div className="h-32 bg-slate-50 rounded border border-[#E2E7ED] mb-4 flex items-center justify-center text-xs text-slate-400">[Schéma]</div>
            <h3 className="text-base font-bold mb-1.5">{s.title}</h3>
            <p className="text-[12px] text-[#5E6E81] leading-relaxed">{s.desc}</p>
          </div>
        ))}
      </section>
    </div>
  );
}