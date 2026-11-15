import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Avertissement from '../components/Avertissement'
import Badge from '../components/Badge'
import CarteMapLibre from '../components/CarteMapLibre'
import Etat from '../components/Etat'
import ModuleIndisponible from '../components/ModuleIndisponible'
import { useZone } from '../context/ZoneContext'
import { useFenetresCritiques, usePrevisionQuartier, usePrevisions, useQuartiers } from '../hooks/useApi'
import {
  NIVEAU_LABEL,
  SEUIL_ELEVE,
  SEUIL_MODERE,
  dateDouala,
  estNiveau,
  nombre,
  numerique,
  type Niveau,
} from '../lib/format'
import type { PrevisionQuartier, PrevisionsReponse, QuartiersGeoJSON } from '../services/api'

type Horizon = 24 | 48 | 72
const HORIZONS: Horizon[] = [24, 48, 72]

/* ───── utilitaires ───── */

function plusHaut(p: PrevisionsReponse | undefined): PrevisionQuartier | undefined {
  return p?.quartiers.reduce<PrevisionQuartier | undefined>(
    (m, c) => (!m || Number(c.probabilite) > Number(m.probabilite) ? c : m),
    undefined,
  )
}

function listeDe(d: unknown): Record<string, unknown>[] {
  const brut = Array.isArray(d)
    ? d
    : d && typeof d === 'object'
      ? ((d as Record<string, unknown>).fenetres ??
        (d as Record<string, unknown>).elements ??
        (d as Record<string, unknown>).fenetres_critiques ??
        [])
      : []
  return Array.isArray(brut) ? (brut as Record<string, unknown>[]) : []
}

type Facteur = { texte: string; poids: number | null }

const LIBELLES: [RegExp, string][] = [
  [/pluie.*(5|cinq).*j|pluie_5/i, 'Pluie des 5 jours avant'],
  [/pluie.*(max|3h)/i, 'Pluie intense sur 3 heures'],
  [/pluie.*(72|3j)/i, 'Pluie sur 3 jours'],
  [/pluie.*(48|2j)/i, 'Pluie sur 2 jours'],
  [/pluie.*(24|1j)/i, 'Pluie sur 24 heures'],
  [/pluie/i, 'Pluie'],
  [/coincid/i, 'Pluie pendant la marée haute'],
  [/maree|marée/i, 'Marée haute'],
  [/hand/i, 'Faible hauteur au-dessus du drainage'],
  [/altitude/i, 'Altitude basse'],
  [/bati/i, 'Surface bâtie'],
  [/mangrove/i, 'Perte de mangrove'],
  [/distance|cours_eau/i, 'Proximité d’un cours d’eau'],
  [/frequence|historique/i, 'Inondations passées'],
]

function libelleVariable(v: string): string {
  return LIBELLES.find(([re]) => re.test(v))?.[1] ?? v.replace(/_/g, ' ')
}

/** Contrat : « facteurs » = liste de {variable, contribution}. On tolère aussi des textes simples. */
function facteursDe(d: unknown): Facteur[] {
  if (!d || typeof d !== 'object') return []
  const o = d as Record<string, unknown>
  const prev = o.prevision && typeof o.prevision === 'object' ? (o.prevision as Record<string, unknown>) : {}
  let f = o.facteurs ?? prev.facteurs
  if (typeof f === 'string') {
    try {
      f = JSON.parse(f)
    } catch {
      return []
    }
  }
  if (!Array.isArray(f)) return []
  return f
    .map((x): Facteur | null => {
      if (typeof x === 'string') return { texte: x, poids: null }
      if (x && typeof x === 'object') {
        const r = x as Record<string, unknown>
        const variable = r.variable ?? r.nom
        const texte = r.texte ?? r.libelle ?? r.facteur ?? r.description ?? (typeof variable === 'string' ? libelleVariable(variable) : '')
        return { texte: String(texte), poids: numerique(r.contribution ?? r.poids ?? r.shap) }
      }
      return null
    })
    .filter((t): t is Facteur => t !== null && t.texte !== '')
}

