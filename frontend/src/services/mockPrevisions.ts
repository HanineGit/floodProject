import type { PrevisionCollection, PrevisionQuartier, NiveauRisque, PrevisionVille } from '../types/prevision';

function niveauDepuisProbabilite(p: number): NiveauRisque {
  if (p >= 0.6) return 'eleve';
  if (p >= 0.3) return 'modere';
  return 'faible';
}

function genererQuartiers(horizon: number): PrevisionQuartier[] {
  // On augmente les probabilités de base pour qu'il y ait plus de quartiers en alerte
  const quartiers = [
    { id: 1, nom: 'Akwa', base: 0.45 },
    { id: 2, nom: 'Deido', base: 0.62 },
    { id: 3, nom: 'Bonabéri', base: 0.78 },
    { id: 4, nom: 'Bépanda', base: 0.55 },
    { id: 5, nom: 'Bonamoussadi', base: 0.35 },
    { id: 6, nom: 'Vallée Bessengué', base: 0.28 },
    { id: 7, nom: 'Bonadouma', base: 0.22 },
    { id: 8, nom: 'Makepe II', base: 0.18 },
    { id: 9, nom: 'Yassa', base: 0.12 },
    { id: 10, nom: 'Ndogpassi III', base: 0.08 },
    { id: 11, nom: 'New Bell', base: 0.05 },
    { id: 12, nom: 'Madagascar', base: 0.03 },
  ];

  return quartiers.map((q) => {
    // On ajoute un bonus pour simuler l'approche de l'événement
    let probabilite = q.base;
    if (horizon === 24) probabilite += 0.0;
    if (horizon === 48) probabilite += 0.10;
    if (horizon === 72) probabilite += 0.25;
    
    probabilite = Math.min(Math.max(probabilite, 0), 0.95);

    return {
      quartier_id: q.id,
      quartier_nom: q.nom,
      probabilite,
      niveau: niveauDepuisProbabilite(probabilite),
      pluie_2j_mm: 25 + Math.random() * 15,
      maree_m: 0.65 + Math.random() * 0.1,
      pluie_5j_mm: 140 + Math.random() * 40,
      facteurs: [
        { nom: 'Pluie sur 2 jours', contribution: 0.6 },
        { nom: 'Marée haute', contribution: 0.3 },
        { nom: 'Pluie des 5 jours avant', contribution: 0.1 },
      ],
    };
  });
}

function genererSeriePluie(): { heure: string; pluie_mm: number; maree_m: number }[] {
  const serie = [];
  const now = new Date();
  for (let i = 0; i < 72; i += 3) {
    const heure = new Date(now.getTime() + i * 3600 * 1000).toISOString();
    const pluie_mm = i < 24 ? 0 : i < 48 ? Math.max(0, Math.sin(i / 10) * 8) : Math.max(0, Math.cos(i / 8) * 4);
    const maree_m = 0.6 + Math.sin(i / 6) * 0.15;
    serie.push({ heure, pluie_mm, maree_m });
  }
  return serie;
}

function creerHorizon(horizon: 24 | 48 | 72, date_emission: string): PrevisionVille {
  const quartiers = genererQuartiers(horizon);
  
  // On détermine le niveau global en fonction du nombre de quartiers en alerte
  const nbEleves = quartiers.filter((q) => q.niveau === 'eleve').length;
  const nbModeres = quartiers.filter((q) => q.niveau === 'modere').length;
  
  let niveauGlobal: NiveauRisque = 'faible';
  if (nbEleves > 0) niveauGlobal = 'eleve';
  else if (nbModeres > 0) niveauGlobal = 'modere';

  return {
    date_emission,
    horizon,
    niveau_global: niveauGlobal,
    nb_quartiers_eleves: nbEleves,
    nb_quartiers_moderes: nbModeres,
    nb_quartiers_faibles: quartiers.filter((q) => q.niveau === 'faible').length,
    quartiers,
    serie_pluie: genererSeriePluie(),
    fenetres_critiques: [
      { debut: new Date(Date.now() + 12 * 3600 * 1000).toISOString(), fin: new Date(Date.now() + 15 * 3600 * 1000).toISOString(), pluie_mm: 8.5, maree_m: 0.75, niveau: 'modere' },
      { debut: new Date(Date.now() + 36 * 3600 * 1000).toISOString(), fin: new Date(Date.now() + 39 * 3600 * 1000).toISOString(), pluie_mm: 12.0, maree_m: 0.82, niveau: 'eleve' },
    ],
  };
}

export const mockPrevisions: PrevisionCollection = {
  horizons: [
    creerHorizon(24, new Date().toISOString()),
    creerHorizon(48, new Date().toISOString()),
    creerHorizon(72, new Date().toISOString()),
  ],
};
