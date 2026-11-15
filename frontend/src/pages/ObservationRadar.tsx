import { useEffect, useMemo, useState } from 'react'
import type { FeatureCollection } from 'geojson'
import ComparateurAvantApres from '../components/ComparateurAvantApres'
import Etat from '../components/Etat'
import ModuleIndisponible from '../components/ModuleIndisponible'
import { useZone } from '../context/ZoneContext'
import { useEmprise, useEvenements, useImagesEvenement, useValidation } from '../hooks/useApi'
import { dateCourte, moisAnnee, nombre, numerique } from '../lib/format'
import { lireImages, nombreDe, pourcent, surfaceKm2, texteDe, type Emprise } from '../lib/lecture'
import type { Evenement } from '../services/api'

function Anneau({ valeur, libelle, taille = 'h-14 w-14' }: { valeur: number | null; libelle: string; taille?: string }) {
  const v = valeur === null ? 0 : Math.max(0, Math.min(100, valeur))
  return (
    <div className="flex flex-col items-center">
      <div className={`relative flex items-center justify-center ${taille}`} role="img" aria-label={`${libelle} : ${valeur === null ? 'non disponible' : `${Math.round(v)} pour cent`}`}>
        <svg className={`${taille} -rotate-90`} viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r="15" fill="none" stroke="#F1F5F9" strokeWidth="3" />
          <circle cx="18" cy="18" r="15" fill="none" stroke="#2563EB" strokeWidth="3" strokeLinecap="round" strokeDasharray="94.2" strokeDashoffset={94.2 * (1 - v / 100)} />
        </svg>
        <span className="absolute text-xs font-bold text-slate-800">{valeur === null ? '—' : `${Math.round(v)}%`}</span>
      </div>
      <div className="mt-2 text-[10px] font-bold uppercase leading-tight tracking-wider text-slate-700">{libelle}</div>
    </div>
  )
}

function indicateurs(v: unknown) {
  return {
    precision: pourcent(nombreDe(v, /precis/i)),
    rappel: pourcent(nombreDe(v, /rappel|recall/i)),
    f1: nombreDe(v, /^f1|f1_score|f_1/i),
    officielle: surfaceKm2(v, /(officiel|reference|ems|copernicus).*(km|ha)|(km|ha).*(officiel|reference|ems)/i),
    detectee: surfaceKm2(v, /(detect|radar).*(km|ha)|(km|ha).*(detect|radar)/i),
    commune: surfaceKm2(v, /commun|inter/i),
    code: texteDe(v, /emsr|code/i),
  }
}

function CarteCrue({ ev, actif, onChoisir }: { ev: Evenement; actif: boolean; onChoisir: () => void }) {
  const val = useValidation(ev.id)
  const i = indicateurs(val.data)
  const detectee = i.detectee ?? ((numerique(ev.surface_inondee_ha) ?? NaN) / 100)
  return (
    <button
      type="button"
      onClick={onChoisir}
      aria-pressed={actif}
      className={`rounded-lg border p-4 text-left transition ${actif ? 'border-2 border-blue-600 shadow-sm' : 'border-slate-200 hover:border-slate-300'}`}
    >
      <div className="mb-3 flex items-center justify-between">
        <span className={`text-sm font-bold ${actif ? 'text-blue-900' : 'text-slate-800'}`}>{moisAnnee(ev.date_debut)}</span>
        <span className="text-[10px] font-medium text-slate-400">{i.code ?? ''}</span>
      </div>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Anneau valeur={i.precision} libelle="Préc." taille="h-11 w-11" />
          <Anneau valeur={i.rappel} libelle="Rappel" taille="h-11 w-11" />
        </div>
        <div className="text-right">
          <div className="text-xl font-bold tracking-tight text-slate-900">{Number.isFinite(detectee) ? nombre(detectee, 1) : '—'}</div>
          <div className="text-[10px] text-slate-500">km² détectés{i.officielle !== null ? ` / ${nombre(i.officielle, 1)}` : ''}</div>
        </div>
      </div>
    </button>
  )
}

