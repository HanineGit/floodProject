export type NiveauRisque = 'faible' | 'modere' | 'eleve';

export interface PrevisionQuartier {
  quartier_id: number;
  quartier_nom: string;
  probabilite: number;
  niveau: NiveauRisque;
  pluie_2j_mm: number;
  maree_m: number;
  pluie_5j_mm: number;
  facteurs: { nom: string; contribution: number }[];
}

export interface PrevisionVille {
  date_emission: string;
  horizon: 24 | 48 | 72;
  niveau_global: NiveauRisque;
  nb_quartiers_eleves: number;
  nb_quartiers_moderes: number;
  nb_quartiers_faibles: number;
  quartiers: PrevisionQuartier[];
  serie_pluie: { heure: string; pluie_mm: number; maree_m: number }[];
  fenetres_critiques: {
    debut: string;
    fin: string;
    pluie_mm: number;
    maree_m: number;
    niveau: NiveauRisque;
  }[];
}

export interface PrevisionCollection {
  horizons: PrevisionVille[];
}
