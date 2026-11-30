// Tests unitaires avec le module node:test (intégré à Node.js)
const test = require('node:test');
const assert = require('node:assert');
const { app, reinitialiser } = require('../src/app');

let serveur;
let base;

test.before(() => {
  serveur = app.listen(0);
  base = `http://127.0.0.1:${serveur.address().port}`;
});

test.after(() => {
  serveur.close();
});

test.beforeEach(() => {
  reinitialiser();
});

test('GET /health répond ok', async () => {
  const res = await fetch(`${base}/health`);
  assert.strictEqual(res.status, 200);
  const data = await res.json();
  assert.strictEqual(data.status, 'ok');
});

test('GET /api/version donne la version et la version de Node', async () => {
  const res = await fetch(`${base}/api/version`);
  const data = await res.json();
  assert.strictEqual(res.status, 200);
  assert.match(data.version, /^\d+\.\d+\.\d+$/);
  assert.strictEqual(data.node, process.version);
});

test('POST /api/tasks crée une tâche', async () => {
  const res = await fetch(`${base}/api/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ titre: 'Préparer la présentation' }),
  });
  assert.strictEqual(res.status, 201);
  const tache = await res.json();
  assert.strictEqual(tache.id, 1);
  assert.strictEqual(tache.terminee, false);
});

test('POST /api/tasks refuse un titre vide', async () => {
  const res = await fetch(`${base}/api/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ titre: '   ' }),
  });
  assert.strictEqual(res.status, 400);
});

test('PUT puis DELETE sur une tâche', async () => {
  await fetch(`${base}/api/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ titre: 'Tâche à finir' }),
  });
  const put = await fetch(`${base}/api/tasks/1`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ terminee: true }),
  });
  assert.strictEqual((await put.json()).terminee, true);

  const del = await fetch(`${base}/api/tasks/1`, { method: 'DELETE' });
  assert.strictEqual(del.status, 204);

  const get = await fetch(`${base}/api/tasks/1`);
  assert.strictEqual(get.status, 404);
});

test('une tâche a la priorité normale par défaut', async () => {
  const res = await fetch(`${base}/api/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ titre: 'Réviser Docker' }),
  });
  assert.strictEqual((await res.json()).priorite, 'normale');
});

test('POST /api/tasks refuse une priorité invalide', async () => {
  const res = await fetch(`${base}/api/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ titre: 'Tâche', priorite: 'urgente' }),
  });
  assert.strictEqual(res.status, 400);
});

test('GET /api/tasks?priorite=haute filtre les tâches', async () => {
  for (const [titre, priorite] of [['A', 'haute'], ['B', 'basse'], ['C', 'haute']]) {
    await fetch(`${base}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ titre, priorite }),
    });
  }
  const res = await fetch(`${base}/api/tasks?priorite=haute`);
  const data = await res.json();
  assert.strictEqual(data.length, 2);
});

test('GET /api/tasks/stats compte les tâches', async () => {
  for (const [titre, priorite] of [['A', 'haute'], ['B', 'basse']]) {
    await fetch(`${base}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ titre, priorite }),
    });
  }
  const res = await fetch(`${base}/api/tasks/stats`);
  assert.strictEqual(res.status, 200);
  const stats = await res.json();
  assert.strictEqual(stats.total, 2);
  assert.strictEqual(stats.parPriorite.haute, 1);
});

test('GET /api/tasks?q=texte cherche dans les titres', async () => {
  for (const titre of ['Relire le rapport', 'Préparer la vidéo', 'Envoyer le RAPPORT']) {
    await fetch(`${base}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ titre }),
    });
  }
  const res = await fetch(`${base}/api/tasks?q=rapport`);
  const data = await res.json();
  assert.strictEqual(data.length, 2);
});