/* ───── jauge semi-circulaire (seuils du CDC §8.7) ───── */

function Jauge({ valeur }: { valeur: number }) {
  const pt = (v: number, r: number): [number, number] => {
    const a = Math.PI * (1 - v)
    return [50 + r * Math.cos(a), 50 - r * Math.sin(a)]
  }
  const arc = (v1: number, v2: number) => {
    const [x1, y1] = pt(v1, 40)
    const [x2, y2] = pt(v2, 40)
    return `M${x1.toFixed(2)},${y1.toFixed(2)} A40,40 0 0 1 ${x2.toFixed(2)},${y2.toFixed(2)}`
  }
  const v = Math.max(0, Math.min(1, valeur))
  const [nx, ny] = pt(v, 32)
  return (
    <svg viewBox="0 0 100 56" className="h-24 w-48" role="img" aria-label={`Probabilité maximale ${nombre(v, 2)}`}>
      <path d={arc(0, SEUIL_MODERE)} fill="none" stroke="#94A3B8" strokeWidth="8" strokeDasharray="1.2 1.6" />
      <path d={arc(SEUIL_MODERE, SEUIL_ELEVE)} fill="none" stroke="#D97706" strokeWidth="8" strokeDasharray="4 1.5" />
      <path d={arc(SEUIL_ELEVE, 1)} fill="none" stroke="#B91C1C" strokeWidth="8" />
      <line x1="50" y1="50" x2={nx} y2={ny} stroke="#0F1E2E" strokeWidth="2" strokeLinecap="round" />
      <circle cx="50" cy="50" r="3" fill="#0F1E2E" />
    </svg>
  )
}

/* ───── page ───── */

