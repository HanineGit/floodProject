import { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { QuartierFeature } from '../../types/quartier';

maplibregl.setWorkerUrl(maplibreWorkerUrl);

interface Props {
  quartiers: QuartierFeature[];
  quartierSelectionne: QuartierFeature | null;
  onSelectQuartier: (quartier: QuartierFeature) => void;
}

export function CarteQuartiers({ quartiers, quartierSelectionne, onSelectQuartier }: Props) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const onSelectRef = useRef(onSelectQuartier);

  useEffect(() => {
    onSelectRef.current = onSelectQuartier;
  }, [onSelectQuartier]);

  useEffect(() => {
    if (!mapContainer.current) return;

    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: {
        version: 8,
        sources: {
          osm: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© OpenStreetMap contributors',
          },
        },
        layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
      },
      center: [9.70, 4.05],
      zoom: 11,
    });

    map.current.addControl(new maplibregl.NavigationControl(), 'top-left');

    return () => {
      map.current?.remove();
    };
  }, []);

  useEffect(() => {
    const mapInstance = map.current;
    if (!mapInstance) return;

    const dessinerQuartiers = () => {
      if (mapInstance.getLayer('quartiers-fill')) mapInstance.removeLayer('quartiers-fill');
      if (mapInstance.getLayer('quartiers-line')) mapInstance.removeLayer('quartiers-line');
      if (mapInstance.getSource('quartiers')) mapInstance.removeSource('quartiers');

      if (quartiers.length === 0) return;

      mapInstance.addSource('quartiers', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: quartiers },
      });

      mapInstance.addLayer({
        id: 'quartiers-fill',
        type: 'fill',
        source: 'quartiers',
        paint: {
          'fill-color': [
            'case',
            ['==', ['get', 'score_vulnerabilite'], null], '#c8d0d8',
            ['>=', ['get', 'score_vulnerabilite'], 80], '#c5221f',
            ['>=', ['get', 'score_vulnerabilite'], 50], '#b06000',
            '#0b57d0',
          ],
          'fill-opacity': 0.6,
        },
      });

      mapInstance.addLayer({
        id: 'quartiers-line',
        type: 'line',
        source: 'quartiers',
        paint: { 'line-color': '#001a2c', 'line-width': 1 },
      });

      const bounds = new maplibregl.LngLatBounds();
      quartiers.forEach((q) => {
        q.geometry.coordinates.forEach((polygon) => {
          polygon.forEach((ring) => {
            ring.forEach((coord) => bounds.extend(coord as [number, number]));
          });
        });
      });
      if (!bounds.isEmpty()) mapInstance.fitBounds(bounds, { padding: 40 });

      mapInstance.on('click', 'quartiers-fill', (e) => {
        if (e.features && e.features.length > 0) {
          const props = e.features[0].properties;
          const quartier = quartiers.find((q) => q.properties.id === props?.id);
          if (quartier) onSelectRef.current(quartier);
        }
      });

      mapInstance.on('mouseenter', 'quartiers-fill', () => {
        mapInstance.getCanvas().style.cursor = 'pointer';
      });
      mapInstance.on('mouseleave', 'quartiers-fill', () => {
        mapInstance.getCanvas().style.cursor = '';
      });
    };

    if (mapInstance.isStyleLoaded()) {
      dessinerQuartiers();
    } else {
      mapInstance.on('load', dessinerQuartiers);
    }
  }, [quartiers]);

  useEffect(() => {
    const mapInstance = map.current;
    if (!mapInstance || !mapInstance.getLayer('quartiers-fill')) return;

    if (quartierSelectionne) {
      mapInstance.setPaintProperty('quartiers-fill', 'fill-opacity', [
        'case',
        ['==', ['get', 'id'], quartierSelectionne.properties.id],
        1.0,
        0.2,
      ]);
      mapInstance.setPaintProperty('quartiers-line', 'line-width', [
        'case',
        ['==', ['get', 'id'], quartierSelectionne.properties.id],
        4,
        1,
      ]);
      mapInstance.setPaintProperty('quartiers-line', 'line-color', [
        'case',
        ['==', ['get', 'id'], quartierSelectionne.properties.id],
        '#ffffff',
        '#001a2c',
      ]);
    } else {
      mapInstance.setPaintProperty('quartiers-fill', 'fill-opacity', 0.6);
      mapInstance.setPaintProperty('quartiers-line', 'line-width', 1);
      mapInstance.setPaintProperty('quartiers-line', 'line-color', '#001a2c');
    }
  }, [quartierSelectionne]);

  return (
    <div
      ref={mapContainer}
      style={{ width: '100%', height: '400px', borderRadius: 'var(--radius-lg)' }}
    />
  );
}
