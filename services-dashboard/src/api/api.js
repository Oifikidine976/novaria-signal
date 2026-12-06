// api.js - le seul point d'entrée vers l'API, avec Axios (imposé par le cahier des charges)
import axios from 'axios';
import { CONFIG } from './config.js';
import { simuler } from './mock-api.js';

// En simulation, on remplace la partie d'Axios qui envoie vraiment la requête
// (son "adaptateur") par notre faux serveur. Le reste du code ne change pas.
async function adaptateurSimule(config) {
  const corps = config.data ? JSON.parse(config.data) : null;
  const reponse = await simuler(config.method.toUpperCase(), config.url, corps);
  return {
    data: reponse.donnees,
    status: reponse.status,
    statusText: '',
    headers: {},
    config
  };
}

const client = axios.create({
  baseURL: CONFIG.apiUrl,
  withCredentials: true,           // envoie le cookie de session au vrai serveur
  validateStatus: () => true,      // on traite nous-mêmes 401, 403, 404, 422, 503…
  adapter: CONFIG.mode === 'simulation' ? adaptateurSimule : undefined
});

// requete('GET', '/signalements?page=2') renvoie { status, donnees }
export async function requete(methode, chemin, corps) {
  try {
    const reponse = await client.request({ method: methode, url: chemin, data: corps });
    return { status: reponse.status, donnees: reponse.data };
  } catch (erreur) {
    // Pas de réponse du tout (réseau coupé) : on le traite comme un service indisponible
    return { status: 503, donnees: null };
  }
}
