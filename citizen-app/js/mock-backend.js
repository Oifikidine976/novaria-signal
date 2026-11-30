// mock-backend.js — backend simulé dans le navigateur
import { CONFIG } from './config.js';

const CLE = 'novaria-signalements';

// 1. Attendre un moment, comme un vrai réseau (code du prof)
function attendre(ms, signal) {
  return new Promise((resoudre, rejeter) => {
    const minuteur = setTimeout(resoudre, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(minuteur);
      rejeter(new DOMException('Requête annulée', 'AbortError'));
    });
  });
}

// 2. Charger les signalements (code du prof)
async function chargerBase() {
  if (!localStorage.getItem(CLE)) {
    // premier lancement : vraie requête AJAX vers les données fictives
    const rep = await fetch('data/signalements.json');
    localStorage.setItem(CLE, JSON.stringify(await rep.json()));
  }
  return JSON.parse(localStorage.getItem(CLE));
}

// 3. Charger les catégories, quartiers et statuts
async function chargerReferentiels() {
  const rep = await fetch('data/referentiels.json');
  return rep.json();
}

// 4. Vérifier un signalement (règles du cahier des charges, page 7)
function valider(corps, ref) {
  const erreurs = {};
  const titre = (corps.titre || '').trim();
  const description = (corps.description || '').trim();
  const adresse = (corps.adresse || '').trim();

  if (titre.length < 5 || titre.length > 100) {
    erreurs.titre = 'Le titre doit faire entre 5 et 100 caractères.';
  }
  if (description.length < 20 || description.length > 1000) {
    erreurs.description = 'La description doit faire entre 20 et 1 000 caractères.';
  }
  if (!ref.categories.includes(corps.categorie)) {
    erreurs.categorie = 'Choisissez une catégorie.';
  }
  if (!ref.quartiers.includes(corps.quartier)) {
    erreurs.quartier = 'Choisissez un quartier.';
  }
  if (adresse.length < 5 || adresse.length > 200) {
    erreurs.adresse = "L'adresse ou le point de repère doit faire entre 5 et 200 caractères.";
  }
  return Object.keys(erreurs).length ? erreurs : null;
}

// Petite aide pour fabriquer une réponse d'erreur au bon format (page 10)
function erreur(status, code, message, fields) {
  return { status, donnees: { error: { code, message, fields } } };
}

// 5. Le guichet : reçoit une demande et renvoie une réponse
export async function simuler(methode, chemin, corps, signal) {
  // a. Attendre comme un vrai réseau
  const { min, max } = CONFIG.latence;
  await attendre(min + Math.random() * (max - min), signal);

  // b. Parfois, faire semblant d'être en panne
  if (Math.random() < CONFIG.tauxErreur) {
    return erreur(503, 'SERVICE_UNAVAILABLE', 'Service momentanément indisponible.');
  }

  // c. Découper le chemin : la route et les filtres
  const url = new URL(chemin, 'http://simulation');
  const route = url.pathname;      // ex. "/signalements"
  const filtres = url.searchParams; // ex. ?categorie=Voirie&page=2

  // d. GET /referentiels : les listes du formulaire et des filtres
  if (methode === 'GET' && route === '/referentiels') {
    return { status: 200, donnees: await chargerReferentiels() };
  }

  const base = await chargerBase();

  // e. POST /signalements : créer un signalement
  if (methode === 'POST' && route === '/signalements') {
    const erreurs = valider(corps, await chargerReferentiels());
    if (erreurs) {
      return erreur(422, 'VALIDATION_FAILED', 'Certains champs sont invalides.', erreurs);
    }
    const maintenant = new Date().toISOString();
    const cree = {
      ...corps,
      id: Math.max(0, ...base.map((s) => s.id)) + 1,
      photo: corps.photo || null,
      statut: 'Nouveau',
      dateCreation: maintenant,
      historique: [{ date: maintenant, statut: 'Nouveau', texte: 'Signalement reçu' }]
    };
    localStorage.setItem(CLE, JSON.stringify([...base, cree]));
    return { status: 201, donnees: cree };
  }

  // f. GET /signalements : lister, rechercher, filtrer, découper en pages
  if (methode === 'GET' && route === '/signalements') {
    const q = (filtres.get('q') || '').toLowerCase();
    const categorie = filtres.get('categorie') || '';
    const statut = filtres.get('statut') || '';
    const quartier = filtres.get('quartier') || '';
    const page = Number(filtres.get('page')) || 1;
    const parPage = 5;

    const trouves = base
      .filter((s) => !q || (s.titre + ' ' + s.description).toLowerCase().includes(q))
      .filter((s) => !categorie || s.categorie === categorie)
      .filter((s) => !statut || s.statut === statut)
      .filter((s) => !quartier || s.quartier === quartier)
      .sort((a, b) => b.dateCreation.localeCompare(a.dateCreation)); // plus récents d'abord

    const debut = (page - 1) * parPage;
    return {
      status: 200,
      donnees: {
        items: trouves.slice(debut, debut + parPage),
        page,
        totalPages: Math.max(1, Math.ceil(trouves.length / parPage)),
        total: trouves.length
      }
    };
  }

  // g. GET /signalements/3 : le détail d'un signalement
  const morceaux = route.split('/'); // "/signalements/3" -> ["", "signalements", "3"]
  if (methode === 'GET' && morceaux[1] === 'signalements' && morceaux[2]) {
    const trouve = base.find((s) => s.id === Number(morceaux[2]));
    if (!trouve) return erreur(404, 'NOT_FOUND', 'Signalement introuvable.');
    return { status: 200, donnees: trouve };
  }

  // h. Tout le reste : inconnu
  return erreur(404, 'NOT_FOUND', 'Ressource introuvable.');
}