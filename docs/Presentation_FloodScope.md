# FloodScope — Présentation au jury : direction artistique et contenu intégral

Document de conception, 15 novembre 2026. Il précède la fabrication du fichier PowerPoint.

---

## 0. Deux contraintes découvertes pendant la recherche

**1. Le dépôt officiel est limité à 7 diapositives.** Le guide de soumission Space Apps (version du 3 octobre 2025, la plus récente publiée) impose une démo de 30 secondes en vidéo **ou de 7 diapositives au plus, titre compris**. Au-delà, le projet n'est pas éligible au jugement mondial. La démo doit aussi nommer l'équipe, ses membres et le défi choisi, et expliquer comment les données ouvertes des agences spatiales ont rendu le projet possible.
→ Ce document prévoit **deux usages d'un même jeu de diapositives** :
- le **pitch devant le jury local**, avec 15 diapositives ;
- un **dépôt de 7 diapositives** pour le jugement mondial, extrait du même jeu (section 6).

**2. « Le satellite passe tous les 12 jours » doit être précisé.**
- Un satellite Sentinel-1 répète son orbite tous les **12 jours** ; à deux satellites, la constellation revient tous les **6 jours** à l'équateur.
- En 2024, un seul satellite opérait : Sentinel-1A, car Sentinel-1B est en panne depuis décembre 2021 et Sentinel-1C n'a été lancé qu'en décembre 2024. La paire Sentinel-1C et Sentinel-1D assure à nouveau 6 jours depuis juin 2026.
- NISAR, lancé le 30 juillet 2025, répète son orbite tous les **12 jours**.

→ La formulation exacte devient : **« le radar repasse au mieux tous les 6 jours, souvent 12 ; la crue de Douala dure quelques heures »**. L'argument central reste entier, et il devient inattaquable.

Les critères de jugement Space Apps sont : **impact, créativité, validité, pertinence, présentation**. Le guide officiel insiste pour que la présentation compte autant que les quatre autres. Chaque diapositive ci-dessous indique le critère qu'elle sert.

---

## 1. Recherche : références examinées

| Univers | Référence | Ce qu'on en retient | Ce qu'on évite |
|---|---|---|---|
| NASA Earth Observatory | Blog *Elegant Figures* (R. Simmon), Image of the Day | Une image satellite forte par sujet, légendée avec précision ; les couleurs claires sur fond sombre se perçoivent différemment, donc on vérifie les contrastes | La photo décorative sans donnée |
| NASA SVS Hyperwall | Guide Hyperwall (présentations Earth Science) | Visuels plein cadre, un message par écran, sources en pied | Les animations lourdes |
| Copernicus / EU Space | Chartes Land Monitoring (fév. 2024), EUSPA 2026 | Rigueur institutionnelle, légendes et attributions systématiques, bleu profond, sobriété typographique | Réutiliser leurs logos : interdit hors cadre défini par la charte |
| Géospatial intelligence | Tableaux de bord cartographiques, interfaces de veille | Bandeau de métadonnées (capteur, date, coordonnées), cartes sombres, accents cyan | L'effet « film de science-fiction », avec ses lueurs et ses faux écrans |
| Climate tech, investisseurs | Decks climate tech (Pitch.com, ochi design, Gamma « Aurora Ignition ») | Un chiffre héros par diapositive, progression problème → preuve → impact | Les dégradés génériques et les visuels générés |
| Publication scientifique moderne | Figures géospatiales de revues | Figures numérotées, légende, source, incertitude affichée | Le texte dense |

