import type { Episode, ReferenceImpact, ExecutionPipeline, ModeleInfo } from '../types/admin';

export const mockEpisodes: Episode[] = [
  { id: 1, zone: 'DLA', nom: 'Douala', date: '20/06/2015', nb_references: 5, statut_radar: 'Non visible (crue éclair)', apprentissage: 'Utilisé', publie: true },
  { id: 2, zone: 'DLA', nom: 'Douala', date: '28/08/2015', nb_references: 1, statut_radar: 'Non visible (crue éclair)', apprentissage: 'Utilisé', publie: true },
  { id: 3, zone: 'DLA', nom: 'Douala', date: '01/11/2015', nb_references: 5, statut_radar: 'Non visible (crue éclair)', apprentissage: 'Utilisé', publie: true },
  { id: 4, zone: 'DLA', nom: 'Douala', date: '21/08/2020', nb_references: 12, statut_radar: 'Non visible (crue éclair)', apprentissage: 'Utilisé', publie: true },
  { id: 5, zone: 'DLA', nom: 'Douala', date: '16/09/2021', nb_references: 3, statut_radar: 'Non visible (crue éclair)', apprentissage: 'Utilisé', publie: true },
  { id: 6, zone: 'DLA', nom: 'Douala', date: '23/04/2022', nb_references: 3, statut_radar: 'Non visible (crue éclair)', apprentissage: 'Utilisé', publie: true },
  { id: 7, zone: 'DLA', nom: 'Douala, Banya', date: '19/05/2026', nb_references: 2, statut_radar: 'Non visible (crue éclair)', apprentissage: 'Utilisé', publie: true },
  { id: 8, zone: 'DLA', nom: 'Douala, épisode 1', date: '11/09/2026', nb_references: 6, statut_radar: 'Non visible (crue éclair)', apprentissage: 'Utilisé', publie: true },
  { id: 9, zone: 'DLA', nom: 'Douala, épisode 2', date: '13/09/2026', nb_references: 8, statut_radar: 'Non visible (crue éclair)', apprentissage: 'Utilisé', publie: true },
  { id: 10, zone: 'EXN', nom: 'Crue du Logone, octobre 2024', date: '22/10/2024', nb_references: 0, statut_radar: 'Validée EMS', apprentissage: 'Non utilisé', publie: true },
  { id: 11, zone: 'EXN', nom: 'Crue du Logone, novembre 2024', date: '21/11/2024', nb_references: 0, statut_radar: 'Validée EMS', apprentissage: 'Non utilisé', publie: true },
];

export const mockReferences: ReferenceImpact[] = [
  { id: 1, episode: '13/09/2026', quartier: 'Makèpè', impact: 'Inondation', source: 'OCHA via PagesJaunes Magazine', saisi_par: 'pipeline', statut: 'À vérifier' },
  { id: 2, episode: '13/09/2026', quartier: 'Bépanda', impact: 'Inondation', source: 'OCHA via PagesJaunes Magazine', saisi_par: 'pipeline', statut: 'À vérifier' },
  { id: 3, episode: '13/09/2026', quartier: 'Bonamoussadi', impact: 'Inondation', source: 'OCHA via PagesJaunes Magazine', saisi_par: 'pipeline', statut: 'À vérifier' },
  { id: 4, episode: '13/09/2026', quartier: 'Sable', impact: 'Inondation', source: 'OCHA via PagesJaunes Magazine', saisi_par: 'pipeline', statut: 'À vérifier' },
  { id: 5, episode: '13/09/2026', quartier: 'Ndogpassi', impact: 'Inondation', source: 'OCHA via PagesJaunes Magazine', saisi_par: 'pipeline', statut: 'À vérifier' },
  { id: 6, episode: '11/09/2026', quartier: 'Bonabéri', impact: 'Décès : 1 décès', source: 'Africanews', saisi_par: 'pipeline', statut: 'À vérifier' },
  { id: 7, episode: '11/09/2026', quartier: 'Bonamoussadi', impact: 'Inondation', source: 'Camer.be', saisi_par: 'pipeline', statut: 'À vérifier' },
];

export const mockPipeline: ExecutionPipeline[] = [
  { id: 1, etape: 'Collecte', commande: 'ingest', zone: 'DLA + EXN', sorties: 'data/raw/D01 … D16', statut: 'Terminée' },
  { id: 2, etape: 'Téléchargement Earthdata', commande: 'download D02 D03', zone: 'DLA + EXN', sorties: 'granules OPERA', statut: 'Terminée' },
  { id: 3, etape: 'Pluie IMERG', commande: 'imerg', zone: 'DLA', sorties: '4 330 jours', statut: 'Terminée' },
  { id: 4, etape: 'Grille 30 m', commande: 'preprocess', zone: 'DLA + EXN', sorties: 'data/interim', statut: 'Terminée' },
  { id: 5, etape: 'Détection', commande: 'detect --zone yagoua', zone: 'EXN', sorties: 'cartes et emprises', statut: 'Terminée' },
  { id: 6, etape: 'Validation', commande: 'validate --zone yagoua', zone: 'EXN', sorties: 'F1 0,64 et 0,31', statut: 'Terminée' },
  { id: 7, etape: 'Quartiers et modèle', commande: 'aggregate', zone: 'DLA', sorties: '92 quartiers', statut: 'Terminée' },
  { id: 8, etape: 'Prévision', commande: 'forecast', zone: 'DLA', sorties: 'previsions_20261114T09.csv', statut: 'Terminée' },
  { id: 9, etape: 'Publication', commande: 'export', zone: 'DLA + EXN', sorties: 'contrat de données', statut: 'Terminée' },
  { id: 10, etape: 'NISAR 2026', commande: 'nisar --zone yagoua', zone: 'EXN', sorties: '—', statut: 'À faire' },
  { id: 11, etape: 'Projection 2050', commande: 'projections', zone: 'DLA', sorties: '—', statut: 'À faire' },
];

export const mockModeles: ModeleInfo[] = [
  { nom: 'Exposition des quartiers · DLA', version: 'r1-20261114', metrique: 'AUC 0,81', valeur: '828 exemples', statut: 'Actif', date: '20/06/2015 – 13/09/2026' },
  { nom: 'Exposition des quartiers · DLA', version: 'indice-pondere', metrique: 'AUC 0,50', valeur: 'Index fixe', statut: 'Retiré', date: '' },
  { nom: 'Prévision 72 h · DLA', version: 'prev-20261114', metrique: '6 / 9 épisodes', valeur: 'Rang moyen 79 %', statut: 'Actif', date: 'Émission 2026-11-14 09:00:00' },
  { nom: 'Détection radar · EXN', version: 'FUSION', metrique: 'F1 0,64', valeur: 'Pixel 30 m', statut: 'Actif', date: 'Référence EMSR772 / EMSR779' },
];
