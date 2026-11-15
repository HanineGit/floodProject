# Avancement du frontend (R5)

Branche : `feature/frontend`. Mise à jour : dimanche 15/11/2026.

## Fait

- Socle : Vite, React 19, TypeScript strict, Tailwind (sans CDN), polices locales.
- Client API typé, TanStack Query, contexte de zone (DLA / EXN), composant `Etat` (chargement, vide, erreur).
- Mise en page : barre latérale, en-tête, sélecteur de zone, état de l'API, pied de page avec attributions.
- Carte MapLibre réutilisable : contours indépendants du fond, fond de secours, motifs pour les niveaux de risque.
- Écrans branchés sur l'API : Accueil, Quartiers (fiche, classement, export CSV), Prévision 72 h,
  Projection 2050, Observation radar (comparateur avant / après, validation).
- Avertissement F-19 sur Prévision et Projection.

## Reste à faire

- Vérifier chaque écran avec les vraies données dès qu'elles sont chargées (formats lus de façon tolérante).
- Prévision : rejeu d'un épisode (bouton grisé, paramètre d'API à confirmer), histogramme de pluie (route `/pluie/zone`).
- Projection : liste des quartiers exposés (`/projections/quartiers`) et résumé (`/projections/resume`).
- Page Méthode et données : reprise du contenu de la maquette.
- Anglais (F-25), tests Vitest, chargement différé des pages, essai à 360 px.
- Pull request vers `main`, tag `v1.0-demo`, vidéo d'écran de secours.

## Limites connues

- Les données actuelles sont des données d'exemple du backend.
- Le contour officiel Copernicus EMS n'est pas affiché (aucune donnée livrée).
- Pas de quartiers pour l'Extrême-Nord : pas de statistiques par quartier sur l'écran Observation radar.

## Lancer

```
cd frontend
npm install
npm run dev
```
