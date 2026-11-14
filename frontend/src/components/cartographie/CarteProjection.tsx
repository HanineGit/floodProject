import { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';

maplibregl.setWorkerUrl(maplibreWorkerUrl);

interface Props {
  annee: number;
  monteeM: number;
}

const zoneInondeeFictive = {
  type: 'FeatureCollection' as const,
  features: [
    {
      type: 'Feature' as const,
      properties: { nom: "Zone basse de l'estuaire" },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [[
          [9.68, 4.02], [9.72, 4.02], [9.73, 4.05], [9.71, 4.07], [9.68, 4.06], [9.67, 4.04], [9.68, 4.02]
        ]]
      }
    }
  ]
};

export function CarteProjection({ annee, monteeM }: Props) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);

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
      center: [9.70, 4.04],
      zoom: 12,
    });

    map.current.addControl(new maplibregl.NavigationControl(), 'top-left');

    return () => {
      map.current?.remove();
    };
  }, []);

  useEffect(() => {
    const mapInstance = map.current;
    if (!mapInstance) return;

    const dessinerZone = () => {
      if (mapInstance.getLayer('zone-inondee-fill')) mapInstance.removeLayer('zone-inondee-fill');
      if (mapInstance.getLayer('zone-inondee-line')) mapInstance.removeLayer('zone-inondee-line');
      if (mapInstance.getSource('zone-inondee')) mapInstance.removeSource('zone-inondee');

      mapInstance.addSource('zone-inondee', {
        type: 'geojson',
        data: zoneInondeeFictive as never,
      });

      const opacite = Math.min(0.3 + monteeM * 0.4, 0.8);

      mapInstance.addLayer({
        id: 'zone-inondee-fill',
        type: 'fill',
        source: 'zone-inondee',
        paint: {
          'fill-color': '#0b57d0',
          'fill-opacity': opacite,
        },
      });

      mapInstance.addLayer({
        id: 'zone-inondee-line',
        type: 'line',
        source: 'zone-inondee',
        paint: {
          'line-color': '#ffffff',
          'line-width': 2,
          'line-dasharray': [2, 2],
        },
      });
    };

    if (mapInstance.isStyleLoaded()) {
      dessinerZone();
    } else {
      mapInstance.on('load', dessinerZone);
    }
  }, [annee, monteeM]);

  return (
    <div
      ref={mapContainer}
      style={{ width: '100%', height: '300px', borderRadius: 'var(--radius-md)' }}
    />
  );
}
