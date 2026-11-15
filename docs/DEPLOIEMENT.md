# Déployer FloodScope en ligne

Tout ce qu'il faut est dans [`deploiement/`](../deploiement/). **Rien ne change pour le poste de développement** :
le déploiement s'ajoute par un fichier de surcharge Docker, sans modifier `docker-compose.yml` ni la configuration
nginx du backend.

## Ce qui change en production
| | En local | En ligne |
|---|---|---|
| Adresse | `http://localhost` | `https://<domaine>` |
| Entrée | nginx publie le port 80 | **Caddy** publie 80 et 443, obtient le certificat HTTPS, relaie vers nginx |
| Mode de l'API | `dev` (documentation `/api/v1/docs` visible) | `prod` (documentation masquée, jeu d'exemple refusé) |
| Secrets | `.env` du poste | `.env` **neuf**, généré sur le serveur |
| Prévision | relancée à la main | **chaque matin à 5 h UTC** (6 h à Douala) |
| Sauvegarde | — | **chaque nuit**, 14 jours conservés |

## Option A — Lien temporaire depuis le PC (démo du jour, 15 minutes)
À utiliser si le jury veut tester l'application aujourd'hui et que le serveur n'est pas prêt.
1. Installer `cloudflared` (outil gratuit de Cloudflare) et lancer `cloudflared tunnel --url http://localhost:80`.
   Il affiche une adresse `https://….trycloudflare.com`.
2. Ajouter cette adresse dans `.env` : `CORS_ORIGINS=http://localhost,https://….trycloudflare.com`, puis
   `docker compose up -d api` (sinon la connexion à l'administration est refusée).

Limites : le lien ne marche que tant que le PC est allumé ; tous les visiteurs partagent la limite de requêtes
(60 par minute), ce qui suffit pour un jury mais pas pour le public.

## Option B — Serveur durable (environ 1 h 30)

### 1. Créer le serveur
Avec les crédits des partenaires (Azure ou Google Cloud) :
- **Azure** : Machine virtuelle, Ubuntu Server 24.04, taille **B2s** (2 processeurs, 4 Go).
- **Google Cloud** : Compute Engine, Ubuntu 24.04, type **e2-medium** (2 processeurs, 4 Go), disque 30 Go.

Ouvrir seulement les ports **22** (SSH, idéalement limité à votre adresse), **80** et **443**.

### 2. Le nom de domaine
Chez GoDaddy (offre partenaire), créer un enregistrement **A** : `floodscope` (ou `@`) → adresse IP du serveur.
Attendre qu'il réponde : `ping floodscope.mondomaine.org` doit renvoyer l'adresse du serveur.

### 3. Sur le poste de développement
```bash
python deploiement/preparer_donnees.py      # crée donnees_serveur.zip (15 Mo, sans les images radar brutes)
scp donnees_serveur.zip <utilisateur>@<ip>:~
```

### 4. Sur le serveur
```bash
git clone <adresse du dépôt GitHub> floodscope && cd floodscope
git checkout <branche fusionnée>
mv ~/donnees_serveur.zip .
sudo sh deploiement/installer.sh floodscope.mondomaine.org
```
Le script installe Docker, génère les secrets, compile l'interface, démarre la plateforme, **vérifie puis charge**
les données (il s'arrête au moindre écart, sans rien écrire), et programme la prévision et la sauvegarde.

### 5. Créer les comptes
```bash
docker compose -f docker-compose.yml -f deploiement/docker-compose.prod.yml run --rm api \
  python -m app.outils.creer_utilisateur --email <email> --role admin
```
Deux comptes au moins (règle des deux personnes). Puis, dans l'administration : publier les 4 épisodes et
vérifier les références d'impact.

### 6. Vérifier
- `https://<domaine>` s'ouvre avec le cadenas ; « Service en ligne » en haut à droite.
- `https://<domaine>/api/v1/health` renvoie `"statut":"ok"`.
- La prévision affiche la date du jour ; l'Observation radar montre les 4 épisodes.
- `https://<domaine>/api/v1/docs` renvoie 404 (documentation masquée en production : c'est voulu).

## Ensuite
| Action | Commande (sur le serveur, dans `floodscope/`) |
|---|---|
| Mettre à jour le code | `git pull`, puis relancer `sudo sh deploiement/installer.sh <domaine>` (les secrets existants sont conservés) |
| Actualiser la prévision à la main | `sh deploiement/actualiser_prevision.sh` |
| Sauvegarder | `sh deploiement/sauvegarder.sh` (fichiers dans `/var/backups/floodscope`) |
| Voir les journaux | `docker compose -f docker-compose.yml -f deploiement/docker-compose.prod.yml logs -f api` |
| Tout arrêter | même préfixe, puis `down` (les données restent dans le volume) |

## Points de vigilance
- **La prévision doit retélécharger la météo** (`ingest D11 D12`) avant `forecast` : sinon elle réutilise la
  dernière météo téléchargée tout en affichant la date du jour. `actualiser_prevision.sh` le fait ; le script
  `scripts/actualiser` du backend ne le fait pas encore.
- **Ne jamais copier le `.env` du poste** sur le serveur : `installer.sh` en crée un avec des secrets neufs.
- `donnees_serveur.zip` contient des données publiques, mais pas de secrets : il peut transiter par `scp`.
