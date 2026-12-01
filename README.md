# Projet DevOps : pipeline CI/CD de l'API « Gestion des tâches »

**Introduction au DevOps, ISG Sousse, 3LIG, 2026/2027**<br>
**Groupe 2 (3LIG G2), équipe 1 :** Omar Boukhris, Omar Boulila, Ahmed Bouabid

Application : une petite API REST Node.js / Express de gestion des tâches, conteneurisée avec Docker et livrée par trois pipelines Jenkins.

## Architecture

```
 feature/*  --PR-->  dev  --PR-->  main  --tag vX.Y.Z-->  version
     |                |                         |
 Pipeline 1        Pipeline 2               Pipeline 3
 Build & Smoke     Build complet            Build versionné
 (sur la PR)       (push sur dev)           (archive + déploiement :8081)
```

| Pipeline Jenkins | Déclencheur | Jenkinsfile | Runtimes |
|---|---|---|---|
| `1-PR-Build-Smoke` | Ouverture ou mise à jour d'une Pull Request vers `dev` | `jenkins/Jenkinsfile.pr` | Node 24 |
| `2-Dev-Build-Complet` | Push sur la branche `dev` | `jenkins/Jenkinsfile.dev` | Node 22, 24, 26 en parallèle |
| `3-Release-Build-Versionne` | Création d'un tag `vX.Y.Z` | `jenkins/Jenkinsfile.release` | Node 22, 24, 26 en parallèle |

Chaque pipeline contient les stages : **Checkout → Setup → Build → Run (Docker) → Smoke Test → Archive Artifacts → Cleanup** (le pipeline de version ajoute **Deploy**).

## Contenu du dépôt

| Fichier | Rôle |
|---|---|
| `src/app.js`, `src/server.js` | Code de l'API |
| `public/index.html` | Petite page web pour tester l'API |
| `tests/app.test.js` | Tests unitaires (`node --test`) |
| `Dockerfile` | Image multi-stage : dépendances, tests, image finale légère |
| `scripts/smoke_test.sh` | Smoke test : PASSED ou FAILED, résultats texte + JUnit |
| `jenkins/Jenkinsfile.*` | Les trois pipelines |

## Lancer l'application

```bash
docker build -t gestion-taches-api .
docker run -d -p 3000:3000 --name gestion-taches gestion-taches-api
scripts/smoke_test.sh http://127.0.0.1:3000 reports/smoke local
```

## Endpoints

| Méthode | URL | Rôle |
|---|---|---|
| GET | `/health` | État de l'application |
| GET | `/api/version` | Version, version de Node et commit |
| GET | `/api/tasks` | Liste des tâches |
| GET | `/api/tasks/:id` | Une tâche |
| POST | `/api/tasks` | Créer une tâche (`{"titre": "..."}`) |
| PUT | `/api/tasks/:id` | Modifier une tâche |
| DELETE | `/api/tasks/:id` | Supprimer une tâche |

## Workflow Git

- `main` : branche protégée, modifiée uniquement par Pull Request validée par Jenkins.
- `dev` : branche d'intégration, chaque push lance le build complet.
- `feature/*` : une branche par fonctionnalité, fusionnée dans `dev` par Pull Request.
- Les versions sont des tags `vX.Y.Z` posés sur `main`.
- Répétition de la démonstration du pipeline (01/12/2026)
- Demonstration en classe du 01/12/2026
