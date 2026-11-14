import { useEffect, useRef, useState } from 'react'
import {
  Map as MapLibreMap,
  NavigationControl,
  ScaleControl,
  type ExpressionSpecification,
  type GeoJSONSource,
  type MapLayerMouseEvent,
  type StyleSpecification,
} from 'maplibre-gl'
import type { FeatureCollection } from 'geojson'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { QuartiersGeoJSON } from '../services/api'

type Props = {
  emprise: [number, number, number, number] // ouest, sud, est, nord
  quartiers?: QuartiersGeoJSON
  /** 'score' : indice de vulnérabilité (bleu). 'niveau' : risque prévu (faible/modéré/élevé + motifs). */
  mode?: 'score' | 'niveau'
  selectedId?: number | null
  onSelect?: (id: number) => void
  /** Couche supplémentaire (ex. zones exposées en 2050). */
  overlay?: FeatureCollection | null
  overlayColor?: string
  libelle?: string
}

// Style intégré au code : aucune dépendance à un fichier de style distant (sprites, glyphes).
// Les contours s'affichent immédiatement ; le fond raster (CARTO « Positron », données OpenStreetMap)
// se charge derrière. À autoriser dans la CSP : img-src https://*.basemaps.cartocdn.com
const STYLE: StyleSpecification = {
  version: 8,
  sources: {
    fond: {
      type: 'raster',
      tiles: [
        'https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png',
        'https://b.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png',
        'https://c.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png',
      ],
      tileSize: 256,
      maxzoom: 19,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors © <a href="https://carto.com/attributions">CARTO</a>',
    },
  },
  layers: [
    { id: 'fond-uni', type: 'background', paint: { 'background-color': '#E8EEF4' } },
    { id: 'fond', type: 'raster', source: 'fond' },
  ],
}

// Rampe bleue en 5 classes de 20 points (système de design)
const SCORE_COULEURS = ['#E6EEF7', '#B7CCE4', '#7EA2CB', '#3E71AC', '#17457E']

const COULEUR_SCORE: ExpressionSpecification = [
  'case',
  ['==', ['get', 'score_vulnerabilite'], null],
  '#CBD5E1',
  [
    'step',
    ['to-number', ['get', 'score_vulnerabilite']],
    SCORE_COULEURS[0],
    20,
    SCORE_COULEURS[1],
    40,
    SCORE_COULEURS[2],
    60,
    SCORE_COULEURS[3],
    80,
    SCORE_COULEURS[4],
  ],
]

const COULEUR_NIVEAU: ExpressionSpecification = [
  'match',
  ['get', 'niveau'],
  'eleve',
  '#B91C1C',
  'modere',
  '#D97706',
  'faible',
  '#E2E8F0',
  '#CBD5E1',
]

/** Motifs générés en canvas : le niveau n'est jamais porté par la couleur seule. */
function motif(type: 'modere' | 'eleve'): ImageData {
  const t = 8
  const c = document.createElement('canvas')
  c.width = t
  c.height = t
  const ctx = c.getContext('2d')!
  ctx.strokeStyle = type === 'eleve' ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.7)'
  ctx.lineWidth = type === 'eleve' ? 2.2 : 1.4
  ctx.beginPath()
  ctx.moveTo(0, t)
  ctx.lineTo(t, 0)
  ctx.moveTo(-1, 1)
  ctx.lineTo(1, -1)
  ctx.moveTo(t - 1, t + 1)
  ctx.lineTo(t + 1, t - 1)
  ctx.stroke()
  return ctx.getImageData(0, 0, t, t)
}

