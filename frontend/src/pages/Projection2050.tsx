import { useMemo, useState } from 'react'
import type { FeatureCollection, Geometry } from 'geojson'
import { Link } from 'react-router-dom'
import Avertissement from '../components/Avertissement'
import CarteMapLibre from '../components/CarteMapLibre'
import Icone from '../components/Icone'
import ModuleIndisponible from '../components/ModuleIndisponible'
import { useZone } from '../context/ZoneContext'
import { useProjections, useQuartiers } from '../hooks/useApi'
import { nombre, numerique } from '../lib/format'

type Ssp = 'ssp245' | 'ssp585'
type Annee = 2030 | 2050 | 2100
const ANNEES: Annee[] = [2030, 2050, 2100]
const SSP_API: Record<Ssp, string> = { ssp245: 'SSP2-4.5', ssp585: 'SSP5-8.5' }
const COULEUR: Record<Ssp, string> = { ssp245: '#0F58B6', ssp585: '#C8472F' }

/**
 * Valeurs GIEC AR6 au point le plus proche de Douala (médiane, bornes 17–83 %), en mètres,
 * référence 1995-2014. Reprises de la maquette : à remplacer par la source D13 (CSV de R3)
 * dès qu'elle est chargée en base.
 */
const GIEC: Record<Ssp, { annee: number; med: number; bas: number; haut: number }[]> = {
  ssp245: [
    { annee: 2020, med: 0.06, bas: 0.06, haut: 0.06 },
    { annee: 2030, med: 0.11, bas: 0.08, haut: 0.16 },
    { annee: 2050, med: 0.23, bas: 0.15, haut: 0.32 },
    { annee: 2070, med: 0.36, bas: 0.24, haut: 0.52 },
    { annee: 2100, med: 0.59, bas: 0.38, haut: 0.86 },
  ],
  ssp585: [
    { annee: 2020, med: 0.06, bas: 0.06, haut: 0.06 },
    { annee: 2030, med: 0.12, bas: 0.09, haut: 0.17 },
    { annee: 2050, med: 0.27, bas: 0.18, haut: 0.38 },
    { annee: 2070, med: 0.46, bas: 0.31, haut: 0.65 },
    { annee: 2100, med: 0.82, bas: 0.61, haut: 1.12 },
  ],
}

const X = (a: number) => 35 + ((a - 2020) * 310) / 80
const Y = (m: number) => 166 - m * (142 / 1.2)
const signe = (n: number) => (n >= 0 ? '+' : '') + nombre(n, 2)

type Lue = {
  geo: FeatureCollection | null
  surfaceHa: number | null
  population: number | null
  quartiers: { id: number | null; nom: string; arrondissement: string; pct: number | null }[]
}

/** Lecture tolérante : on ne connaît pas encore la forme exacte de /projections. */
function lireProjection(d: unknown): Lue {
  const vide: Lue = { geo: null, surfaceHa: null, population: null, quartiers: [] }
  if (!d || typeof d !== 'object') return vide
  const o = d as Record<string, unknown>
  let geo: FeatureCollection | null = null
  let surfaceHa: number | null = numerique(o.surface_ha)
  let population: number | null = numerique(o.population)

  if (o.type === 'FeatureCollection' && Array.isArray(o.features)) {
    geo = o as unknown as FeatureCollection
    const p = (o.features[0] as { properties?: Record<string, unknown> } | undefined)?.properties
    surfaceHa ??= numerique(p?.surface_ha)
    population ??= numerique(p?.population)
  } else {
    const liste = Array.isArray(d) ? d : (o.elements ?? o.projections)
    const premier = Array.isArray(liste) ? (liste[0] as Record<string, unknown> | undefined) : undefined
    if (premier) {
      surfaceHa ??= numerique(premier.surface_ha)
      population ??= numerique(premier.population)
      const g = premier.geom ?? premier.geometry
      if (g && typeof g === 'object') {
        geo = {
          type: 'FeatureCollection',
          features: [{ type: 'Feature', properties: {}, geometry: g as Geometry }],
        }
      }
    }
  }

  const bruts = Array.isArray(o.quartiers) ? (o.quartiers as Record<string, unknown>[]) : []
  const quartiers = bruts.slice(0, 5).map((b) => ({
    id: numerique(b.quartier_id ?? b.id),
    nom: String(b.quartier ?? b.nom ?? ''),
    arrondissement: String(b.arrondissement ?? ''),
    pct: numerique(b.pct_surface ?? b.part_surface),
  }))
  return { geo, surfaceHa, population, quartiers }
}

