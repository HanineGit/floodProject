# Guide Git du projet floodProject

Toutes les commandes se lancent dans le terminal de VS Code, ouvert dans le dossier `hackathon`.

| Branche | Contenu |
|---|---|
| `main` | Version de référence. On n'y travaille jamais directement. |
| `feature/pipeline-donnees` | Pipeline de données, cahier des charges (votre branche) |
| `feature/socle-backend` | API, base de données, Nginx (équipe backend) |

---

## 1. Se repérer

```powershell
git branch --show-current     # branche sur laquelle je suis
git status                    # fichiers modifiés, ajoutés, non suivis
git log --oneline -10         # 10 derniers commits
git branch -a                 # toutes les branches, locales et sur GitHub
```

---

## 2. Récupérer le travail d'un collaborateur

### 2.1 Voir ce qui a changé sur GitHub, sans rien modifier chez soi

```powershell
git fetch origin
git log --oneline HEAD..origin/feature/socle-backend    # commits du backend que je n'ai pas encore
git diff --stat HEAD origin/feature/socle-backend       # fichiers concernés
```

### 2.2 Un collaborateur a poussé sur ma branche

```powershell
git pull
```

### 2.3 Intégrer dans ma branche le travail poussé sur une autre branche

Exemple : le backend a poussé de nouveaux commits sur `feature/socle-backend`.

```powershell
git fetch origin
git merge origin/feature/socle-backend
git push
```

### 2.4 Travailler directement sur la branche d'un collaborateur

```powershell
git fetch origin
git switch feature/socle-backend      # crée la branche locale et la relie à celle de GitHub
git pull                              # les fois suivantes
git switch feature/pipeline-donnees   # revenir sur ma branche
```

Si Git refuse de changer de branche (« would be overwritten »), il reste des modifications non enregistrées : les enregistrer (section 3) ou les mettre de côté (section 5).

---

## 3. Envoyer mon travail sur une branche

### 3.1 Sur ma branche existante

```powershell
git status                                   # vérifier les fichiers modifiés
git add pipeline/ingest.py pipeline/config.yaml   # ajouter les fichiers UN PAR UN ou par dossier
git status                                   # vérifier la liste « Changes to be committed »
git commit -m "feat(pipeline): description courte de la modification"
git push
```

### 3.2 Sur une nouvelle branche, pour une nouvelle tâche

```powershell
git fetch origin
git switch -c feature/export-contrat origin/main   # nouvelle branche à partir de main
# ... travailler, puis :
git add <fichiers>
git commit -m "feat(pipeline): export au format du contrat de données"
git push -u origin feature/export-contrat          # -u : uniquement au premier envoi
```

Ensuite, sur GitHub, ouvrir une **pull request** de la nouvelle branche vers `main` pour la relecture.

### 3.3 Format des messages de commit

`type(portée): description`, par exemple :

| Type | Usage |
|---|---|
| `feat` | nouvelle fonctionnalité |
| `fix` | correction |
| `docs` | documentation |
| `chore` | configuration, outillage |
| `test` | tests |

---

## 4. Résoudre un conflit

Un conflit apparaît quand deux personnes ont modifié les mêmes lignes d'un fichier.

```powershell
git merge origin/feature/socle-backend
# CONFLICT (content): Merge conflict in <fichier>
git status                     # liste des fichiers en conflit
```

1. Ouvrir le fichier dans VS Code : les zones en conflit sont encadrées par `<<<<<<<`, `=======` et `>>>>>>>`.
2. Choisir avec les boutons de VS Code : « Accept Current » (ma version), « Accept Incoming » (la leur) ou « Accept Both ».
3. Puis :

```powershell
git add <fichier>
git commit --no-edit
git push
```

Pour abandonner la fusion et revenir à l'état d'avant :

```powershell
git merge --abort
```

---

## 5. Mettre de côté un travail en cours

```powershell
git stash push -m "travail en cours"   # met les modifications de côté
git stash list                         # voir ce qui est de côté
git stash pop                          # les récupérer
```

---

## 6. Annuler

| Situation | Commande |
|---|---|
| Retirer un fichier ajouté par erreur avant le commit | `git restore --staged <fichier>` |
| Annuler mes modifications d'un fichier (définitif) | `git restore <fichier>` |
| Corriger le message du dernier commit, pas encore poussé | `git commit --amend -m "nouveau message"` |
| Annuler le dernier commit, pas encore poussé, en gardant les fichiers | `git reset HEAD~1` |
| Annuler un commit déjà poussé | `git revert <identifiant du commit>` puis `git push` |

Ne jamais utiliser `git push --force` sur une branche partagée.

---

## 7. Règles de sécurité

- **Ne jamais utiliser `git add .`** : il ajouterait les PDF, les données et les fichiers temporaires. Nommer les fichiers ou les dossiers.
- **Ne jamais commiter** `.env`, le dossier `data/`, les PDF (dont l'article Bruckmann, sous droits) ni les fichiers `~$...` d'Office.
- **Toujours relire `git status`** avant `git commit`.
- **Toujours faire `git fetch origin`** avant de créer une branche ou de fusionner.
- En cas de doute, ne rien lancer et demander : la plupart des erreurs se rattrapent tant que rien n'est poussé.
