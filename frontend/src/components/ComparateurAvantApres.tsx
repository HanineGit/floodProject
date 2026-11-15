import { useEffect, useRef, useState } from 'react'
import { Map as MapLibreMap, NavigationControl, type GeoJSONSource } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { FeatureCollection } from 'geojson'
import { STYLE_FOND } from '../lib/fond'
import { dateCourte } from '../lib/format'
import type { Emprise, ImageRadar } from '../lib/lecture'

type Props = {
  avant: ImageRadar | null
  apres: ImageRadar | null
  /** Emprise inondée détectée (GeoJSON), dessinée sur la carte « après ». */
  eau: FeatureCollection | null
  afficherEau: boolean
  /** Cadrage initial : emprise des images, sinon emprise de la zone. */
  cadre: Emprise
}

const VIDE: FeatureCollection = { type: 'FeatureCollection', features: [] }

function coins(e: Emprise): [[number, number], [number, number], [number, number], [number, number]] {
  const [o, s, est, n] = e
  return [
    [o, n],
    [est, n],
    [est, s],
    [o, s],
  ]
}

/**
 * Deux cartes superposées et synchronisées. La carte « avant » est rognée par le curseur :
 * le curseur est un <input type="range">, donc utilisable à la souris, au toucher et au clavier.
 */
export default function ComparateurAvantApres({ avant, apres, eau, afficherEau, cadre }: Props) {
  const refAvant = useRef<HTMLDivElement>(null)
  const refApres = useRef<HTMLDivElement>(null)
  const mapApres = useRef<MapLibreMap | null>(null)
  const dernier = useRef({ avant, apres, eau, afficherEau, cadre })
  const [position, setPosition] = useState(50)
  const [pret, setPret] = useState(false)
  const [imageKo, setImageKo] = useState(false)

  useEffect(() => {
    dernier.current = { avant, apres, eau, afficherEau, cadre }
  })

  useEffect(() => {
    if (!refAvant.current || !refApres.current) return
    const creer = (el: HTMLElement, image: ImageRadar | null, avecEau: boolean) => {
      const map = new MapLibreMap({
        container: el,
        style: STYLE_FOND,
        bounds: dernier.current.cadre,
        fitBoundsOptions: { padding: 10 },
        attributionControl: { compact: true },
      })
      map.on('style.load', () => {
        if (map.getSource('radar')) return
        if (image) {
          map.addSource('radar', { type: 'image', url: image.url, coordinates: coins(image.emprise) })
          map.addLayer({ id: 'radar', type: 'raster', source: 'radar', paint: { 'raster-opacity': 1 } })
        }
        if (avecEau) {
          map.addSource('eau', { type: 'geojson', data: dernier.current.eau ?? VIDE })
          map.addLayer({
            id: 'eau-fill',
            type: 'fill',
            source: 'eau',
            paint: { 'fill-color': '#38BDF8', 'fill-opacity': 0.5 },
            layout: { visibility: dernier.current.afficherEau ? 'visible' : 'none' },
          })
          map.addLayer({
            id: 'eau-line',
            type: 'line',
            source: 'eau',
            paint: { 'line-color': '#0369A1', 'line-width': 1 },
            layout: { visibility: dernier.current.afficherEau ? 'visible' : 'none' },
          })
          mapApres.current = map
          setPret(true)
        }
      })
      map.on('error', (e) => {
        if ((e as unknown as { sourceId?: string }).sourceId === 'radar') setImageKo(true)
      })
      return map
    }

    const a = creer(refAvant.current, dernier.current.avant, false)
    const b = creer(refApres.current, dernier.current.apres, true)
    b.addControl(new NavigationControl({ showCompass: false }), 'top-right')

    // Synchronisation des deux cartes (le drapeau évite la boucle infinie)
    let verrou = false
    const suivre = (src: MapLibreMap, dst: MapLibreMap) => () => {
      if (verrou) return
      verrou = true
      dst.jumpTo({
        center: src.getCenter(),
        zoom: src.getZoom(),
        bearing: src.getBearing(),
        pitch: src.getPitch(),
      })
      verrou = false
    }
    const sa = suivre(a, b)
    const sb = suivre(b, a)
    a.on('move', sa)
    b.on('move', sb)

    const observateur = new ResizeObserver(() => {
      a.resize()
      b.resize()
    })
    observateur.observe(refApres.current)

    return () => {
      observateur.disconnect()
      a.remove()
      b.remove()
      mapApres.current = null
      setPret(false)
    }
  }, [])

  // Emprise inondée et visibilité
  useEffect(() => {
    const map = mapApres.current
    if (!pret || !map) return
    const src = map.getSource('eau') as GeoJSONSource | undefined
    src?.setData(eau ?? VIDE)
    const v = afficherEau ? 'visible' : 'none'
    for (const id of ['eau-fill', 'eau-line']) {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', v)
    }
  }, [pret, eau, afficherEau])

  return (
    <div>
      <div className="relative h-[470px] w-full select-none overflow-hidden rounded border border-slate-300 bg-slate-900">
        <div ref={refApres} className="absolute inset-0" aria-label="Carte radar pendant la crue" />
        <div
          ref={refAvant}
          className="absolute inset-0"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
          aria-label="Carte radar avant la crue"
        />
        <div
          className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-white shadow-lg"
          style={{ left: `${position}%` }}
          aria-hidden="true"
        >
          <div className="absolute left-1/2 top-1/2 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-600 shadow-md">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8 9l-4 3 4 3m8-6l4 3-4 3" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
            </svg>
          </div>
        </div>
        <div className="pointer-events-none absolute left-3 top-3 z-10 rounded bg-white/95 px-2.5 py-1 text-[11px] font-medium text-slate-800 shadow">
          Sans crue · {dateCourte(avant?.date)}
          {avant?.capteur ? ` · ${avant.capteur}` : ''}
        </div>
        <div className="pointer-events-none absolute right-3 top-3 z-10 rounded bg-black/90 px-2.5 py-1 text-[11px] font-medium text-white shadow">
          Pendant la crue · {dateCourte(apres?.date)}
          {apres?.capteur ? ` · ${apres.capteur}` : ''}
        </div>
        {imageKo && (
          <p role="alert" className="absolute inset-x-0 bottom-3 z-10 mx-auto w-fit rounded bg-white/95 px-3 py-1.5 text-xs text-red-700 shadow">
            Image radar introuvable : vérifier le chemin renvoyé par l’API.
          </p>
        )}
      </div>

      <div className="pt-3">
        <label htmlFor="separateur" className="text-[11px] font-bold uppercase text-slate-500">
          Position du séparateur : <span className="font-semibold text-slate-700">{position} %</span>
        </label>
        <input
          id="separateur"
          type="range"
          min={0}
          max={100}
          value={position}
          onChange={(e) => setPosition(Number(e.target.value))}
          aria-label="Position du séparateur avant / après"
          className="mt-1 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200"
        />
      </div>
    </div>
  )
}