export default function Projection2050() {
  const { zone } = useZone()
  const [annee, setAnnee] = useState<Annee>(2050)
  const [ssp, setSsp] = useState<Ssp>('ssp245')
  const disponible = !!zone?.modules.includes('projeter')

  const api = useProjections(annee, SSP_API[ssp], disponible)
  const contours = useQuartiers()
  const lue = useMemo(() => lireProjection(api.data), [api.data])

  const serie = GIEC[ssp]
  const d = serie.find((s) => s.annee === annee)!
  const couleur = COULEUR[ssp]
  const hausse = d.med - serie[0].med
  const hauteurEau = Math.min(210, 28 + 175 * d.med)

  if (zone && !disponible) {
    return (
      <div className="p-6">
        <ModuleIndisponible module="Projection 2050" zoneCible="DLA" lien="/projection-2050" />
      </div>
    )
  }


  return (
    <div>
      <Avertissement titre="Projection indicative." />
      <div className="space-y-6 p-4 sm:p-6">
        <div className="flex flex-col justify-between gap-6 border-b border-brand-line pb-3 lg:flex-row lg:items-end">
          <div>
            <div className="font-mono text-[11px] font-bold tracking-wider text-brand-blue">
              Douala · Montée du niveau de la mer
            </div>
            <h1 className="mt-1 font-barlow text-3xl font-bold text-brand-ink md:text-4xl">Projection {annee}</h1>
            <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-brand-ink2">
              Douala est construite sur l’estuaire du Wouri. Une mer plus haute ralentit l’évacuation des pluies,
              surtout à marée haute. Valeurs du GIEC (AR6) au point le plus proche de Douala.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 rounded-lg border border-brand-line bg-white p-3 shadow-sm">
            <fieldset>
              <legend className="mb-1 font-mono text-[11px] font-semibold text-brand-ink3">Année</legend>
              <div className="inline-flex rounded border border-brand-line2 bg-brand-bg p-0.5">
                {ANNEES.map((a) => (
                  <button
                    key={a}
                    type="button"
                    aria-pressed={a === annee}
                    onClick={() => setAnnee(a)}
                    className={`rounded px-2.5 py-1 font-mono text-xs ${
                      a === annee ? 'bg-brand-blue font-semibold text-white shadow-sm' : 'text-brand-ink3 hover:text-brand-ink'
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-1 font-mono text-[11px] font-semibold text-brand-ink3">Scénario</legend>
              <div className="inline-flex rounded border border-brand-line2 bg-brand-bg p-0.5">
                {(['ssp245', 'ssp585'] as Ssp[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={s === ssp}
                    onClick={() => setSsp(s)}
                    style={s === ssp ? { backgroundColor: COULEUR[s] } : undefined}
                    className={`rounded px-3 py-1 font-mono text-xs ${
                      s === ssp ? 'font-semibold text-white shadow-sm' : 'text-brand-ink3 hover:text-brand-ink'
                    }`}
                  >
                    {SSP_API[s]}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
        </div>

        {/* ───── 4 chiffres clés ───── */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { t: 'Montée médiane', v: signe(d.med), u: 'm', s: `${SSP_API[ssp]}, année ${annee}` },
            { t: 'Fourchette probable (17 – 83 %)', v: `${nombre(d.bas, 2)} – ${nombre(d.haut, 2)}`, u: 'm', s: 'Incertitude du GIEC' },
            { t: 'Hausse depuis 2020', v: signe(hausse), u: 'm', s: 'Écart entre médianes' },
          ].map((k) => (
            <div key={k.t} className="rounded-lg border border-brand-line bg-white p-5 shadow-sm">
              <div className="font-mono text-[11px] font-semibold text-brand-ink3">{k.t}</div>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="font-barlow text-3xl font-bold text-brand-ink">{k.v}</span>
                <span className="text-base font-semibold text-brand-ink3">{k.u}</span>
              </div>
              <div className="mt-1 font-mono text-xs text-brand-ink3">{k.s}</div>
            </div>
          ))}
          <div className="rounded-lg border border-brand-line bg-[#F9FBFC] p-5 shadow-sm">
            <div className="font-mono text-[11px] font-semibold text-brand-ink3">Surface et population sous le niveau</div>
            <div className="mt-2 font-barlow text-2xl font-bold text-brand-ink2">
              {lue.surfaceHa === null && lue.population === null
                ? '— km² · — hab.'
                : `${nombre(lue.surfaceHa === null ? null : lue.surfaceHa / 100, 1)} km² · ${nombre(lue.population)} hab.`}
            </div>
            <div className="mt-1.5 text-[11px] leading-snug text-brand-ink3">
              {lue.surfaceHa === null && lue.population === null
                ? 'Calcul du pipeline (étape projections), en attente de chargement.'
                : 'Calcul du pipeline (étape projections).'}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* ───── carte ───── */}
          <div className="flex flex-col overflow-hidden rounded-lg border border-brand-line bg-white shadow-sm lg:col-span-7">
            <div className="flex items-center justify-between border-b border-brand-line px-5 py-3.5">
              <h2 className="font-barlow text-base font-bold tracking-tight text-brand-ink">
                Zones basses reliées à l’estuaire
              </h2>
              <div className="rounded border border-brand-line bg-brand-bg px-2.5 py-1 font-mono text-xs text-brand-ink3">
                {annee} · {SSP_API[ssp]} · {signe(d.med)} m
              </div>
            </div>
            <div className="relative min-h-[460px] flex-1">
              {zone && (
                <CarteMapLibre
                  emprise={zone.emprise}
                  quartiers={contours.data}
                  overlay={lue.geo}
                  overlayColor={couleur}
                  libelle="Carte des zones exposées à la montée du niveau de la mer"
                />
              )}
              {!lue.geo && (
                <div
                  role="status"
                  className="absolute left-1/2 top-1/2 z-10 w-[min(340px,90%)] -translate-x-1/2 -translate-y-1/2 rounded-lg border border-brand-line2 bg-white p-4 shadow-xl"
                >
                  <div className="flex items-center gap-2 font-barlow text-sm font-bold text-brand-ink">
                    <span className="h-2 w-2 rounded-full bg-brand-blue" aria-hidden="true" />
                    {api.isLoading ? 'Chargement de la couche…' : 'Couche en cours de production'}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-brand-ink2">
                    Le pipeline écrira les zones sous le niveau « marée haute + montée projetée » pour {annee} et{' '}
                    {SSP_API[ssp]}. Les chiffres du GIEC ci-contre sont déjà disponibles.
                  </p>
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-brand-line bg-[#F9FBFC] px-5 py-3 text-xs text-brand-ink3">
              <div className="flex items-center gap-2">
                <span
                  className="inline-block h-3 w-4 rounded-sm border"
                  style={{
                    borderColor: couleur,
                    background: `repeating-linear-gradient(45deg, ${couleur}, ${couleur} 2px, transparent 2px, transparent 5px)`,
                  }}
                  aria-hidden="true"
                />
                <span className="font-medium text-brand-ink">Zones basses à l’année choisie</span>
              </div>
              <span className="font-mono text-[11px]">GIEC AR6 · Copernicus DEM GLO-30 · HAND GLO-30</span>
            </div>
          </div>

          {/* ───── trajectoires + quartiers ───── */}
          <div className="flex flex-col space-y-6 lg:col-span-5">
            <div className="rounded-lg border border-brand-line bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="font-barlow text-base font-bold tracking-tight text-brand-ink">Trajectoires 2020 – 2100</h2>
                <span className="font-mono text-xs text-brand-ink3">m, référence 1995-2014</span>
              </div>
              <div className="mt-3 h-[220px] rounded border border-brand-line bg-[#FAFBFD] p-2">
                <svg viewBox="0 0 360 180" className="h-full w-full overflow-visible" role="img"
                  aria-label={`Trajectoires du niveau de la mer, ${SSP_API[ssp]} sélectionné, ${nombre(d.med, 2)} m en ${annee}`}>
                  {[0, 0.3, 0.6, 0.9, 1.2].map((m) => (
                    <g key={m}>
                      <line x1="30" x2="350" y1={Y(m)} y2={Y(m)} stroke="#E2E7ED" strokeWidth="0.8" />
                      <text x="24" y={Y(m) + 3} textAnchor="end" fontSize="9" fill="#5E6E81" fontFamily="IBM Plex Mono">
                        {nombre(m, 1)}
                      </text>
                    </g>
                  ))}
                  {[2020, 2040, 2060, 2080, 2100].map((a) => (
                    <text key={a} x={X(a)} y="178" textAnchor="middle" fontSize="9" fill="#5E6E81" fontFamily="IBM Plex Mono">
                      {a}
                    </text>
                  ))}
                  {(['ssp585', 'ssp245'] as Ssp[]).map((s) => {
                    const pts = GIEC[s]
                    const haut = pts.map((p) => `${X(p.annee)},${Y(p.haut)}`).join(' ')
                    const bas = [...pts].reverse().map((p) => `${X(p.annee)},${Y(p.bas)}`).join(' ')
                    return (
                      <g key={s} opacity={s === ssp ? 1 : 0.55}>
                        <polygon points={`${haut} ${bas}`} fill={COULEUR[s]} fillOpacity="0.14" />
                        <polyline
                          points={pts.map((p) => `${X(p.annee)},${Y(p.med)}`).join(' ')}
                          fill="none"
                          stroke={COULEUR[s]}
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </g>
                    )
                  })}
                  <line x1={X(annee)} x2={X(annee)} y1="20" y2="166" stroke="#0F1E2E" strokeWidth="1" strokeDasharray="3 3" />
                  <circle cx={X(annee)} cy={Y(d.med)} r="5" fill="#fff" stroke={couleur} strokeWidth="2.5" />
                </svg>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-6 border-t border-brand-line pt-3 text-xs text-brand-ink2">
                <span className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded bg-ssp-245" aria-hidden="true" />
                  <span className="font-medium">SSP2-4.5 (intermédiaire)</span>
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded bg-ssp-585" aria-hidden="true" />
                  <span className="font-medium">SSP5-8.5 (émissions fortes)</span>
                </span>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between rounded-lg border border-brand-line bg-white p-5 shadow-sm">
              <div>
                <h2 className="font-barlow text-base font-bold tracking-tight text-brand-ink">Quartiers les plus concernés</h2>
                {lue.quartiers.length > 0 ? (
                  <ul className="mt-4 space-y-2.5">
                    {lue.quartiers.map((q) => (
                      <li key={q.nom} className="flex items-center justify-between rounded border border-brand-line bg-brand-bg p-2.5 text-xs">
                        <span>
                          <span className="font-semibold text-brand-ink">{q.nom}</span>{' '}
                          <span className="font-mono text-[11px] text-brand-ink3">{q.arrondissement}</span>
                        </span>
                        <span className="flex items-center gap-3">
                          <span className="font-mono font-semibold text-brand-blue">
                            {q.pct === null ? '—' : `${nombre(q.pct)} % surface`}
                          </span>
                          <Link to="/quartiers" className="font-medium text-brand-blue hover:underline">
                            Fiche
                          </Link>
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-xs leading-relaxed text-brand-ink3">
                    La liste apparaîtra avec la couche de projection : nom du quartier, part de surface sous le niveau,
                    population concernée, lien vers la fiche.
                  </p>
                )}
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-brand-line pt-3 text-[11px] text-brand-ink3">
                <span>Croisement WorldPop et OpenStreetMap</span>
                <Link to="/quartiers" className="font-medium text-brand-blue hover:underline">Voir les quartiers</Link>
              </div>
            </div>
          </div>
        </div>

        {/* ───── quai + lecture critique ───── */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-lg border border-brand-line bg-white p-5 shadow-sm lg:col-span-7">
            <div className="mb-4 flex items-center justify-between border-b border-brand-line pb-3">
              <h2 className="font-barlow text-base font-bold tracking-tight text-brand-ink">Le niveau de la mer sur le quai</h2>
              <span className="font-mono text-xs text-brand-ink3">GIEC AR6 · point 4,0° N · 10,0° E</span>
            </div>
            <div
              className="relative flex h-[260px] items-end overflow-hidden rounded-lg border border-brand-line bg-[#F4F8FC]"
              role="img"
              aria-label={`Schéma : la mer monte de ${nombre(d.med, 2)} mètre en ${annee} (${SSP_API[ssp]})`}
            >
              <div className="absolute left-6 top-4 z-30 rounded border border-brand-line2 bg-white/90 px-2.5 py-1 shadow-sm">
                <span className="font-mono text-xs font-semibold" style={{ color: couleur }}>
                  {SSP_API[ssp]} · {annee}
                </span>
                <div className="font-barlow text-xl font-bold text-brand-ink">{signe(d.med)} m</div>
              </div>
              <div className="absolute bottom-0 right-8 z-10 flex h-[190px] w-[180px] flex-col justify-between border-l-2 border-t-2 border-[#8A9BA8] bg-brand-line p-3">
                <svg className="ml-auto h-14 w-16 text-brand-ink3" viewBox="0 0 60 50" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <rect x="10" y="25" width="40" height="25" fill="#FFFFFF" />
                  <rect x="18" y="32" width="10" height="10" />
                  <rect x="36" y="32" width="8" height="18" />
                </svg>
                <div className="text-right font-mono text-[11px] font-medium text-brand-ink3">QUAI DU PORT / BASSE VILLE</div>
              </div>
              <div
                className="absolute bottom-0 left-0 right-[190px] z-10 transition-all duration-500"
                style={{ height: hauteurEau, backgroundColor: `${couleur}B3` }}
              >
                <div className="absolute inset-x-0 top-0 flex items-center border-t-2 border-brand-ink px-4">
                  <span className="-translate-y-1/2 rounded bg-brand-ink px-1.5 py-0.5 font-mono text-[11px] font-bold text-white">
                    {annee} · {signe(d.med)} m
                  </span>
                </div>
              </div>
              <div
                className="pointer-events-none absolute left-0 right-[190px] z-10 bg-sky-400/25"
                style={{ bottom: Math.min(210, 28 + 175 * d.bas), height: 175 * (d.haut - d.bas) }}
              />
              <div className="absolute bottom-[28px] left-6 right-[190px] z-20 border-b border-brand-ink">
                <span className="absolute -top-4 left-0 rounded bg-white/70 px-1 font-mono text-[10px] text-brand-ink">
                  NIVEAU 1995-2014 (0,0 m)
                </span>
              </div>
              <ul className="absolute bottom-6 left-40 z-20 hidden space-y-1 font-mono text-[10px] text-brand-ink sm:block">
                {[...serie].reverse().filter((s) => s.annee > 2020).map((s) => (
                  <li key={s.annee} className="flex items-center gap-2">
                    <span className="h-0.5 w-3 bg-brand-ink" aria-hidden="true" />
                    {s.annee} : {signe(s.med)} m
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-3 flex items-center gap-6 text-xs text-brand-ink3">
              <span className="flex items-center gap-2">
                <span className="h-3 w-3.5 rounded" style={{ backgroundColor: couleur }} aria-hidden="true" />
                médiane
              </span>
              <span className="flex items-center gap-2">
                <span className="h-3 w-3.5 rounded border border-sky-400 bg-sky-400/40" aria-hidden="true" />
                fourchette probable (17 – 83 %)
              </span>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-lg border border-brand-line bg-white p-5 shadow-sm lg:col-span-5">
            <div>
              <h2 className="mb-4 border-b border-brand-line pb-3 font-barlow text-base font-bold tracking-tight text-brand-ink">
                À lire avant d’interpréter
              </h2>
              <ul className="space-y-4">
                {[
                  ['Une projection, pas une prévision :', 'elle montre où l’eau s’évacuera plus mal lors des crues pluvieuses à marée haute.'],
                  ['Digues futures et affaissement :', 'digues futures, affaissement du sol et urbanisation accélérée ne sont pas pris en compte.'],
                  ['Connexion hydraulique :', 'seules les zones basses reliées à l’estuaire du Wouri sont comptées.'],
                  ['Point de référence GIEC :', 'situé à environ 35 km au large du centre de Douala (4,0° N · 10,0° E).'],
                ].map(([titre, texte]) => (
                  <li key={titre} className="flex items-start gap-3.5">
                    <span className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-brand-softBlue text-brand-blue">
                      <Icone nom="attention" />
                    </span>
                    <span className="text-xs leading-relaxed text-brand-ink2">
                      <strong className="font-semibold text-brand-ink">{titre}</strong> {texte}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-4 border-t border-brand-line pt-4 font-mono text-[11px] text-brand-ink3">
              Rapport AR6 WGI, chapitre 9
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
