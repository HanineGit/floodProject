export interface QuartierFeature {
  type: 'Feature';
  geometry: {
    type: 'MultiPolygon';
    coordinates: number[][][][];
  };
  properties: QuartierProperties;
}

export interface QuartierProperties {
  id: number;
  nom: string;
  arrondissement_id: number;
  arrondissement: string;
  zone: string;
  population: number;
  methode_contour: string;
  score_vulnerabilite: number;
}

export interface QuartierCollection {
  type: 'FeatureCollection';
  features: QuartierFeature[];
}

export interface QuartierDetail {
  id: number;
  nom: string;
  arrondissement: string;
  score: number;
  population: number;
  hand_moyen_m: number;
  altitude_moyenne_m: number;
  taux_bati: number;
  mangrove_perdue_ha: number;
  nb_episodes_inondes: number;
  composantes: { nom: string; valeur: number; poids: number }[];
}