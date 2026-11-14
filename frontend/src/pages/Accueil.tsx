import { Link } from 'react-router-dom'
import CarteMapLibre from '../components/CarteMapLibre'
import { useZone } from '../context/ZoneContext'
import { useQuartiers, usePrevisions, useEvenements } from '../hooks/useApi'
import type { PrevisionsReponse } from '../services/api'

// Fonction utilitaire pour trouver le niveau max
function villeNiveau(p?: PrevisionsReponse): { niveau: string; proba: number } | null {
  if (!p || p.quartiers.length === 0) return null
  const top = p.quartiers.reduce((m, c) => (Number(c.probabilite) > Number(m.probabilite) ? c : m))
  return { niveau: top.niveau, proba: Number(top.probabilite) }
}

const SOURCES = [
  { nom: 'NISAR', detail: 'Radar bande L · 2026', d: 'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2.5 2.5m9 9L19 19M19 5l-2.5 2.5m-9 9L5 19', cercle: true },
  { nom: 'Sentinel-1', detail: 'Radar bande C · OPERA', d: 'M13 2L3 14h9l-1 8 10-12h-9l1-8z' },
  { nom: 'GPM IMERG', detail: 'Pluie · 2015-2026', d: 'M20 16.58A5 5 0 0018 7h-1.26A8 8 0 104 15.25M8 19v2m4-2v2m4-2v2' },
  { nom: 'Copernicus DEM', detail: 'Relief et HAND · 30 m', d: 'M3 20h18L15 8l-4 6-3-3-5 9z' },
  { nom: 'GIEC AR6', detail: 'Niveau de la mer · 2100', d: 'M2 12c3-3 6-3 9 0s6 3 9 0 6-3 9 0M2 17c3-3 6-3 9 0s6 3 9 0 6-3 9 0' },
  { nom: 'Copernicus EMS', detail: 'Cartes officielles · validation', d: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z' },
]

export default function Accueil() {
  const { zones } = useZone()
  const dla = zones.find((z) => z.code === 'DLA')
  
  // On utilise DLA pour les prévisions de l'accueil
  const quartiers = useQuartiers('DLA')
  const p24 = usePrevisions(24, 'DLA')
  const p48 = usePrevisions(48, 'DLA')
  const p72 = usePrevisions(72, 'DLA')
  const evDla = useEvenements('DLA')
  const evExn = useEvenements('EXN')

  const nbEpisodes = (evDla.data?.total ?? 0) + (evExn.data?.total ?? 0)
  const eleve24 = p24.data?.quartiers.filter((c) => c.niveau === 'eleve').length ?? 0
  
  // On suppose que le backend renvoie un tableau d'événements
  const crue = (evExn.data as any)?.elements?.[0]
  const surfaceHa = crue?.surface_inondee_ha ? Number(crue.surface_inondee_ha) : null

  const vigilance = [
    { h: 24, p: p24.data },
    { h: 48, p: p48.data },
    { h: 72, p: p72.data },
  ]

  return (
    <div className="space-y-6 p-4 sm:p-6">
      {/* ───── Héros ───── */}
      <section className="overflow-hidden rounded-lg border border-[#16355b] bg-[#0c1f38] text-white shadow-sm">
        <div className="grid min-h-[380px] grid-cols-1 lg:grid-cols-12">
          <div className="z-10 flex flex-col justify-between bg-gradient-to-r from-[#081a30] via-[#091e38] to-[#0c1f38] p-7 lg:col-span-5">
            <div>
              <div className="mb-2 font-barlow text-[11px] font-semibold tracking-wider text-slate-300">
                Douala · Littoral, Cameroun
              </div>
              <h1 className="mb-3 font-barlow text-4xl font-bold leading-none tracking-tight text-white">
                Douala<br />sous l'eau
              </h1>
              <p className="mb-6 max-w-sm text-[13px] leading-relaxed text-slate-300">
                Voir les crues depuis l'espace, comprendre pourquoi certains quartiers sont touchés, anticiper les 72 prochaines heures.
              </p>
              <dl className="grid max-w-md grid-cols-3 gap-3 border-t border-slate-700/60 pt-3">
                <div>
                  <dd className="font-barlow text-2xl font-bold leading-none">{quartiers.data?.features.length ?? '—'}</dd>
                  <dt className="mt-1 text-[11px] font-medium text-slate-300">Quartiers suivis</dt>
                </div>
                <div>
                  <dd className="font-barlow text-2xl font-bold leading-none">{nbEpisodes || '—'}</dd>
                  <dt className="mt-1 text-[11px] font-medium text-slate-300">Épisodes étudiés</dt>
                </div>
                <div>
                  <dd className="font-mono text-base font-bold leading-6">{p24.data?.modele.algorithme ?? '—'}</dd>
                  <dt className="mt-1 text-[11px] font-medium text-slate-300">Modèle actif</dt>
                </div>
              </dl>
            </div>
            <div className="flex items-center gap-3 pt-6">
              <Link to="/quartiers" className="rounded bg-[#0F58B6] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#0B4790]">
                Explorer les quartiers
              </Link>
              <Link to="/prevision" className="rounded bg-white px-4 py-2 text-xs font-semibold text-[#081F3A] shadow-sm hover:bg-slate-100">
                Prévision 72 h
              </Link>
            </div>
          </div>

          <div className="relative min-h-[300px] bg-[#13283c] lg:col-span-7">
            {dla && <CarteMapLibre emprise={dla.emprise} quartiers={quartiers.data} libelle="Aperçu de l'exposition des quartiers de Douala" />}
            <div className="pointer-events-none absolute bottom-6 right-4 w-[190px] rounded border border-slate-700/80 bg-[#081F3A]/90 p-2.5 shadow-lg">
              <div className="mb-1.5 font-barlow text-[11px] font-semibold text-slate-200">Exposition aux inondations</div>
              <div className="flex h-2 overflow-hidden rounded-sm border border-black/20">
                <div className="flex-1 bg-[#E6EEF7]" />
                <div className="flex-1 bg-[#B7CCE4]" />
                <div className="flex-1 bg-[#7EA2CB]" />
                <div className="flex-1 bg-[#3E71AC]" />
                <div className="flex-1 bg-[#17457E]" />
              </div>
              <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-300">
                <span>0</span><span>100</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───── Vigilance ───── */}
      <section className="rounded-md border border-[#E2E7ED] bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-4">
          <div className="border-b border-[#E2E7ED] pb-3 md:border-b-0 md:border-r md:pb-0 md:pr-4">
            <div className="font-barlow text-[11px] font-bold tracking-wider text-[#5E6E81]">Vigilance Douala</div>
            <div className="mt-0.5 text-xs font-medium text-[#0F1E2E]">
              {p24.data ? `Émise le ${new Date(p24.data.date_emission).toLocaleDateString('fr-FR')}` : 'Chargement…'}
            </div>
            <Link to="/prevision" className="mt-2 inline-block text-xs font-semibold text-[#0F58B6] hover:underline">
              Détail par quartier →
            </Link>
          </div>
          {vigilance.map(({ h, p }, i) => {
            const v = villeNiveau(p)
            const niveauLabel = v ? v.niveau.charAt(0).toUpperCase() + v.niveau.slice(1) : '…'
            return (
              <div key={h} className={`flex items-center gap-3.5 px-2 ${i > 0 ? 'border-t border-[#E2E7ED] pt-2 md:border-l md:border-t-0 md:pt-0' : ''}`}>
                <div className="h-10 w-10 flex-shrink-0 rounded border border-[#C9D2DC] bg-slate-100" />
                <div>
                  <div className="font-mono text-[11px] font-medium text-[#5E6E81]">
                    +{h} h · {p?.quartiers[0]?.date_cible ? new Date(p.quartiers[0].date_cible).toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: '2-digit' }) : '—'}
                  </div>
                  <div className="font-barlow text-base font-bold tracking-tight text-[#0F1E2E]">{niveauLabel}</div>
                  <div className="font-mono text-[11px] text-[#5E6E81]">
                    probabilité max. {v ? v.proba.toFixed(2) : '—'}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* ───── Deux zones ───── */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <article className="overflow-hidden rounded-md border border-[#E2E7ED] bg-white shadow-sm">
          <div className="relative h-60 bg-[#162a1b]">
            <svg viewBox="0 0 500 240" preserveAspectRatio="none" className="h-full w-full">
              <rect fill="#1b3323" width="500" height="240" />
              <path d="M0,80 Q100,120 180,60 T350,150 T500,80 L500,240 L0,240 Z" fill="#13271b" />
              <g opacity="0.9" stroke="#fff" strokeWidth="0.8">
                <polygon fill="#CB472F" points="260,90 300,75 330,105 285,120" />
                <polygon fill="#CB472F" points="285,120 330,105 345,135 295,145" />
                <polygon fill="#E3A63E" points="180,100 220,110 245,135 200,150" />
                <polygon fill="#E3A63E" points="245,135 295,145 280,180 230,165" />
                <polygon fill="#EDCB64" points="150,120 180,100 200,150 170,160" />
                <polygon fill="#EDCB64" points="345,135 400,125 410,155 360,170" />
              </g>
            </svg>
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 text-white">
              <div>
                <h2 className="font-barlow text-xl font-bold leading-tight">Douala</h2>
                <p className="mt-0.5 text-xs text-slate-200">Crues éclair : exposition des quartiers et prévision</p>
              </div>
              <div className="text-right">
                <div className="font-barlow text-2xl font-bold leading-none">{eleve24}</div>
                <div className="text-[11px] font-medium text-slate-300">quartiers en niveau élevé à +24 h</div>
              </div>
            </div>
          </div>
        </article>

        <article className="overflow-hidden rounded-md border border-[#E2E7ED] bg-white shadow-sm">
          <div className="relative h-60 bg-slate-900">
            <div className="grid h-full grid-cols-2">
              <div className="relative overflow-hidden border-r border-slate-700/80 bg-[#424446]">
                <div className="absolute left-2.5 top-2.5 rounded border border-white/10 bg-black/75 px-2 py-0.5 font-mono text-[11px] text-slate-200">
                  Sans crue · même saison
                </div>
              </div>
              <div className="relative overflow-hidden bg-[#555a5e]">
                <svg viewBox="0 0 200 240" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
                  <path d="M40,0 Q60,60 90,90 T140,160 T110,240 L200,240 L200,0 Z" fill="#151b22" opacity="0.9" />
                  <path d="M0,150 Q40,180 80,210 L50,240 L0,240 Z" fill="#1a232c" opacity="0.8" />
                </svg>
                <div className="absolute right-2.5 top-2.5 rounded bg-[#0F58B6] px-2 py-0.5 font-mono text-[11px] font-medium text-white">
                  Crue · {crue?.date_debut ? new Date(crue.date_debut).toLocaleDateString('fr-FR') : '—'}
                </div>
              </div>
            </div>
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/85 via-black/50 to-transparent p-4 text-white">
              <div>
                <h2 className="font-barlow text-xl font-bold leading-tight">Extrême-Nord · Logone</h2>
                <p className="mt-0.5 text-xs text-slate-200">Crues lentes : observation radar avant / après</p>
              </div>
              <div className="text-right">
                <div className="font-mono text-2xl font-bold leading-none">
                  {surfaceHa === null ? '—' : Math.round(surfaceHa / 100)} <span className="font-sans text-base font-medium">km²</span>
                </div>
                <div className="text-[11px] font-medium text-slate-300">inondés (données d'exemple)</div>
              </div>
            </div>
          </div>
        </article>
      </section>

      {/* ───── Trois étapes ───── */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {[
          {
            etape: '01 · Constater',
            titre: "Le radar voit l'eau à travers les nuages",
            texte: "L'eau calme renvoie peu d'écho : elle apparaît noire sur l'image, de jour comme de nuit.",
            dessin: (
              <svg viewBox="0 0 280 120" className="h-full w-full p-2" fill="none">
                <text fill="#64748B" fontFamily="'IBM Plex Mono'" fontSize="8" fontWeight="500" x="12" y="16">SENTINEL-1 · NISAR</text>
                <rect fill="#0F58B6" height="14" rx="2" width="28" x="126" y="14" />
                <rect fill="#7EA2CB" height="6" rx="1" width="18" x="104" y="18" />
                <rect fill="#7EA2CB" height="6" rx="1" width="18" x="158" y="18" />
                <polygon fill="#0F58B6" fillOpacity="0.12" points="140,28 80,105 200,105" />
                <ellipse cx="140" cy="58" fill="#E2E8F0" fillOpacity="0.75" rx="42" ry="12" />
                <ellipse cx="120" cy="54" fill="#CBD5E1" fillOpacity="0.7" rx="25" ry="10" />
                <rect fill="#1E293B" height="10" rx="1" width="140" x="70" y="105" />
              </svg>
            ),
          },
          {
            etape: '02 · Comprendre',
            titre: 'Pourquoi ce quartier et pas un autre',
            texte: "Cours d'eau et drains, bâti construit dans les lits, densité de population, relief.",
            dessin: (
              <svg viewBox="0 0 280 120" className="h-full w-full p-2" fill="none">
                <polygon fill="#B7CCE4" fillOpacity="0.6" points="50,20 120,15 110,65 40,55" stroke="#fff" strokeWidth="1.5" />
                <polygon fill="#3E71AC" fillOpacity="0.8" points="120,15 190,25 180,68 110,65" stroke="#fff" strokeWidth="1.5" />
                <polygon fill="#E6EEF7" fillOpacity="0.7" points="190,25 245,30 235,75 180,68" stroke="#fff" strokeWidth="1.5" />
                <polygon fill="#7EA2CB" fillOpacity="0.7" points="40,55 110,65 100,105 35,90" stroke="#fff" strokeWidth="1.5" />
                <polygon fill="#17457E" fillOpacity="0.9" points="110,65 180,68 175,108 95,105" stroke="#fff" strokeWidth="1.5" />
                <path d="M20,40 Q130,85 260,75" stroke="#38BDF8" strokeDasharray="4 2" strokeWidth="2.5" />
              </svg>
            ),
          },
          {
            etape: '03 · Prévoir',
            titre: 'Les 72 prochaines heures, puis 2050',
            texte: "Pluie prévue et marée, croisées avec l'exposition de chaque quartier ; montée de la mer selon le GIEC.",
            dessin: (
              <svg viewBox="0 0 280 120" className="h-full w-full p-2" fill="none">
                <path d="M45,45 a14,14 0 0,1 24,-6 a18,18 0 0,1 32,8 a12,12 0 0,1 -6,22 l-46,0 a12,12 0 0,1 -4,-24 z" fill="#fff" stroke="#0F58B6" strokeWidth="1.5" />
                <line stroke="#0F58B6" strokeLinecap="round" strokeWidth="1.5" x1="56" x2="52" y1="72" y2="84" />
                <line stroke="#0F58B6" strokeLinecap="round" strokeWidth="1.5" x1="70" x2="66" y1="72" y2="84" />
                <line stroke="#0F58B6" strokeLinecap="round" strokeWidth="1.5" x1="84" x2="80" y1="72" y2="84" />
                <path d="M110,60 L140,60 M134,54 L140,60 L134,66" stroke="#0F58B6" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
                <path d="M175,80 A35,35 0 0,1 245,80" stroke="#E2E8F0" strokeLinecap="round" strokeWidth="8" />
                <path d="M175,80 A35,35 0 0,1 200,48" stroke="#7EA2CB" strokeWidth="8" />
                <path d="M200,48 A35,35 0 0,1 228,52" stroke="#E3A63E" strokeWidth="8" />
                <path d="M228,52 A35,35 0 0,1 245,80" stroke="#CB472F" strokeWidth="8" />
                <line stroke="#0F1E2E" strokeLinecap="round" strokeWidth="2.5" x1="210" x2="224" y1="80" y2="58" />
                <circle cx="210" cy="80" fill="#0F1E2E" r="3.5" />
              </svg>
            ),
          },
        ].map((e) => (
          <div key={e.etape} className="rounded-md border border-[#E2E7ED] bg-white p-5 shadow-sm">
            <div className="mb-3 font-mono text-[11px] font-semibold text-[#5E6E81]">{e.etape}</div>
            <div className="mb-4 h-32 overflow-hidden rounded border border-[#E2E7ED] bg-slate-50">{e.dessin}</div>
            <h3 className="mb-1.5 font-barlow text-base font-bold leading-snug text-[#0F1E2E]">{e.titre}</h3>
            <p className="text-xs leading-relaxed text-[#5E6E81]">{e.texte}</p>
          </div>
        ))}
      </section>

      {/* ───── Sources ───── */}
      <section className="rounded-md border border-[#E2E7ED] bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between border-b border-[#E2E7ED] pb-4">
          <h2 className="font-barlow text-base font-bold text-[#0F1E2E]">Constellation de données</h2>
          <Link to="/methode" className="text-xs font-semibold text-[#0F58B6] hover:underline">
            Toutes les sources ouvertes →
          </Link>
        </div>
        <ul className="grid grid-cols-2 gap-3 pt-4 sm:grid-cols-3 lg:grid-cols-6">
          {SOURCES.map((s) => (
            <li key={s.nom} className="rounded border border-[#E2E7ED] p-3">
              <svg className="mb-2.5 h-6 w-6 text-[#0F58B6]" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                {s.cercle && <circle cx="12" cy="12" r="3" />}
                <path d={s.d} />
              </svg>
              <div className="text-xs font-semibold text-[#0F1E2E]">{s.nom}</div>
              <div className="mt-0.5 text-[11px] text-[#5E6E81]">{s.detail}</div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}