// api.js — seul point d'entrée des appels AJAX de l'application
import { CONFIG } from './config.js';
import { simuler } from './mock-backend.js';

export async function requete(methode, chemin, corps = null, signal) {
  if (CONFIG.mode === 'simulation') {
    return simuler(methode, chemin, corps, signal);
  }
  const rep = await fetch(CONFIG.backendUrl + chemin, {
    method: methode,
    signal,
    headers: { 'Content-Type': 'application/json' },
    body: corps ? JSON.stringify(corps) : null
  });
  const donnees = await rep.json().catch(() => null); // JSON invalide => null
  return { status: rep.status, donnees };
}