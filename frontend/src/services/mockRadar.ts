import type { RadarCollection } from '../types/radar';

export const mockRadar: RadarCollection = {
  evenements: [
    {
      id: 1,
      nom: 'Crue du Logone, octobre 2024',
      zone: 'Extrême-Nord · Yagoua · Plaine du Logone',
      date: 'Octobre 2024',
      image_avant_url: '/images/radar-avant.svg',
      image_apres_url: '/images/radar-apres.svg',
      surface_detectee_km2: 66.1,
      precision: 75,
      rappel: 56,
      f1_score: 0.64,
      surface_officielle_km2: 89.0,
    },
    {
      id: 2,
      nom: 'Crue du Logone, novembre 2024',
      zone: 'Extrême-Nord · Yagoua · Plaine du Logone',
      date: 'Novembre 2024',
      image_avant_url: '/images/radar-avant.svg',
      image_apres_url: '/images/radar-apres.svg',
      surface_detectee_km2: 15.9,
      precision: 39,
      rappel: 26,
      f1_score: 0.31,
      surface_officielle_km2: 23.8,
    },
  ],
};
