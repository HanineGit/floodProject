export interface EvenementRadar {
  id: number;
  nom: string;
  zone: string;
  date: string;
  image_avant_url: string;
  image_apres_url: string;
  surface_detectee_km2: number;
  precision: number;
  rappel: number;
  f1_score: number;
  surface_officielle_km2: number;
}

export interface RadarCollection {
  evenements: EvenementRadar[];
}