Sources : [NASA Earth Observatory — Elegant Figures](https://earthobservatory.nasa.gov/blogs/elegantfigures/category/design) · [NASA SVS Hyperwall](https://svs.gsfc.nasa.gov/gallery/hyperwall-power-playlist-earth-science/) · [Copernicus Land Monitoring brand guidelines](https://land.copernicus.eu/en/brand-guidelines) · [EUSPA Visual Identity 2026](https://www.euspa.europa.eu/sites/default/files/documents/EUSPA_Visual_Identity_Guidelines_2026.pdf) · [Pitch.com — climate tech decks](https://pitch.com/blog/climate-tech-startups) · [Gamma — Aurora Ignition](https://gamma.app/ja/templates/aurora--ignition)

Aucun gabarit trouvé ne correspond tel quel à l'observation radar. La bonne réponse est donc une **identité construite** à partir de ces références, cohérente avec l'application, plutôt qu'un modèle du commerce.

---

## 2. Trois directions artistiques

### A. « Orbite » (inspiration NASA Earth Observatory et Hyperwall)
- **Principe :** fond quasi noir, une grande image satellite plein cadre par diapositive, titre blanc en surimpression, très peu de texte.
- **Forces :** spectaculaire et immédiatement « NASA ».
- **Faiblesses pour FloodScope :**
  - nos images radar sont en niveaux de gris et à 30 m : en plein cadre, elles paraissent pauvres ;
  - à Douala, il n'y a justement **pas** d'image de crue à montrer ;
  - le style ferait ressortir ce qui manque.

### B. « Salle de veille » (inspiration géospatial intelligence)
- **Principe :**
  - fond bleu nuit, cartes sombres, panneaux de données ;
  - bandeau de métadonnées (capteur, date, coordonnées) en police à chasse fixe ;
  - accents cyan, niveaux de risque en couleur d'alerte.
- **Forces :**
  - c'est exactement l'univers du produit ;
  - montre une ingénierie sérieuse ;
  - les captures de l'application s'y intègrent naturellement.
- **Faiblesses :** poussé trop loin, elle devient un cliché « IA » (lueurs, grilles néon). Il faut donc la discipliner.

### C. « Rapport de mission » (inspiration Copernicus, ESA, revues scientifiques)
- **Principe :** fond clair, grille éditoriale, figures numérotées avec légende et source, références en pied.
- **Forces :** crédibilité scientifique maximale, lisible sur tous les projecteurs.
- **Faiblesses :** peu mémorable ; le jury l'oublie entre deux équipes.

### Choix : B, disciplinée par la rigueur de C, sous le nom de « Carte de mission »
L'univers sombre de la salle de veille donne l'identité. Les règles du rapport scientifique (figures légendées, sources, incertitudes) donnent la crédibilité. C'est aussi **la continuité visuelle de l'application** : le jury reconnaît FloodScope pendant la démo, avec les mêmes polices et le même bleu nuit. **Le deck et le produit forment une seule identité.**

---

## 3. Système visuel « Carte de mission »

### Palette
Les couleurs d'alerte sont réservées aux niveaux de risque et aux zones exposées.

| Rôle | Couleur | Hex |
|---|---|---|
| Fond principal | Bleu abyssal | `#061A33` |
| Fond secondaire, panneaux | Bleu nuit (celui de l'application) | `#0B1F3A` |
| Fond de figure | Encre | `#0E2A4C` |
| Accent principal | Cyan | `#22C3E6` |
| Accent secondaire | Turquoise | `#1FB5A5` |
| Eau détectée | Bleu eau | `#3FA9F5` |
| Texte principal | Blanc | `#FFFFFF` |
| Texte secondaire | Bleu brume | `#B9C7D9` |
| Filets, grilles | Bleu ardoise | `#24405F` |
| Alerte : élevé, zones exposées (rare) | Corail brique | `#E0603C` |
| Alerte : modéré (rare) | Ambre | `#E3A33B` |
| Diapositives annexes (références) | Blanc cassé | `#F4F6F9` |

**Contrastes :** blanc sur `#061A33` ≈ 17:1 ; `#B9C7D9` sur `#061A33` ≈ 10:1 ; cyan sur `#061A33` ≈ 8:1. Le texte courant reste en blanc ou bleu brume, **jamais en cyan**.

### Typographie
Ce sont les polices de l'application, toutes libres de droits.
- **Archivo**, en 600 et 700 : titres.
- **Public Sans**, en 400 et 500 : texte.
- **IBM Plex Mono** : chiffres, coordonnées, métadonnées.

| Élément | Taille |
|---|---|
| Titres | 40 à 44 pt |
| Chiffres héros | 96 à 120 pt |
| Texte | 18 à 22 pt (16 pt minimum) |
| Légendes et sources | 11 à 12 pt |

### Grille et composants
- **Format :** 16:9, marges de 64 px, grille de 12 colonnes.
- **Bandeau de mission**, en haut à gauche de chaque diapositive, en IBM Plex Mono 11 pt bleu brume : `ZONE · CAPTEUR · DATE · RÉSOLUTION`. Par exemple : `YAGOUA 10.3°N 15.2°E · SENTINEL-1 · 18/10/2024 · 30 m`. C'est la signature visuelle du deck.
- **Pied :** les sources de la diapositive en 11 pt, et le numéro de diapositive en mono.
- **Cartouche de figure :** « Fig. n », une légende d'une ligne, la source.
- **Chiffre héros :** un seul par diapositive au plus, en IBM Plex Mono, avec son unité et son incertitude.
- **Étiquette de statut :** `RÉALISÉ` (turquoise) ou `ENVISAGÉ` (contour bleu brume, sans remplissage). C'est elle qui distingue honnêtement le fait du projet.
- **Icônes :** les icônes au trait de l'application (2 px), jamais d'icônes 3D.
- **Transitions :** fondu de 0,3 s entre sections, aucune transition à l'intérieur d'une section. **Une seule animation** dans tout le deck : le curseur avant / après de la diapositive 7, en fondu progressif.

### Interdits
Lueurs néon, grilles « hologramme », globes 3D génériques, images générées, dégradés arc-en-ciel, logos d'agences hors règles, chiffres sans source.

---

## 4. Plan narratif

| # | Section | Diapositive | Critère servi |
|---|---|---|---|
| 1 | Ouverture | Voir l'eau venir | Présentation |
| 2 | Problème | Deux crues, deux pays dans le pays | Pertinence, impact |
| 3 | Idée clé | Le radar arrive après la crue éclair | Créativité, validité |
| 4 | Stratégie | Le bon outil au bon endroit | Créativité |
| 5 | Données | Quinze sources ouvertes, une grille de 30 m | Pertinence |
| 6 | Science radar | Noire sur l'eau libre, brillante sous la forêt | Validité |
| 7 | Preuve 1 | Face à la carte officielle européenne | Validité |
| 8 | Preuve 2 | Pourquoi ce quartier et pas un autre | Validité, impact |
| 9 | Preuve 3 | 72 heures pour se préparer | Impact |
| 10 | Preuve 4 | 2050 : la mer gagne les bas-fonds | Impact |
| 11 | Ingénierie | De l'orbite à l'écran, chaque chiffre traçable | Validité |
| 12 | Démo | FloodScope en action | Présentation |
| 13 | Honnêteté | Ce que FloodScope ne prétend pas | Validité |
| 14 | Impact | Pour qui, et après | Impact |
| 15 | Annexe | Sources | Validité |

**L'arc :** un problème concret → l'idée qui retourne la contrainte → la méthode → **quatre preuves chiffrées** → la solidité technique → l'honnêteté → l'impact. Le jury ne lit que des chiffres réels, chacun relié à sa source.

---

## 5. Contenu intégral, diapositive par diapositive

Convention : le texte affiché est en `bloc de code`. Les notes orales visent environ 30 secondes par diapositive, soit 7 à 8 minutes au total, démo comprise.

### Diapositive 1 — Voir l'eau venir
**Objectif :** installer l'identité et la promesse en une seconde.

**Texte affiché**
```
FLOODSCOPE
Voir l'eau venir

Observer, comprendre, prévoir et anticiper les inondations au Cameroun
avec les satellites radar de la NASA et de l'ESA

NASA Space Apps Challenge 2026 · Défi « Dancing with the SARs » · Douala
[Nom de l'équipe] · [Prénoms des 5 membres]
```

**Visuels**
- **Fond :** image radar réelle du Logone coupée en deux par une ligne verticale fine.
  - À gauche : `avant.png` (sans crue, 21/06/2026, NISAR).
  - À droite : `apres.png` (19/10/2026), avec l'eau détectée superposée en bleu eau à 60 %.
- Le dégradé bleu abyssal sur le tiers gauche est assez opaque pour que le titre reste lisible.
- Logo FloodScope, celui de l'application avec ses vagues dans un carré, en haut à gauche.

**Disposition :** titre à gauche, en Archivo 72 pt ; sous-titre en Public Sans 24 pt ; ligne d'équipe en pied, en mono 12 pt. Bandeau de mission : `YAGOUA · NISAR BANDE L · 19/10/2026`.

**Références :** NISAR (NASA/ISRO), données ASF DAAC.

**Notes orales :** « Ce que vous voyez est réel : la plaine du Logone, à Yagoua, vue par NISAR, le nouveau satellite radar de la NASA et de l'agence spatiale indienne. À gauche en juin, à droite le 19 octobre : tout ce qui est bleu, c'est l'eau de crue que notre programme a détectée. FloodScope, c'est cela : voir l'eau venir. »

---

### Diapositive 2 — Deux crues, deux pays dans le pays
**Objectif :** montrer un vrai problème local, double, chiffré.

**Texte affiché**
```
DOUALA · crue éclair                     EXTRÊME-NORD · crue lente
3 000 à 4 000 mm de pluie par an         > 448 000 personnes touchées en 2024
L'eau monte en quelques heures,          Le Logone déborde
puis repart                              et reste des semaines

Deux régions, deux dynamiques : une seule méthode ne suffit pas.
```

**Visuels :** une carte du Cameroun en silhouette au centre, en bleu ardoise, avec deux points cyan pulsés une seule fois (Douala, Yagoua). Deux colonnes autour : à gauche une petite courbe de crue en pic, à droite une courbe en plateau. Ce sont les deux hydrogrammes de la page « Comment ça marche », repris en mini.

**Disposition :** symétrique, deux colonnes de chiffres héros en mono 64 pt, la carte au centre.

**Références**
- Pluie à Douala : IRD, *Water* (2022), environ 4 000 mm par an ; Direction de la météorologie nationale citée par IRIN (2015), de 3 000 à 3 800 mm.
- Extrême-Nord : UNICEF Cameroun, *Humanitarian Flash Update n° 7*, 31 janvier 2025 (plus de 448 000 personnes touchées en 2024) ; OCHA, 3 octobre 2024 (356 730 personnes à cette date).

**Notes orales :** « Le Cameroun connaît deux inondations très différentes. À Douala, l'une des villes les plus pluvieuses d'Afrique, une averse suffit à noyer des quartiers en quelques heures. Dans l'Extrême-Nord, en 2024, le Logone a débordé pendant des semaines, et plus de 448 000 personnes ont été touchées selon l'UNICEF. Les deux crues n'ont ni la même durée ni la même cause : on ne peut pas les traiter de la même façon. »

---

### Diapositive 3 — Le radar arrive après la crue éclair
**Objectif :** la diapositive pivot. Retourner la contrainte du défi en idée, et la rendre mémorable.

**Texte affiché**
```
Le radar repasse au mieux tous les 6 jours, souvent 12.
La crue de Douala dure quelques heures.

Montrer une « image de crue » à Douala serait malhonnête.
```

**Visuels :** la figure centrale du deck, une frise sur 24 jours en deux lignes.
- **Ligne Douala :** un pic étroit de hauteur d'eau, avec des marqueurs satellite (petits triangles cyan) à J0, J12 et J24 qui tombent tous à côté du pic.
- **Ligne Logone :** un plateau de plusieurs semaines, avec les mêmes marqueurs qui tombent dedans, cerclés de turquoise.
- C'est la reprise vectorielle de l'hydrogramme de l'application.

**Disposition :** frise sur toute la largeur, aux deux tiers inférieurs. Texte en haut à gauche, en Archivo 40 pt.

**Références**
- ESA, *Sentinel-1 Facts and figures* (6 jours à deux satellites).
- Copernicus Data Space, configuration orbitale Sentinel-1C/1D (juin 2026).
- NASA, *NISAR* (cycle de répétition de 12 jours, lancement le 30 juillet 2025).

**Notes orales :** « Voici la contrainte qui a guidé tout notre projet. Un satellite radar repasse au mieux tous les six jours, souvent douze ; en 2024, un seul Sentinel-1 fonctionnait. À Douala, la crue dure quelques heures : le satellite arrive presque toujours après. Dans l'Extrême-Nord, la crue dure des semaines : il la voit à coup sûr. Nous avons donc refusé de fabriquer une image de crue de Douala. »

---

### Diapositive 4 — Le bon outil au bon endroit
**Objectif :** présenter la stratégie et les quatre modules.

**Texte affiché**
```
EXTRÊME-NORD — le radar voit la crue
01 CONSTATER    Cartographier l'eau, avant / après
                Vérifier face à la carte officielle

DOUALA — le radar ne la voit pas
02 COMPRENDRE   Quels quartiers, et pourquoi
03 PRÉVENIR     Le risque des 72 prochaines heures
04 ANTICIPER    La montée de la mer jusqu'en 2100
```

**Visuels :** deux bandes horizontales ; celle du haut porte l'icône radar, celle du bas les icônes carte, pluie et vague. Chaque module porte l'étiquette `RÉALISÉ`. Une flèche fine relie la bande du haut à celle du bas, avec la mention « méthode validée ».

**Disposition :** deux registres empilés, numéros en mono 48 pt cyan, intitulés en Archivo.

**Références :** aucune.

**Notes orales :** « Notre réponse tient en une règle : utiliser le radar là où il est utile, et dire clairement où il ne l'est pas. Dans l'Extrême-Nord, on constate et on vérifie. Cela valide notre chaîne de traitement. À Douala, on utilise d'autres données spatiales pour comprendre quels quartiers sont exposés, prévoir à 72 heures et projeter la montée de la mer. Les quatre modules sont développés et fonctionnent sur données réelles. »

---

### Diapositive 5 — Quinze sources ouvertes, une grille de 30 m
**Objectif :** montrer la richesse et la pertinence des données, dominées par la NASA.

**Texte affiché**
```
15 jeux de données ouverts → une même grille de 30 m

RADAR        NISAR GCOV · OPERA RTC-S1 · OPERA DSWx-S1
EAU & CIEL   GPM IMERG · Open-Meteo prévision & marine · NASA Sea Level Projection Tool
TERRAIN      Copernicus DEM · HAND · ESA WorldCover · Global Mangrove Watch
SOCIÉTÉ      WorldPop · OpenStreetMap · 45 références d'impact (OCHA, presse)
VÉRITÉ       Copernicus EMS EMSR772 · EMSR779

Chaque fichier : source, date, empreinte SHA-256.
```

**Visuels :** une « constellation » en cinq anneaux concentriques. Au centre, un carré de 30 m stylisé, la grille commune. Chaque jeu de données est un point dans son anneau : les points NASA en cyan plein, les autres en contour. Une légende indique « NASA » et « autres agences / ouvertes ».

**Disposition :** constellation à droite, aux deux tiers de la largeur. Liste à gauche, en Public Sans 18 pt, avec les noms de familles en mono.

**Références :** Huffman et al., GPM IMERG ; NASA JPL OPERA ; ESA WorldCover 2021 (Zanaga et al., 2022) ; Global Mangrove Watch v3 (Bunting et al., 2022) ; WorldPop ; Copernicus DEM GLO-30 ; HAND GLO-30 (ASF) ; IPCC AR6 / NASA Sea Level Projection Tool.

**Notes orales :** « Tout repose sur des données ouvertes, en majorité de la NASA : NISAR, les produits OPERA du JPL, la pluie GPM IMERG et l'outil de projection du niveau de la mer. Nous les ramenons toutes sur une grille commune de 30 mètres, pour que chaque pixel désigne le même carré de terrain dans toutes les couches. Chaque fichier est enregistré avec son empreinte SHA-256 : chaque chiffre de cette présentation remonte à sa source. »

---

### Diapositive 6 — Noire sur l'eau libre, brillante sous la forêt
**Objectif :** montrer la maîtrise de la physique radar et l'apport propre de NISAR (créativité et validité).

**Texte affiché**
```
EAU LIBRE                         EAU SOUS LA VÉGÉTATION
Réflexion spéculaire              Double rebond eau → tige
→ signal perdu → pixel NOIR       → signal renforcé → pixel BRILLANT

Sentinel-1 · bande C · 5,6 cm     NISAR · bande L · 24 cm
voit l'eau libre                  traverse le feuillage

Règles : assombrissement > 3 dB et seuil d'Otsu plafonné ·
hausse HH > 3 dB et hausse HH/HV > 3 dB en zone végétale basse
```

**Visuels :** deux schémas en coupe, au trait cyan sur fond encre.
- **À gauche :** une onde arrive sur une surface d'eau lisse et repart à l'opposé du satellite ; le pixel résultant est noir.
- **À droite :** une onde traverse un couvert de végétation, frappe l'eau, rebondit sur une tige et revient vers le satellite ; le pixel résultant est blanc.
- Sous chaque schéma, un vrai extrait radar en vignette (rognage de `apres.png`).

**Disposition :** deux colonnes égales ; la ligne « Règles » est en pied, en mono 14 pt.

**Références**
- Otsu (1979), *A threshold selection method from gray-level histograms*, IEEE Trans. SMC.
- Hess, Melack & Simonett (1990), *Radar detection of flooding beneath the forest canopy*, Int. J. Remote Sensing.
- NASA/JPL, *NISAR mission* (bande L de 24 cm).

**Notes orales :** « Sur le radar, une eau calme réfléchit le signal comme un miroir : il ne revient pas, le pixel est noir. Mais sous la végétation, l'onde rebondit entre l'eau et les tiges et revient renforcée : le pixel devient brillant. Sentinel-1, en bande C, voit mal ce second cas. NISAR, en bande L avec une onde de 24 centimètres, traverse le feuillage. Nous avons codé les deux règles. Sans le contrôle du rapport entre polarisations, nous détections 674 km² de végétation inondée, ce qui est irréaliste ; nous l'avons corrigé. »

---

### Diapositive 7 — Face à la carte officielle européenne
**Objectif :** la preuve la plus forte, une validation indépendante.

**Texte affiché**
```
Crue du Logone · octobre 2024

75 %  précision — quand nous disons « eau », c'est de l'eau 3 fois sur 4
56 %  rappel — part de l'eau officielle retrouvée
F1 0,64

Référence : Copernicus EMS EMSR772 · 24/10/2024
```

**Visuels**
- **Grande carte** de la zone de Yagoua, dans un cadre « Fig. 1 », en trois couleurs :
  - eau trouvée par les deux (turquoise) ;
  - eau officielle seule (contour bleu brume) ;
  - eau FloodScope seule (cyan hachuré).
- **Animation unique du deck :** fondu d'`avant.png` vers `apres.png` sous la carte.
- **Vignette en bas à droite :** NISAR, 19/10/2026 : 1 074 ha d'eau libre et **1 109 ha d'eau sous végétation**, avec l'étiquette « contrôle croisé, pas une validation ».

**Disposition :** carte sur 60 % à gauche, chiffres héros empilés à droite en mono 96 pt.

**Références :** Copernicus Emergency Management Service, EMSR772 ; NASA JPL OPERA RTC-S1 et DSWx-S1.

**Notes orales :** « Pour la crue d'octobre 2024, le service européen d'urgence Copernicus a publié une carte officielle. Nous nous y sommes comparés. Précision : 75 %, donc quand nous disons "eau", c'est de l'eau trois fois sur quatre. Rappel : 56 % ; ce qui manque est surtout de l'eau sous la végétation, que la bande C voit mal. C'est précisément là que NISAR apporte quelque chose : en octobre 2026, il voit plus de 1 100 hectares d'eau sous la végétation. Faute de carte officielle en 2026, nous présentons ce dernier résultat comme un contrôle croisé, pas comme une validation. »

> Question probable du jury, sur novembre 2024 : précision de 39 % et rappel de 26 %. Réponse : c'était la décrue, avec 24 km² d'eau officielle contre 89 en octobre, une eau fragmentée et souvent sous couvert végétal. Nous la publions telle quelle dans l'application.

---

### Diapositive 8 — Pourquoi ce quartier et pas un autre
**Objectif :** montrer le modèle d'exposition, son explicabilité et sa validation honnête.

**Texte affiché**
```
92 quartiers · 11 indicateurs · 45 signalements réels

76 / 100
Sur des quartiers jamais vus, un quartier inondé est classé
au-dessus d'un quartier épargné 76 fois sur 100 (AUC 0,757)

Le plus prédictif : les habitants à moins de 2 m au-dessus d'un cours d'eau
```

**Visuels**
- **À gauche :** capture réelle de l'écran Quartiers, la carte des scores en bleus (Fig. 2).
- **À droite :** capture de la fiche Bonadouma, avec l'anneau 92 et le profil radar (Fig. 3).
- **Sous les captures :** une réglette « 50 = hasard ; 76 = FloodScope » en mono.

**Disposition :** deux captures inclinées de 0°, sans perspective et avec une ombre légère ; le chiffre héros 76 au centre-haut.

**Références**
- Hauteur au-dessus du drainage (HAND) : Rennó et al. (2008), *Remote Sensing of Environment* ; produit HAND GLO-30 (ASF).
- Ngongo et al. (2017), *Journal of Environmental Planning and Management* : les inondations de Douala sont liées à l'urbanisation et à l'aménagement plus qu'à l'évolution des pluies.

**Notes orales :** « À Douala, nous avons découpé la ville en 92 quartiers et calculé onze indicateurs : hauteur au-dessus des cours d'eau, bâti, caniveaux, densité, mangroves perdues. Une régression logistique apprend, à partir de 45 signalements de presse et de l'OCHA, quels quartiers sont touchés. Pourquoi un modèle simple ? Un modèle plus puissant atteignait 0,88, mais tombait à 0,59 sur des quartiers jamais vus : il apprenait par cœur. Le nôtre obtient 0,76 sur des quartiers jamais vus. C'est cohérent avec la littérature : à Douala, c'est l'urbanisation des zones basses qui explique les inondations. »

---

### Diapositive 9 — 72 heures pour se préparer
**Objectif :** montrer un modèle opérationnel, ses entrées et sa fiabilité réelle.

**Texte affiché**
```
PLUIE prévue (Open-Meteo, recalée sur NASA IMERG)
MARÉE (8 ondes harmoniques, erreur 11 cm)              → risque de la ville
SOL déjà saturé (pluie des 5 jours précédents)         × exposition du quartier
                                                       = niveau à +24 / +48 / +72 h

Appris sur 2015-2026 · 9 inondations documentées
6 sur 9 retrouvées au moins en « modéré » · ~15 jours d'alerte élevée par saison
```

**Visuels**
- **En haut :** un schéma à deux étages, avec trois entrées → logistique ville → × exposition → niveau.
- **En bas :** le graphique réel « Pluie et inondations à Douala depuis 2015 » (Fig. 4), avec ses 9 points d'inondation et le seuil de 92,7 mm.
- **En vignette :** la capture du panneau « Pourquoi ce niveau », avec les valeurs prévues et habituelles.

**Disposition :** schéma sur le tiers supérieur, graphique sur toute la largeur, vignette en surimpression à droite.

**Références**
- Huffman et al., GPM IMERG (NASA GES DISC).
- Open-Meteo (CC BY 4.0).
- Analyse harmonique de la marée : méthode classique des constituantes M2, S2, N2, K1, O1, Q1, M4, MS4 (Pugh, *Tides, Surges and Mean Sea-Level*, 1987).

**Notes orales :** « La prévision combine trois ingrédients : la pluie prévue, recalée sur les mesures satellite de la NASA ; la marée, reconstruite à partir de huit ondes astronomiques avec une erreur de onze centimètres ; et la pluie des jours précédents, parce qu'un sol saturé n'absorbe plus. Le modèle apprend sur onze ans et neuf inondations documentées. En validation croisée, il retrouve six épisodes sur neuf au moins en modéré, avec environ quinze jours d'alerte élevée par saison. C'est pourquoi nous l'appelons prévision expérimentale. »

---

### Diapositive 10 — 2050 : la mer gagne les bas-fonds
**Objectif :** montrer l'impact de long terme, une méthode explicable et une incertitude affichée.

**Texte affiché**
```
Plus haute marée 2026 (1,18 m) + montée de la mer du GIEC
Zone basse ET reliée à l'estuaire

             Aujourd'hui   2050 (SSP2-4.5)   2100 (SSP5-8.5)
Surface      746 ha        826 ha            1 547 ha
Habitants    5 442         8 036             51 791
                                             (médianes GIEC)

Mangroves 1996 → 2020 : +203 ha / −183 ha → aucune perte projetée
```

**Visuels**
- **À gauche :** la carte réelle de Projection 2050, avec les zones basses en corail sur fond sombre (Fig. 5). C'est le seul usage important de la couleur d'alerte dans le deck.
- **À droite :** la courbe 2020-2100 de l'application, médiane et bande d'incertitude (Fig. 6).
- **En pied :** un mini-schéma de la « baignoire connectée », avec l'eau qui se propage depuis l'estuaire de case en case et une cuvette isolée barrée.

**Disposition :** carte et courbe côte à côte ; tableau en mono 20 pt sous la courbe.

**Références**
- Fox-Kemper et al. (2021), IPCC AR6 WG1, chapitre 9.
- NASA Sea Level Projection Tool.
- Global Mangrove Watch v3 (Bunting et al., 2022).
- Copernicus DEM GLO-30.

**Notes orales :** « Pour 2050, nous partons de la plus haute marée prévue cette année et ajoutons la montée de la mer projetée par le GIEC. Une zone n'est comptée que si elle est basse et reliée à l'estuaire : on n'inonde pas des cuvettes isolées. Aujourd'hui, environ 5 400 habitants vivent sous ce niveau ; en 2050, plus de 8 000 ; en 2100, dans le scénario d'émissions fortes, plus de 50 000. Nous avons aussi mesuré les mangroves : leur surface est stable entre 1996 et 2020. Nous n'avons donc pas inventé de scénario de perte. »

---

### Diapositive 11 — De l'orbite à l'écran, chaque chiffre traçable
**Objectif :** montrer l'architecture et le sérieux de l'ingénierie.

**Texte affiché**
```
COLLECTE & ANALYSE        SERVEUR                      APPLICATION
Python 3.14 · Docker      PostgreSQL + PostGIS         React · TypeScript
détection, modèles,       FastAPI · 31 routes          MapLibre · FR / EN
prévision, projections    nginx (CSP, limitation)      accessible (motifs + couleurs)
645 contrôles qualité     7 chargeurs « tout ou rien »

Règle des deux personnes · journal d'audit · 204 tests serveur · 10 tests interface
```

**Visuels :** un diagramme de flux horizontal en trois blocs (style de la palette, filets bleu ardoise), avec des flèches cyan. Au-dessus du premier bloc, une icône satellite ; sous chaque bloc, une ligne de garanties (empreintes, transactions, en-têtes de sécurité).

**Disposition :** diagramme centré sur toute la largeur, garanties en mono 14 pt en pied.

**Références :** aucune. Les chiffres viennent du dépôt du projet ; les tests ont été exécutés le 15/11/2026.

**Notes orales :** « Derrière l'interface, il y a une vraie chaîne d'ingénierie. Le pipeline Python, conteneurisé, détecte l'eau, entraîne les modèles et produit des fichiers contrôlés : 645 vérifications automatiques. Le serveur les charge en base géographique selon une règle de tout ou rien : à la moindre incohérence, rien n'est écrit. Chaque signalement d'inondation doit être vérifié par une seconde personne, et chaque action est journalisée. Plus de deux cents tests automatisés couvrent l'ensemble. »

---

### Diapositive 12 — FloodScope en action
**Objectif :** la démonstration, en direct ou par captures.

**Texte affiché**
```
Démonstration
1 Observer le Logone   2 Trouver son quartier   3 Lire la prévision   4 Voir 2050
```

**Visuels :** une mosaïque de quatre captures réelles, en 2 × 2 sur fond abyssal (Fig. 7 à 10) :
1. comparateur radar avant / après (Observation radar, octobre 2024) ;
2. Quartiers, avec la recherche « Bonamoussadi » et sa fiche ouverte ;
3. Prévision 72 h, avec « Pourquoi ce niveau » ;
4. Projection 2050, avec la carte et la courbe.

Pour la démo en direct, cette diapositive reste à l'écran pendant le changement de fenêtre.

**Disposition :** mosaïque à gouttières de 16 px, numéros en mono cyan dans un coin de chaque capture.

**Références :** aucune.

**Notes orales (parcours de démo, 90 secondes) :**
1. Accueil : « Les trois vignettes sont des données réelles. »
2. Observation radar, octobre 2024 : faire glisser le curseur ; « le noir qui s'étend, c'est l'eau ».
3. Quartiers : taper « bonaberi » sans accent, ouvrir la fiche, lire le profil.
4. Prévision : « Pourquoi ce niveau », avec la pluie prévue face à une journée habituelle.
5. Projection : passer de 2050 à 2100 en SSP5-8.5.

---

### Diapositive 13 — Ce que FloodScope ne prétend pas
**Objectif :** la crédibilité par l'honnêteté (critère validité). Les jurys scientifiques la récompensent.

**Texte affiché**
```
Pas un système d'alerte officiel — il renvoie aux consignes des autorités
Prévision expérimentale — 6 épisodes sur 9 retrouvés
Quartiers dessinés par Voronoï — faute de limites officielles
Relief à ±1 m (modèle de surface) — digues et affaissement ignorés
NISAR 2026 — contrôle croisé, pas encore de validation officielle
```

**Visuels :** cinq lignes avec un pictogramme au trait ; une fine règle verticale bleu brume à gauche. Aucune couleur d'alerte.

**Disposition :** liste aérée, centrée verticalement, en Public Sans 22 pt.

**Références :** aucune.

**Notes orales :** « Nous affichons nos limites dans l'application elle-même. FloodScope n'est pas un système d'alerte officiel. La prévision est expérimentale. Les quartiers sont approximés faute de limites officielles. Le relief a une erreur d'environ un mètre. Et les résultats NISAR de 2026 attendent une carte officielle pour être validés. Chaque chiffre que vous avez vu est mesuré sur ce que les modèles n'avaient jamais vu. »

---

### Diapositive 14 — Pour qui, et après
**Objectif :** l'impact et les perspectives, en distinguant le réalisé de l'envisagé.

**Texte affiché**
```
HABITANTS                MAIRIES & COMMUNAUTÉ URBAINE     SECOURS, ONG, OCHA
Mon quartier est-il      Où curer et investir             Où et quand
exposé ? Et demain ?     en priorité ?                    se prépositionner ?
                    Accès libre, français et anglais

ENVISAGÉ
Prévision automatique chaque matin · Validation NISAR dès une carte officielle 2026
Partenariat avec la Communauté urbaine de Douala · Extension à d'autres villes côtières
```

**Visuels**
- **En haut :** trois cartes publiques avec une icône au trait (personne, bâtiment, croix).
- **En bas :** un bandeau « Envisagé » sur fond panneau, avec l'étiquette `ENVISAGÉ` en contour ; chaque élément est précédé d'un point bleu brume, pas d'une coche.

**Disposition :** trois colonnes sur la moitié haute ; feuille de route sur un ruban horizontal en bas.

**Références :** aucune. Ces publics correspondent au cahier des charges, section 1.4.

**Notes orales :** « FloodScope s'adresse à trois publics :
- les habitants, qui veulent savoir si leur quartier est exposé ;
- les mairies, qui doivent choisir où curer les caniveaux et investir ;
- les secours et les ONG, qui doivent se prépositionner.

L'accès est libre, en français et en anglais, parce que les données sont publiques. Ce qui suit n'est pas encore fait, et nous le disons :
- automatiser la prévision chaque matin ;
- valider NISAR dès qu'une carte officielle existera ;
- et surtout présenter l'outil à la Communauté urbaine de Douala. »

**Phrase de clôture :** « À Douala, le satellite ne verra jamais la crue. Mais il peut aider à voir l'eau venir. »

---

### Diapositive 15 — Sources (annexe, fond blanc cassé)
**Objectif :** la rigueur. Elle n'est pas présentée à l'oral, mais reste disponible pour les questions.

**Texte affiché (12 pt, deux colonnes)**
```
Données
NASA/ISRO NISAR L2 GCOV — ASF DAAC · NASA JPL OPERA RTC-S1, DSWx-S1 · NASA GPM IMERG (Huffman et al.) ·
NASA Sea Level Projection Tool · Copernicus DEM GLO-30 · HAND GLO-30 (ASF) · ESA WorldCover 2021 (Zanaga et al., 2022) ·
Global Mangrove Watch v3 (Bunting et al., 2022) · WorldPop · OpenStreetMap (ODbL) · Open-Meteo (CC BY 4.0) ·
Copernicus EMS EMSR772, EMSR779

Méthodes
Otsu N. (1979) IEEE Trans. Systems, Man, and Cybernetics 9(1) · Hess L., Melack J., Simonett D. (1990) Int. J. Remote Sensing ·
Rennó C. et al. (2008) Remote Sensing of Environment · Fox-Kemper B. et al. (2021) IPCC AR6 WG1 ch. 9 ·
Pugh D. (1987) Tides, Surges and Mean Sea-Level

Contexte
Ngongo et al. (2017) J. Environmental Planning and Management 60 · UNICEF Cameroun, Flash Update n° 7 (31/01/2025) ·
OCHA Cameroun (03/10/2024) · ESA, Sentinel-1 Facts and figures · Copernicus Data Space, configuration orbitale S1C/S1D (2026)
```

**À vérifier avant impression :** les références de méthode (volume et pages exacts) sont données de mémoire. Les auteurs et les années sont sûrs ; il faut confirmer volume et pages, ou les retirer.

---

## 6. Le dépôt de 7 diapositives (jugement mondial)

| Dépôt | Diapositive source | Adaptation |
|---|---|---|
| 1 | 1 | Ajouter « Équipe : [nom] · [membres] · Défi : Dancing with the SARs », exigés par le guide |
| 2 | 3 | Fusionner avec la 2 : ajouter les deux chiffres de contexte en haut |
| 3 | 6 + 5 | Physique radar, avec en pied « 15 jeux de données ouverts, dont NISAR, OPERA, IMERG » |
| 4 | 7 | Inchangée |
| 5 | 8 + 9 | Moitié quartiers (AUC 0,76), moitié prévision (graphique pluie) |
| 6 | 10 | Inchangée |
| 7 | 14 | Ajouter la ligne « Données ouvertes NASA et ESA : ce qui a rendu FloodScope possible », exigée par le guide |

---

## 7. Captures à produire, avec l'application chargée en vraies données
Toutes en 1920 × 1080, thème de l'application, sans curseur. Je peux les produire automatiquement.

1. Observation radar, octobre 2024 : comparateur avec le curseur à 50 %, sans le panneau Calques.
2. Observation radar, octobre 2026 : vignette contrôle croisé et surfaces.
3. Quartiers : carte des scores seule (Fig. 2).
4. Fiche Bonadouma : anneau et profil radar (Fig. 3).
5. Recherche « bonaberi » ouverte sur la fiche Bonabéri.
6. Prévision : « Pourquoi ce niveau » (Fig. 4 bis).
7. Graphique « Pluie et inondations depuis 2015 » (Fig. 4).
8. Projection 2050 : carte en SSP2-4.5 médiane (Fig. 5), et carte en 2100 SSP5-8.5.
9. Courbe 2020-2100 (Fig. 6).
10. Accueil complet.
11. Carte de validation à trois couleurs (Fig. 1) : à produire à partir de `carte_FUSION.tif` et de la couche EMSR772. **C'est une figure nouvelle**, que la chaîne de validation existante permet de générer.

---

## 8. Garde-fous scientifiques appliqués
- Aucun chiffre n'est arrondi à la hausse. Les AUC, précisions et rappels sont ceux des fichiers `modele.json` et `evenement.json`.
- Le réalisé et l'envisagé sont séparés par des étiquettes visibles : diapositive 4 (tout réalisé), diapositive 14 (bandeau envisagé).
- La revisite des satellites est corrigée : 6 à 12 jours, et non « 12 jours » sans nuance.
- Le chiffre de l'Extrême-Nord vient de l'UNICEF au 31/01/2025, et il est daté.
- La pluie de Douala est donnée comme une fourchette (3 000 à 4 000 mm), et non comme un chiffre unique, car les sources divergent.
- Les résultats NISAR 2026 ne sont **jamais** présentés comme validés.
- NASA POWER, téléchargé mais non utilisé, n'apparaît pas.
