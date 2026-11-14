import type { ProjectionData, PointProjection } from '../types/projection';

// Génère une trajectoire fictive entre 2020 et 2100
function genererTrajectoire(ssp: 'SSP2-4.5' | 'SSP5-8.5'): PointProjection[] {
  const trajectoire: PointProjection[] = [];
  for (let annee = 2020; annee <= 2100; annee += 10) {
    const t = (annee - 2020) / 80; // 0 à 1
    let mediane = 0;
    let ecart = 0;

    if (ssp === 'SSP2-4.5') {
      mediane = 0.45 * Math.pow(t, 1.5);
      ecart = 0.15 * t;
    } else {
      mediane = 1.1 * Math.pow(t, 1.8);
      ecart = 0.3 * t;
    }

    trajectoire.push({
      annee,
      montee_mediane_m: Number(mediane.toFixed(2)),
      montee_basse_m: Number(Math.max(0, mediane - ecart).toFixed(2)),
      montee_haute_m: Number((mediane + ecart).toFixed(2)),
    });
  }
  return trajectoire;
}

const trajectoireSSP245 = genererTrajectoire('SSP2-4.5');
const trajectoireSSP585 = genererTrajectoire('SSP5-8.5');

export const mockProjections: Record<string, ProjectionData> = {
  // Clé : "annee-ssp"
  '2030-SSP2-4.5': {
    annee: 2030,
    ssp: 'SSP2-4.5',
    montee_mediane_m: 0.12,
    montee_basse_m: 0.08,
    montee_haute_m: 0.17,
    surface_exposee_km2: 12.4,
    population_exposee: 45000,
    trajectoire: trajectoireSSP245,
  },
  '2050-SSP2-4.5': {
    annee: 2050,
    ssp: 'SSP2-4.5',
    montee_mediane_m: 0.23,
    montee_basse_m: 0.15,
    montee_haute_m: 0.32,
    surface_exposee_km2: 28.7,
    population_exposee: 112000,
    trajectoire: trajectoireSSP245,
  },
  '2100-SSP2-4.5': {
    annee: 2100,
    ssp: 'SSP2-4.5',
    montee_mediane_m: 0.45,
    montee_basse_m: 0.30,
    montee_haute_m: 0.60,
    surface_exposee_km2: 54.2,
    population_exposee: 210000,
    trajectoire: trajectoireSSP245,
  },
  '2030-SSP5-8.5': {
    annee: 2030,
    ssp: 'SSP5-8.5',
    montee_mediane_m: 0.15,
    montee_basse_m: 0.10,
    montee_haute_m: 0.21,
    surface_exposee_km2: 15.1,
    population_exposee: 52000,
    trajectoire: trajectoireSSP585,
  },
  '2050-SSP5-8.5': {
    annee: 2050,
    ssp: 'SSP5-8.5',
    montee_mediane_m: 0.32,
    montee_basse_m: 0.22,
    montee_haute_m: 0.45,
    surface_exposee_km2: 39.5,
    population_exposee: 145000,
    trajectoire: trajectoireSSP585,
  },
  '2100-SSP5-8.5': {
    annee: 2100,
    ssp: 'SSP5-8.5',
    montee_mediane_m: 0.82,
    montee_basse_m: 0.61,
    montee_haute_m: 1.12,
    surface_exposee_km2: 89.3,
    population_exposee: 320000,
    trajectoire: trajectoireSSP585,
  },
};