export default function CarteMapLibre({
  emprise,
  quartiers,
  mode = 'score',
  selectedId,
  onSelect,
  overlay,
  overlayColor = '#38BDF8',
  libelle = 'Carte des quartiers',
}: Props) {
  const conteneur = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const onSelectRef = useRef(onSelect)
  const empriseInit = useRef(emprise)
  const [pret, setPret] = useState(false)
  const [secours, setSecours] = useState(false)
  // Dernières valeurs des propriétés : relues à chaque (ré)installation des couches
  const dernier = useRef({ emprise, quartiers, overlay, overlayColor, mode, selectedId })

  useEffect(() => {
    onSelectRef.current = onSelect
    dernier.current = { emprise, quartiers, overlay, overlayColor, mode, selectedId }
  })

  // Création unique de la carte (détruite au démontage pour éviter les doublons)
  useEffect(() => {
    if (!conteneur.current) return
    const map = new MapLibreMap({
      container: conteneur.current,
      style: STYLE,
      bounds: empriseInit.current,
      fitBoundsOptions: { padding: 20 },
    })
    map.addControl(new NavigationControl({ showCompass: false }), 'top-left')
    map.addControl(new ScaleControl({ unit: 'metric' }), 'bottom-left')

    // Les couches sont (ré)installées à chaque chargement de style, sans attendre les tuiles du fond
    const installer = () => {
      if (map.getSource('quartiers')) return
      const d = dernier.current
      const vide: FeatureCollection = { type: 'FeatureCollection', features: [] }

      try {
        map.addImage('motif-modere', motif('modere'), { pixelRatio: 1 })
        map.addImage('motif-eleve', motif('eleve'), { pixelRatio: 1 })
      } catch {
        /* les motifs sont un plus : on continue sans eux */
      }

      map.addSource('quartiers', {
        type: 'geojson',
        data: (d.quartiers as unknown as FeatureCollection | undefined) ?? vide,
        promoteId: 'id',
      })
      map.addSource('overlay', { type: 'geojson', data: d.overlay ?? vide })

      map.addLayer({
        id: 'q-fill',
        type: 'fill',
        source: 'quartiers',
        paint: {
          'fill-color': d.mode === 'niveau' ? COULEUR_NIVEAU : COULEUR_SCORE,
          'fill-opacity': 0.72,
        },
      })
      const visibilite = d.mode === 'niveau' ? 'visible' : 'none'
      for (const [id, niveau] of [
        ['q-motif-modere', 'modere'],
        ['q-motif-eleve', 'eleve'],
      ] as const) {
        if (!map.hasImage(`motif-${niveau}`)) continue
        map.addLayer({
          id,
          type: 'fill',
          source: 'quartiers',
          filter: ['==', ['get', 'niveau'], niveau],
          layout: { visibility: visibilite },
          paint: { 'fill-pattern': `motif-${niveau}` },
        })
      }
      map.addLayer({
        id: 'q-line',
        type: 'line',
        source: 'quartiers',
        paint: { 'line-color': '#FFFFFF', 'line-width': 1.2, 'line-opacity': 0.9 },
      })
      map.addLayer({
        id: 'q-selected',
        type: 'line',
        source: 'quartiers',
        filter: ['==', ['get', 'id'], d.selectedId ?? -1],
        paint: { 'line-color': '#FF9900', 'line-width': 3.5 },
      })
      map.addLayer({
        id: 'overlay-fill',
        type: 'fill',
        source: 'overlay',
        paint: { 'fill-color': d.overlayColor ?? '#38BDF8', 'fill-opacity': 0.45 },
      })
      map.addLayer({
        id: 'overlay-line',
        type: 'line',
        source: 'overlay',
        paint: { 'line-color': d.overlayColor ?? '#38BDF8', 'line-width': 1.5 },
      })
      if (import.meta.env.DEV) {
        console.info('[carte] couches installées,', d.quartiers?.features.length ?? 0, 'quartier(s)')
      }
      // Le conteneur peut avoir changé de taille depuis la création : on recadre sur la zone
      map.resize()
      map.fitBounds(d.emprise, { padding: 20, duration: 0 })
      setPret(true)
    }

    map.on('style.load', installer)
    // Tuiles du fond injoignables : on le signale, les contours restent affichés
    map.on('error', (e) => {
      if ((e as unknown as { sourceId?: string }).sourceId === 'fond') setSecours(true)
    })

    map.on('click', 'q-fill', (e: MapLayerMouseEvent) => {
      const id = e.features?.[0]?.properties?.id as number | undefined
      if (id !== undefined) onSelectRef.current?.(Number(id))
    })
    map.on('mouseenter', 'q-fill', () => {
      map.getCanvas().style.cursor = 'pointer'
    })
    map.on('mouseleave', 'q-fill', () => {
      map.getCanvas().style.cursor = ''
    })

    const el = conteneur.current
    const observateur = new ResizeObserver(() => map.resize())
    observateur.observe(el)

    mapRef.current = map
    return () => {
      observateur.disconnect()
      map.remove()
      mapRef.current = null
      setPret(false)
    }
  }, [])

  // Données des quartiers
  useEffect(() => {
    const map = mapRef.current
    if (!pret || !map || !quartiers) return
    const src = map.getSource('quartiers') as GeoJSONSource | undefined
    src?.setData(quartiers as unknown as FeatureCollection)
  }, [pret, quartiers])

  // Couche supplémentaire
  useEffect(() => {
    const map = mapRef.current
    if (!pret || !map) return
    const src = map.getSource('overlay') as GeoJSONSource | undefined
    src?.setData(overlay ?? { type: 'FeatureCollection', features: [] })
    map.setPaintProperty('overlay-fill', 'fill-color', overlayColor)
    map.setPaintProperty('overlay-line', 'line-color', overlayColor)
  }, [pret, overlay, overlayColor])

  // Mode d'affichage
  useEffect(() => {
    const map = mapRef.current
    if (!pret || !map) return
    map.setPaintProperty('q-fill', 'fill-color', mode === 'niveau' ? COULEUR_NIVEAU : COULEUR_SCORE)
    const v = mode === 'niveau' ? 'visible' : 'none'
    for (const id of ['q-motif-modere', 'q-motif-eleve']) {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', v)
    }
  }, [pret, mode])

  // Recentrage quand la zone change
  useEffect(() => {
    mapRef.current?.fitBounds(emprise, { padding: 20, duration: 800 })
  }, [emprise])

  // Surlignage de la sélection
  useEffect(() => {
    const map = mapRef.current
    if (!pret || !map) return
    map.setFilter('q-selected', ['==', ['get', 'id'], selectedId ?? -1])
  }, [pret, selectedId])

  return (
    <div className="relative h-full min-h-[300px] w-full">
      <div ref={conteneur} role="application" aria-label={libelle} className="absolute inset-0" />
      {secours && (
        <p
          role="status"
          className="pointer-events-none absolute bottom-6 left-2 z-10 rounded bg-white/90 px-2 py-1 text-[11px] text-slate-600 shadow"
        >
          Fond de carte indisponible : contours affichés seuls.
        </p>
      )}
    </div>
  )
}
