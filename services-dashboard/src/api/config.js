// config.js - un seul endroit pour basculer du simulé au réel
export const CONFIG = {
  mode: 'simulation',                    // 'simulation' ou 'reel'
  apiUrl: 'http://localhost:8000/api',   // adresse de la vraie API Laravel (bloc 2)
  latence: { min: 300, max: 1200 },      // attente du faux serveur, en millisecondes
  tauxErreur: 0.1                        // 10 % de réponses "serveur indisponible"
};
