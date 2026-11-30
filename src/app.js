// Application Express : API de gestion des tâches
const express = require('express');
const path = require('path');
const pkg = require('../package.json');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Les tâches sont gardées en mémoire (pas de base de données pour ce projet)
let taches = [];
let prochainId = 1;

function reinitialiser() {
  taches = [];
  prochainId = 1;
}

// Vérification de l'état de l'application (utilisée par Docker et par le smoke test)
app.get('/health', (req, res) => {
  res.json({ status: 'ok', uptime: Math.round(process.uptime()) });
});

// Version de l'application, version de Node et commit Git
app.get('/api/version', (req, res) => {
  res.json({
    application: pkg.name,
    version: process.env.APP_VERSION || pkg.version,
    node: process.version,
    commit: process.env.GIT_COMMIT || 'local',
  });
});

// Liste des tâches
app.get('/api/tasks', (req, res) => {
  res.json(taches);
});

// Une tâche par son id
app.get('/api/tasks/:id', (req, res) => {
  const tache = taches.find((t) => t.id === Number(req.params.id));
  if (!tache) {
    return res.status(404).json({ erreur: 'Tâche introuvable' });
  }
  res.json(tache);
});

// Création d'une tâche
app.post('/api/tasks', (req, res) => {
  const titre = (req.body.titre || '').trim();
  if (!titre) {
    return res.status(400).json({ erreur: 'Le titre est obligatoire' });
  }
  const tache = { id: prochainId++, titre, terminee: false };
  taches.push(tache);
  res.status(201).json(tache);
});

// Modification d'une tâche
app.put('/api/tasks/:id', (req, res) => {
  const tache = taches.find((t) => t.id === Number(req.params.id));
  if (!tache) {
    return res.status(404).json({ erreur: 'Tâche introuvable' });
  }
  if (req.body.titre !== undefined) {
    const titre = String(req.body.titre).trim();
    if (!titre) {
      return res.status(400).json({ erreur: 'Le titre est obligatoire' });
    }
    tache.titre = titre;
  }
  if (req.body.terminee !== undefined) {
    tache.terminee = Boolean(req.body.terminee);
  }
  res.json(tache);
});

// Suppression d'une tâche
app.delete('/api/tasks/:id', (req, res) => {
  const index = taches.findIndex((t) => t.id === Number(req.params.id));
  if (index === -1) {
    return res.status(404).json({ erreur: 'Tâche introuvable' });
  }
  taches.splice(index, 1);
  res.status(204).end();
});

module.exports = { app, reinitialiser };
