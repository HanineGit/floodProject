export interface Episode {
  id: number;
  zone: string;
  nom: string;
  date: string;
  nb_references: number;
  statut_radar: string;
  apprentissage: 'Utilisé' | 'Non utilisé';
  publie: boolean;
}

export interface ReferenceImpact {
  id: number;
  episode: string;
  quartier: string;
  impact: string;
  source: string;
  saisi_par: string;
  statut: 'À vérifier' | 'Vérifié';
}

export interface ExecutionPipeline {
  id: number;
  etape: string;
  commande: string;
  zone: string;
  sorties: string;
  statut: 'Terminée' | 'À faire' | 'En cours';
}

export interface ModeleInfo {
  nom: string;
  version: string;
  metrique: string;
  valeur: string;
  statut: 'Actif' | 'Retiré';
  date: string;
}
