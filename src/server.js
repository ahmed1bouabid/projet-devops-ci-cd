// Point d'entrée : démarre le serveur HTTP
const { app } = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`API Gestion des tâches démarrée sur le port ${PORT} (Node ${process.version})`);
});
