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

// Niveaux de priorité acceptés pour une tâche
const PRIORITES = ['basse', 'normale', 'haute'];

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

// Liste des tâches (filtres possibles : /api/tasks?priorite=haute et /api/tasks?q=texte)
app.get('/api/tasks', (req, res) => {
  let resultat = taches;
  if (req.query.priorite) {
    resultat = resultat.filter((t) => t.priorite === req.query.priorite);
  }
  if (req.query.q) {
    // recherche dans le titre, sans tenir compte des majuscules
    const texte = String(req.query.q).toLowerCase();
    resultat = resultat.filter((t) => t.titre.toLowerCase().includes(texte));
  }
  res.json(resultat);
});

// Statistiques des tâches
// Cette route doit être déclarée AVANT /api/tasks/:id, sinon Express lit "stats" comme un id
app.get('/api/tasks/stats', (req, res) => {
  const terminees = taches.filter((t) => t.terminee).length;
  res.json({
    total: taches.length,
    terminees,
    enCours: taches.length - terminees,
    parPriorite: {
      basse: taches.filter((t) => t.priorite === 'basse').length,
      normale: taches.filter((t) => t.priorite === 'normale').length,
      haute: taches.filter((t) => t.priorite === 'haute').length,
    },
  });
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
  const priorite = req.body.priorite || 'normale';
  if (!PRIORITES.includes(priorite)) {
    return res.status(400).json({ erreur: 'Priorité invalide (basse, normale ou haute)' });
  }
  const tache = { id: prochainId++, titre, priorite, terminee: false };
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
  if (req.body.priorite !== undefined) {
    if (!PRIORITES.includes(req.body.priorite)) {
      return res.status(400).json({ erreur: 'Priorité invalide (basse, normale ou haute)' });
    }
    tache.priorite = req.body.priorite;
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
