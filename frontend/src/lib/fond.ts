import type { StyleSpecification } from 'maplibre-gl'

// Style intégré au code : aucune dépendance à un fichier de style distant (sprites, glyphes).
// Les contours s'affichent immédiatement ; le fond raster (CARTO « Positron », données OpenStreetMap)
// se charge derrière. À autoriser dans la CSP : img-src https://*.basemaps.cartocdn.com
export const STYLE_FOND: StyleSpecification = {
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
