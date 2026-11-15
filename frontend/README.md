# FloodScope — frontend

Application web de « Douala sous l'eau » (NASA Space Apps Challenge 2026, défi « Dancing with the SARs »).
Pile imposée par le cahier des charges : React 18, TypeScript strict, Vite, MapLibre GL, TanStack Query, React Router, i18next.

## Écrans

| Route | Écran | Zone |
|---|---|---|
| `/` | Accueil, vigilance 72 h | Douala |
| `/quartiers` | Carte des scores d'exposition, fiche du quartier | Douala |
| `/prevision` | Prévision 24 / 48 / 72 h, fenêtres critiques, message d'alerte | Douala |
| `/douala-2050` | Projection de la montée de la mer (année, scénario, borne, mangroves) | Douala |
| `/episodes` | Comparateur radar avant / après, validation | Extrême-Nord (Yagoua) |
| `/methodologie` | Méthode, sources et licences | — |
| `/administration` | Références d'impact, épisodes, exécutions, journal (connexion requise) | — |

## Commandes

```bash
npm ci              # installation (versions figées)
npm run dev         # développement sur http://localhost:5173, /api relayé vers le nginx local (port 80)
npm run build       # contrôle des types puis compilation dans dist/, servi par le nginx du backend
npm run test        # tests Vitest (carte, comparateur, fiche du quartier)
npm run lint        # ESLint (dangerouslySetInnerHTML interdit)
npm run format      # Prettier
npm run gen:api     # régénère src/services/schema.d.ts depuis ../docs/openapi.json
```

## Règles suivies

- Une seule variable d'environnement : `VITE_API_URL` (vide = même origine, `/api` passe par nginx).
- Jeton d'accès gardé en mémoire uniquement, jamais dans le stockage du navigateur.
- Aucun HTML injecté : les infobulles de carte sont construites en texte (`Popup.setText`).
- Fond de carte OpenStreetMap seul, conforme à la CSP du backend ; attribution toujours visible.
- Niveaux de risque signalés par couleur, motif et libellé (pas par la couleur seule).
- Polices servies localement (`@fontsource`), conformément à `font-src 'self'`.
- Une erreur dans un écran affiche l'état d'erreur au lieu d'une page blanche (`ErreurEcran`).

## Types de l'API

L'OpenAPI du backend référence des schémas `#/$defs/...` que `openapi-typescript` ne résout pas.
`scripts/preparer-openapi.mjs` les recopie dans `components/schemas` avant la génération.
Ce contournement disparaîtra quand le backend publiera ces schémas directement (voir
`docs/DONNEES_PIPELINE_POUR_BACKEND.txt`, section 2.10).

## Contributions

Deux autres frontends ont été développés en parallèle dans l'équipe, sur les mêmes maquettes et le même cahier
des charges. Leurs meilleures idées ont été reprises ici :

- **Marissa** (branche `feature/frontend`) : l'indicateur d'état du service dans la barre du haut (vérification
  toutes les minutes), et le message qui explique un changement de zone (adapté de son `ModuleIndisponible`).
- **Georgettekom** (branche `frontend`) : le graphique pluie et marée de l'écran Prévision (adapté de son
  `GraphiquePluieMaree`, ici sur les vraies valeurs prévues à +24, +48 et +72 h, face à une journée habituelle).