export default function ObservationRadar() {
  const { zone } = useZone()
  const ev = useEvenements()
  const [choisi, setChoisi] = useState<number | null>(null)
  const [afficherEau, setAfficherEau] = useState(true)

  const elements = useMemo(
    () => [...(ev.data?.elements ?? [])].sort((a, b) => a.date_debut.localeCompare(b.date_debut)),
    [ev.data],
  )
  const idEffectif = choisi ?? elements[elements.length - 1]?.id ?? null
  const courant = elements.find((e) => e.id === idEffectif)

  const images = useImagesEvenement(idEffectif)
  const emprise = useEmprise(idEffectif)
  const validation = useValidation(idEffectif)

  // Réinitialise la sélection si la liste change de zone
  useEffect(() => setChoisi(null), [zone?.code])

  if (zone && !zone.modules.includes('observer')) {
    return (
      <div className="p-6">
        <ModuleIndisponible module="Observation radar" zoneCible="EXN" lien="/observation-radar" />
      </div>
    )
  }

  const lues = lireImages(images.data)
  const cadre: Emprise | undefined = lues.apres?.emprise ?? lues.avant?.emprise ?? zone?.emprise
  const eau =
    emprise.data && typeof emprise.data === 'object' && (emprise.data as { type?: string }).type === 'FeatureCollection'
      ? (emprise.data as FeatureCollection)
      : null
  const i = indicateurs(validation.data)

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-brand-blue">
            {zone?.nom ?? 'Extrême-Nord'} · Observation radar
          </span>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">
            {courant ? courant.nom : 'Crue du Logone'}
          </h1>
          <p className="mt-1 max-w-3xl text-xs text-slate-600">
            Comparaison d’une image radar sans crue, prise à la même saison, et d’une image pendant la crue. Sur le radar,
            l’eau calme apparaît en noir.
          </p>
        </div>
        {elements.length > 1 && (
          <div role="group" aria-label="Épisode" className="flex flex-shrink-0 items-center rounded-md border border-slate-300 bg-white p-0.5 text-xs font-medium shadow-sm">
            {elements.map((e) => (
              <button
                key={e.id}
                type="button"
                aria-pressed={e.id === idEffectif}
                onClick={() => setChoisi(e.id)}
                className={`rounded px-4 py-1.5 capitalize transition-all ${e.id === idEffectif ? 'bg-brand-blue text-white' : 'text-slate-600 hover:text-slate-900'}`}
              >
                {moisAnnee(e.date_debut)}
              </button>
            ))}
          </div>
        )}
      </div>

      <Etat query={ev} vide={(d) => d.elements.length === 0}>
        {() => (
          <>
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm lg:col-span-8">
                <div className="flex items-center justify-between border-b border-slate-100 pb-1 text-xs">
                  <h2 className="text-sm font-bold text-slate-800">Comparateur avant / après</h2>
                  <span className="font-mono text-[11px] text-slate-400">
                    {lues.apres?.capteur ?? 'Sentinel-1'} · pixel 30 m
                  </span>
                </div>

                {images.isLoading ? (
                  <p role="status" className="p-4 text-xs text-slate-500">Chargement des images…</p>
                ) : lues.avant && lues.apres && cadre ? (
                  <ComparateurAvantApres
                    key={idEffectif ?? 0}
                    avant={lues.avant}
                    apres={lues.apres}
                    eau={eau}
                    afficherEau={afficherEau}
                    cadre={cadre}
                  />
                ) : (
                  <p role="status" className="rounded border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                    Images avant / après indisponibles pour cet épisode
                    {images.isError ? ` (${images.error instanceof Error ? images.error.message : 'erreur'})` : ''}. Elles sont
                    attendues dans <code className="font-mono">avant.png</code>, <code className="font-mono">apres.png</code> et{' '}
                    <code className="font-mono">images.json</code>.
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-6 pt-2 text-xs">
                  <label className="flex cursor-pointer items-center gap-2">
                    <input type="checkbox" checked={afficherEau} onChange={(e) => setAfficherEau(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-blue-600" />
                    <span className="inline-block h-3.5 w-3.5 rounded-sm border border-sky-500 bg-sky-300/70" aria-hidden="true" />
                    <span className="font-medium text-slate-700">
                      Eau détectée par le radar{emprise.isLoading ? ' (chargement…)' : eau ? '' : ' (indisponible)'}
                    </span>
                  </label>
                  <label className="flex items-center gap-2 text-slate-400" title="Contour officiel Copernicus EMS : bientôt disponible">
                    <input type="checkbox" disabled className="h-4 w-4 rounded border-slate-300" />
                    <span className="inline-block h-3.5 w-3.5 rounded-sm border-2 border-dashed border-amber-500" aria-hidden="true" />
                    <span className="font-medium">Contour officiel Copernicus EMS</span>
                  </label>
                </div>
              </div>

              <div className="space-y-5 rounded-lg border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h2 className="text-sm font-bold text-slate-900">Face à la carte officielle</h2>
                  <span className="text-[11px] font-semibold text-slate-400">{i.code ?? ''}</span>
                </div>
                {validation.isLoading ? (
                  <p role="status" className="text-xs text-slate-500">Chargement…</p>
                ) : (
                  <>
                    <dl className="grid grid-cols-3 gap-2 text-center">
                      <div>
                        <dd className="font-mono text-lg font-bold text-amber-700">{i.officielle === null ? '—' : nombre(i.officielle, 1)}</dd>
                        <dt className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Officiel km²</dt>
                      </div>
                      <div>
                        <dd className="font-mono text-lg font-bold text-slate-900">{i.commune === null ? '—' : nombre(i.commune, 1)}</dd>
                        <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-600">En commun</dt>
                      </div>
                      <div>
                        <dd className="font-mono text-lg font-bold text-blue-700">{i.detectee === null ? '—' : nombre(i.detectee, 1)}</dd>
                        <dt className="text-[10px] font-bold uppercase tracking-wider text-blue-700">Détecté km²</dt>
                      </div>
                    </dl>
                    <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-3">
                      <Anneau valeur={i.precision} libelle="Précision" />
                      <Anneau valeur={i.rappel} libelle="Rappel" />
                      <div className="flex flex-col items-center justify-center">
                        <span className="text-2xl font-bold text-slate-900">{i.f1 === null ? '—' : nombre(i.f1, 2)}</span>
                        <span className="mt-1 text-[10px] font-bold uppercase tracking-wider text-slate-700">F1</span>
                      </div>
                    </div>
                  </>
                )}
                <p className="rounded border border-slate-200/70 bg-slate-50 p-2.5 text-center text-[11px] italic text-slate-600">
                  En décrue, les surfaces sont petites et morcelées : limite connue de la méthode.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm lg:col-span-8">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h2 className="text-sm font-bold text-slate-900">
                    {elements.length > 1 ? 'Deux crues, deux résultats' : 'Résultat de l’épisode'}
                  </h2>
                  <span className="font-mono text-[11px] text-slate-400">Copernicus EMS</span>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {elements.map((e) => (
                    <CarteCrue key={e.id} ev={e} actif={e.id === idEffectif} onChoisir={() => setChoisi(e.id)} />
                  ))}
                </div>
                <p className="text-[11px] text-slate-500">
                  Épisode sélectionné : {courant?.nom ?? '—'}, du {dateCourte(courant?.date_debut)} au {dateCourte(courant?.date_fin)}.
                </p>
              </div>

              <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900">NISAR · saison 2026</span>
                  <span className="rounded border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-blue-700">En préparation</span>
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800">Radar bande L</div>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                    Traverse mieux la végétation que la bande C de Sentinel-1.
                  </p>
                </div>
                <ol className="relative flex items-center justify-between pt-3" aria-label="Passages NISAR 2026">
                  <div className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 border-t-2 border-dashed border-blue-400" aria-hidden="true" />
                  {[
                    ['21/06', 'Référence', false],
                    ['25/09', 'Crue', true],
                    ['19/10', 'Crue', true],
                  ].map(([d, r, plein]) => (
                    <li key={String(d)} className="relative z-10 flex flex-col items-center">
                      <span className={`h-3.5 w-3.5 rounded-full border-2 border-blue-600 ${plein ? 'bg-blue-600' : 'bg-white'}`} />
                      <span className="mt-1 text-[9px] font-bold leading-none text-slate-700">{d}</span>
                      <span className="text-[8px] uppercase text-slate-400">{r}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </>
        )}
      </Etat>

      <p className="border-t border-slate-200 pt-3 text-[11px] text-slate-500">
        Radar : Sentinel-1 (Copernicus, OPERA RTC-S1) et NISAR (NASA-ISRO). Validation : Copernicus EMS. Fond de carte © CARTO,
        © OpenStreetMap contributors.
      </p>
    </div>
  )
}
