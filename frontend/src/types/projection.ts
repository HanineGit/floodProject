export interface PointProjection {
  annee: number;
  montee_mediane_m: number;
  montee_basse_m: number;
  montee_haute_m: number;
}

export interface ProjectionData {
  annee: number;
  ssp: 'SSP2-4.5' | 'SSP5-8.5';
  montee_mediane_m: number;
  montee_basse_m: number;
  montee_haute_m: number;
  surface_exposee_km2: number;
  population_exposee: number;
  trajectoire: PointProjection[];
}
