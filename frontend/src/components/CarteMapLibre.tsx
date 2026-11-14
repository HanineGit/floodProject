import { useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { QuartiersGeoJSON } from '../services/api'

type Props = {
  emprise: [number, number, number, number]
  quartiers?: QuartiersGeoJSON
  selectedId?: number | null
  onSelect?: (id: number) => void
}

const STYLE = 'https://tiles.openfreemap.org/styles/positron'

export default function CarteMapLibre({
  emprise,
  quartiers,
  selectedId,
  onSelect,
}: Props) {
  const conteneur = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const onSelectRef = useRef(onSelect)
  const [pret, setPret] = useState(false)

  useEffect(() => {
    onSelectRef.current = onSelect
  }, [onSelect])

  // Création unique de la carte
  useEffect(() => {
    if (!conteneur.current) return
    const map = new maplibregl.Map({
      container: conteneur.current,
      style: STYLE,
      bounds: emprise,
      fitBoundsOptions: { padding: 20 },
    })
    map.addControl(new maplibregl.NavigationControl(), 'top-right')

    map.on('load', () => {
      map.addSource('quartiers', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
      map.addLayer({
        id: 'q-fill',
        type: 'fill',
        source: 'quartiers',
        paint: {
          'fill-color': [
            'case',
            ['==', ['get', 'score_vulnerabilite'], null],
            '#cccccc',
            [
              'interpolate',
              ['linear'],
              ['get', 'score_vulnerabilite'],
              0, '#E6EEF7',
              25, '#B7CCE4',
              50, '#7EA2CB',
              75, '#3E71AC',
              100, '#17457E',
            ],
          ],
          'fill-opacity': 0.7,
        },
      })
      map.addLayer({
        id: 'q-line',
        type: 'line',
        source: 'quartiers',
        paint: { 'line-color': '#ffffff', 'line-width': 1, 'line-opacity': 0.6 },
      })
      map.addLayer({
        id: 'q-selected',
        type: 'line',
        source: 'quartiers',
        filter: ['==', ['get', 'id'], -1],
        paint: { 'line-color': '#FF9900', 'line-width': 3 },
      })
      map.on('click', 'q-fill', (e) => {
        const id = e.features?.[0]?.properties?.id as number | undefined
        if (id !== undefined) onSelectRef.current?.(id)
      })
      map.on('mouseenter', 'q-fill', () => {
        map.getCanvas().style.cursor = 'pointer'
      })
      map.on('mouseleave', 'q-fill', () => {
        map.getCanvas().style.cursor = ''
      })
      setPret(true)
    })

    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
      setPret(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Mise à jour des données quand elles arrivent
  useEffect(() => {
    if (!pret || !mapRef.current || !quartiers) return
    const src = mapRef.current.getSource('quartiers') as maplibregl.GeoJSONSource | undefined
    src?.setData(quartiers as unknown as GeoJSON.FeatureCollection)
  }, [pret, quartiers])

  // Recentrage quand on change de zone
  // Dans le useEffect de mise à jour des données :
useEffect(() => {
  if (!pret || !mapRef.current || !quartiers || quartiers.features.length === 0) return
  const src = mapRef.current.getSource('quartiers') as maplibregl.GeoJSONSource | undefined
  src?.setData(quartiers as unknown as GeoJSON.FeatureCollection)

  // 🔥 NOUVEAU : On zoome sur les quartiers au lieu de l'emprise globale
  const bounds = new maplibregl.LngLatBounds()
  quartiers.features.forEach((f) => {
    if (f.geometry.type === 'MultiPolygon') {
      f.geometry.coordinates.forEach((poly) => {
        poly.forEach((ring) => {
          ring.forEach((coord) => bounds.extend(coord as [number, number]))
        })
      })
    } else if (f.geometry.type === 'Polygon') {
      f.geometry.coordinates.forEach((ring) => {
        ring.forEach((coord) => bounds.extend(coord as [number, number]))
      })
    }
  })
  if (!bounds.isEmpty()) {
    mapRef.current.fitBounds(bounds, { padding: 40, duration: 800 })
  }
}, [pret, quartiers])

  // Surlignage du quartier sélectionné
  useEffect(() => {
    if (!pret || !mapRef.current) return
    mapRef.current.setFilter('q-selected', ['==', ['get', 'id'], selectedId ?? -1])
  }, [pret, selectedId])

  return (
    <div
      ref={conteneur}
      role="application"
      aria-label="Carte des quartiers de Douala"
      style={{ width: '100%', height: '100%', minHeight: 360 }}
    />
  )
}²