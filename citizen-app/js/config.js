// config.js — un seul endroit pour basculer du simulé au réel
export const CONFIG = {
  mode: 'simulation',                 // 'simulation' ou 'reel'
  backendUrl: 'http://localhost:8080', // adresse du vrai serveur (bloc 2)
  latence: { min: 300, max: 1500 },   // attente du faux serveur, en millisecondes
  tauxErreur: 0.1                     // 10 % de réponses "serveur indisponible"
};