export default function Prevision() {
  const { zone } = useZone()
  const [params, setParams] = useSearchParams()
  const [horizon, setHorizon] = useState<Horizon>(24)
  const [alerteId, setAlerteId] = useState<number | null>(null)

  const p24 = usePrevisions(24)
  const p48 = usePrevisions(48)
  const p72 = usePrevisions(72)
  const parHorizon = { 24: p24, 48: p48, 72: p72 }
  const courante = parHorizon[horizon]

  const geo = useQuartiers()
  const fenetres = useFenetresCritiques()

  const doParam = Number(params.get('quartier'))
  const top = plusHaut(courante.data)
  const idChoisi = Number.isFinite(doParam) && doParam > 0 ? doParam : (top?.quartier_id ?? null)
  const facteurs = usePrevisionQuartier(idChoisi)

  // Jointure prévision ↔ contours pour la carte
  const geoRisque = useMemo<QuartiersGeoJSON | undefined>(() => {
    if (!geo.data || !courante.data) return undefined
    const parId = new Map(courante.data.quartiers.map((c) => [c.quartier_id, c]))
    return {
      ...geo.data,
      features: geo.data.features.map((f) => {
        const pr = parId.get(f.properties.id)
        return {
          ...f,
          properties: {
            ...f.properties,
            niveau: pr?.niveau,
            probabilite: pr ? Number(pr.probabilite) : undefined,
          },
        }
      }),
    }
  }, [geo.data, courante.data])

  if (zone && !zone.modules.includes('prevoir')) {
    return (
      <div className="p-6">
        <ModuleIndisponible module="Prévision" zoneCible="DLA" lien="/prevision" />
      </div>
    )
  }

  const quartiers = courante.data?.quartiers ?? []
  const compte = (n: Niveau) => quartiers.filter((c) => c.niveau === n).length
  const max = top ? Number(top.probabilite) : 0
  const niveauVille: Niveau = top?.niveau ?? 'faible'
  const exposes = [...quartiers].sort((a, b) => Number(b.probabilite) - Number(a.probabilite)).slice(0, 10)
  const choisi = quartiers.find((c) => c.quartier_id === idChoisi)
  const alerte = quartiers.find((c) => c.quartier_id === (alerteId ?? idChoisi))
  const liste = listeDe(fenetres.data)
  const textesFacteurs = facteursDe(facteurs.data)

  const choisir = (id: number) => setParams({ quartier: String(id) }, { replace: true })

  return (
    <div>
      <Avertissement titre="Prévision expérimentale." />
      <div className="space-y-6 p-4 sm:p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="font-mono text-[11px] font-bold text-brand-blue">
              {(zone?.nom ?? '').toUpperCase()} · RISQUE D’INONDATION
            </span>
            <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">Prévision à 72 heures</h1>
            <p className="mt-1 text-xs text-slate-500">
              {courante.data
                ? `Émise le ${dateDouala(courante.data.date_emission)} (heure de Douala).`
                : 'Chargement de la dernière émission…'}{' '}
              Prochaine émission à la mise à jour des prévisions Open-Meteo.
            </p>
          </div>
          <div className="inline-flex rounded border border-slate-300 bg-white p-0.5 text-xs shadow-sm">
            <button type="button" aria-pressed="true" className="rounded bg-brand-blue px-3 py-1.5 font-medium text-white">
              Prévision en cours
            </button>
            <button
              type="button"
              disabled
              title="Rejeu d’un épisode : en attente du paramètre côté API"
              className="px-3 py-1.5 font-medium text-slate-400"
            >
              Rejeu d’un épisode
            </button>
          </div>
        </div>

        <div role="tablist" aria-label="Échéance" className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
          {HORIZONS.map((h) => {
            const t = plusHaut(parHorizon[h].data)
            const actif = h === horizon
            return (
              <button
                key={h}
                type="button"
                role="tab"
                aria-selected={actif}
                onClick={() => setHorizon(h)}
                className={`flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                  actif
                    ? 'border-brand-blue bg-blue-50 text-brand-blue'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span>+{h} h</span>
                <span className={`h-2.5 w-2.5 rounded-sm pattern-${t?.niveau ?? 'faible'}`} aria-hidden="true" />
                <span className="font-normal text-slate-600">{t ? NIVEAU_LABEL[t.niveau] : '…'}</span>
              </button>
            )
          })}
        </div>

        <Etat query={courante} vide={(d) => d.quartiers.length === 0}>
          {(d) => (
            <>
              {/* ───── 3 indicateurs ───── */}
              <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                <div className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                  <span className="font-mono text-[11px] font-bold text-slate-500">Niveau pour la zone</span>
                  <div className="my-1 flex flex-col items-center">
                    <Jauge valeur={max} />
                    <span className="font-mono text-3xl font-extrabold tracking-tight text-slate-900">{nombre(max, 2)}</span>
                  </div>
                  <div className="flex flex-col items-center">
                    <Badge niveau={niveauVille} />
                    <span className="mt-1 text-[11px] text-slate-500">Échéance {dateDouala(top?.date_cible)}</span>
                    <span className="text-[11px] text-slate-400">
                      Probabilité maximale · seuils {nombre(SEUIL_MODERE, 2)} et {nombre(SEUIL_ELEVE, 2)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                  <span className="font-mono text-[11px] font-bold text-slate-500">{quartiers.length} quartiers</span>
                  <div className="my-2">
                    <div
                      className="flex h-8 w-full overflow-hidden rounded border border-slate-300 shadow-inner"
                      role="img"
                      aria-label={`${compte('eleve')} élevé, ${compte('modere')} modéré, ${compte('faible')} faible`}
                    >
                      {(['eleve', 'modere', 'faible'] as Niveau[]).map((n) =>
                        compte(n) > 0 ? (
                          <div
                            key={n}
                            style={{ width: `${(compte(n) / quartiers.length) * 100}%` }}
                            className={`flex items-center justify-center font-mono text-xs font-bold pattern-${n} ${
                              n === 'faible' ? 'text-slate-700' : 'text-white'
                            }`}
                          >
                            {compte(n)}
                          </div>
                        ) : null,
                      )}
                    </div>
                    <div className="mt-3 flex items-center justify-between font-mono text-xs text-slate-600">
                      {(['eleve', 'modere', 'faible'] as Niveau[]).map((n) => (
                        <div key={n} className="flex items-center gap-1">
                          <span className={`h-3 w-3 rounded-sm border border-slate-400 pattern-${n}`} aria-hidden="true" />
                          <span>
                            {NIVEAU_LABEL[n]} <strong className="text-slate-900">{compte(n)}</strong>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400">Répartition des quartiers par niveau à +{horizon} h</p>
                </div>

                <div className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                  <span className="font-mono text-[11px] font-bold text-slate-500">Modèle et échéance</span>
                  <dl className="my-auto space-y-2 py-2 text-xs">
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Modèle actif</dt>
                      <dd className="font-mono font-semibold text-slate-900">{d.modele.nom}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Version</dt>
                      <dd className="font-mono font-semibold text-slate-900">{d.modele.version}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Algorithme</dt>
                      <dd className="font-mono font-semibold text-slate-900">{d.modele.algorithme}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Prévision météo du</dt>
                      <dd className="font-mono font-semibold text-slate-900">{dateDouala(d.date_emission)}</dd>
                    </div>
                  </dl>
                  <Link to="/methode" className="text-right text-[11px] font-semibold text-brand-blue hover:underline">
                    Méthode complète →
                  </Link>
                </div>
              </div>

              {/* ───── carte + quartiers exposés ───── */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm lg:col-span-8">
                  <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                    <h2 className="text-sm font-bold text-slate-800">Niveau par quartier · +{horizon} h</h2>
                    <div className="flex items-center gap-3 text-[11px] text-slate-600">
                      {(['faible', 'modere', 'eleve'] as Niveau[]).map((n) => (
                        <span key={n} className="flex items-center gap-1">
                          <span className={`h-3 w-3 rounded-sm border border-slate-400 pattern-${n}`} aria-hidden="true" />
                          {NIVEAU_LABEL[n]}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="h-[420px]">
                    {zone && (
                      <CarteMapLibre
                        emprise={zone.emprise}
                        quartiers={geoRisque}
                        mode="niveau"
                        selectedId={idChoisi}
                        onSelect={choisir}
                        libelle="Carte du risque d’inondation par quartier"
                      />
                    )}
                  </div>
                </div>

                <div className="space-y-5 lg:col-span-4">
                  <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                    <h3 className="mb-3 text-xs font-bold tracking-wider text-slate-800">Quartiers les plus exposés</h3>
                    <ul className="grid grid-cols-2 gap-2">
                      {exposes.map((c) => (
                        <li key={c.quartier_id}>
                          <button
                            type="button"
                            onClick={() => choisir(c.quartier_id)}
                            aria-pressed={c.quartier_id === idChoisi}
                            className={`w-full rounded border p-2 text-left ${
                              c.quartier_id === idChoisi
                                ? 'border-brand-blue bg-blue-50'
                                : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                            }`}
                          >
                            <div className="truncate text-xs font-semibold text-slate-800">{c.quartier}</div>
                            <div className="mt-0.5 flex items-center gap-1 font-mono text-[11px] text-slate-600">
                              <span className={`h-2.5 w-2.5 rounded-sm border border-slate-400 pattern-${c.niveau}`} aria-hidden="true" />
                              {NIVEAU_LABEL[c.niveau]} · {nombre(c.probabilite, 2)}
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                    <h3 className="text-xs font-bold text-slate-800">
                      Pourquoi ce niveau{choisi ? ` · ${choisi.quartier}` : ''}
                    </h3>
                    {facteurs.isLoading ? (
                      <p role="status" className="mt-2 text-xs text-slate-500">Chargement…</p>
                    ) : textesFacteurs.length > 0 ? (
                      <ol className="mt-3 space-y-3 text-xs">
                        {(() => {
                          const trois = textesFacteurs.slice(0, 3)
                          const max = Math.max(0.0001, ...trois.map((t) => Math.abs(t.poids ?? 0)))
                          return trois.map((t) => {
                            const monte = (t.poids ?? 1) >= 0
                            const largeur = t.poids === null ? 60 : Math.max(8, (Math.abs(t.poids) / max) * 100)
                            return (
                              <li key={t.texte} className="space-y-1">
                                <div className="flex items-center justify-between font-medium text-slate-800">
                                  <span>{t.texte}</span>
                                  <span className={monte ? 'font-bold text-red-600' : 'font-bold text-slate-500'} aria-label={monte ? 'augmente le risque' : 'réduit le risque'}>
                                    {monte ? '↑' : '↓'}
                                  </span>
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                                  <div className={`h-1.5 rounded-full ${monte ? 'bg-red-600' : 'bg-slate-400'}`} style={{ width: `${largeur}%` }} />
                                </div>
                              </li>
                            )
                          })
                        })()}
                      </ol>
                    ) : (
                      <p className="mt-2 text-xs text-slate-500">
                        Les trois facteurs principaux seront affichés dès que le modèle les fournit pour ce quartier.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* ───── fenêtres critiques ───── */}
              <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-sm font-bold text-slate-800">Fenêtres critiques pluie et marée</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Créneaux où une forte pluie prévue coïncide avec une marée haute.
                </p>
                {fenetres.isLoading ? (
                  <p role="status" className="mt-3 text-xs text-slate-500">Chargement…</p>
                ) : liste.length === 0 ? (
                  <p className="mt-3 rounded border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                    Aucune fenêtre critique sur les 72 prochaines heures.
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-slate-100 text-xs">
                    {liste.map((f, i) => {
                      const niv = estNiveau(f.niveau) ? f.niveau : null
                      return (
                        <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-2">
                          <span className="font-mono text-slate-700">
                            {dateDouala(String(f.debut ?? ''))} → {dateDouala(String(f.fin ?? ''))}
                          </span>
                          <span className="font-mono text-slate-600">
                            pluie {nombre(numerique(f.pluie_prevue_mm), 1)} mm · marée {nombre(numerique(f.maree_max_m), 2)} m
                          </span>
                          {niv && <Badge niveau={niv} />}
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>

              {/* ───── alerte simulée ───── */}
              <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-800">Alerte simulée</h2>
                  <span className="rounded border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                    Aucun message n’est envoyé
                  </span>
                </div>
                <label htmlFor="alerte-quartier" className="mt-3 block text-[11px] font-semibold text-slate-500">
                  Quartier
                </label>
                <select
                  id="alerte-quartier"
                  value={alerte?.quartier_id ?? ''}
                  onChange={(e) => setAlerteId(Number(e.target.value))}
                  className="mt-1 w-64 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                >
                  {quartiers.map((c) => (
                    <option key={c.quartier_id} value={c.quartier_id}>
                      {c.quartier}
                    </option>
                  ))}
                </select>
                <p className="mt-3 max-w-xl rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-800">
                  {alerte ? (
                    alerte.niveau === 'faible' ? (
                      <>
                        <strong>{alerte.quartier}</strong> : aucun message. Le niveau est faible pour cette échéance.
                      </>
                    ) : (
                      <>
                        <strong>{alerte.quartier}</strong> : risque d’inondation {NIVEAU_LABEL[alerte.niveau].toLowerCase()}{' '}
                        d’ici {dateDouala(alerte.date_cible)}. Restez attentifs aux consignes officielles.
                      </>
                    )
                  ) : (
                    'Choisissez un quartier.'
                  )}
                </p>
              </div>
            </>
          )}
        </Etat>

        <p className="border-t border-slate-200 pt-3 text-[11px] text-slate-500">
          Prévisions : Open-Meteo Forecast et Marine (CC BY 4.0). Pluie observée : NASA GPM IMERG. Marée reconstruite
          par analyse harmonique. Fond de carte © CARTO, © OpenStreetMap contributors.
        </p>
      </div>
    </div>
  )
}
