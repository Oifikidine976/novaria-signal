// mock-backend.js — backend simulé dans le navigateur
import { CONFIG } from './config.js';

const CLE = 'novaria-signalements';
const CLE_UTILISATEURS = 'novaria-utilisateurs';
const CLE_SESSION = 'novaria-session';
const DUREE_SESSION = 2 * 60 * 60 * 1000; // 2 heures, en millisecondes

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

// 5. Les comptes : lire et enregistrer la liste des utilisateurs
function lireUtilisateurs() {
  return JSON.parse(localStorage.getItem(CLE_UTILISATEURS) || '[]');
}
function enregistrerUtilisateurs(utilisateurs) {
  localStorage.setItem(CLE_UTILISATEURS, JSON.stringify(utilisateurs));
}

// 6. La session : qui est connecté ? (null si personne ou si la session a expiré)
function sessionCourante() {
  const session = JSON.parse(localStorage.getItem(CLE_SESSION) || 'null');
  if (!session) return null;
  if (Date.now() > session.expire) {
    localStorage.removeItem(CLE_SESSION);
    return null;
  }
  return session;
}

// 7. Fabriquer une réponse d'erreur au bon format (page 10)
function erreur(status, code, message, fields) {
  return { status, donnees: { error: { code, message, fields } } };
}

// 8. Le guichet : reçoit une demande et renvoie une réponse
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

  // e. POST /auth/inscription : créer un compte
  if (methode === 'POST' && route === '/auth/inscription') {
    const nom = (corps?.nom || '').trim();
    const email = (corps?.email || '').trim().toLowerCase();
    const motDePasse = corps?.motDePasse || '';
    const utilisateurs = lireUtilisateurs();

    const erreurs = {};
    if (nom.length < 2) erreurs.nom = 'Indiquez votre nom.';
    if (!email.includes('@')) erreurs.email = 'Adresse e-mail invalide.';
    if (utilisateurs.some((u) => u.email === email)) erreurs.email = 'Un compte existe déjà avec cette adresse.';
    if (motDePasse.length < 8) erreurs.motDePasse = 'Le mot de passe doit faire au moins 8 caractères.';
    if (Object.keys(erreurs).length) {
      return erreur(422, 'VALIDATION_FAILED', 'Certains champs sont invalides.', erreurs);
    }

    const nouveau = { id: utilisateurs.length + 1, nom, email, motDePasse };
    enregistrerUtilisateurs([...utilisateurs, nouveau]);
    return { status: 201, donnees: { id: nouveau.id, nom, email } };
  }

  // f. POST /auth/connexion : se connecter
  if (methode === 'POST' && route === '/auth/connexion') {
    const email = (corps?.email || '').trim().toLowerCase();
    const trouve = lireUtilisateurs().find(
      (u) => u.email === email && u.motDePasse === corps?.motDePasse
    );
    if (!trouve) {
      return erreur(401, 'INVALID_CREDENTIALS', 'E-mail ou mot de passe incorrect.');
    }
    const session = { id: trouve.id, nom: trouve.nom, email: trouve.email, expire: Date.now() + DUREE_SESSION };
    localStorage.setItem(CLE_SESSION, JSON.stringify(session));
    return { status: 200, donnees: { id: trouve.id, nom: trouve.nom, email: trouve.email } };
  }

  // g. POST /auth/deconnexion : se déconnecter
  if (methode === 'POST' && route === '/auth/deconnexion') {
    localStorage.removeItem(CLE_SESSION);
    return { status: 200, donnees: { message: 'Vous êtes déconnecté.' } };
  }

  // h. GET /auth/session : qui est connecté ?
  if (methode === 'GET' && route === '/auth/session') {
    const session = sessionCourante();
    if (!session) return erreur(401, 'UNAUTHENTICATED', "Vous n'êtes pas connecté.");
    return { status: 200, donnees: { id: session.id, nom: session.nom, email: session.email } };
  }

  const base = await chargerBase();

  // i. GET /me/signalements : les signalements de la personne connectée
  if (methode === 'GET' && route === '/me/signalements') {
    const session = sessionCourante();
    if (!session) return erreur(401, 'UNAUTHENTICATED', 'Connectez-vous pour voir vos signalements.');
    const miens = base
      .filter((s) => s.auteurId === session.id)
      .sort((a, b) => b.dateCreation.localeCompare(a.dateCreation));
    return { status: 200, donnees: { items: miens, total: miens.length } };
  }

  // j. POST /signalements : créer un signalement (compte obligatoire)
  if (methode === 'POST' && route === '/signalements') {
    const session = sessionCourante();
    if (!session) return erreur(401, 'UNAUTHENTICATED', 'Connectez-vous pour signaler un problème.');

    const erreurs = valider(corps, await chargerReferentiels());
    if (erreurs) {
      return erreur(422, 'VALIDATION_FAILED', 'Certains champs sont invalides.', erreurs);
    }
    const maintenant = new Date().toISOString();
    const cree = {
      ...corps,
      id: Math.max(0, ...base.map((s) => s.id)) + 1,
      auteurId: session.id,
      photo: corps.photo || null,
      statut: 'Nouveau',
      dateCreation: maintenant,
      historique: [{ date: maintenant, statut: 'Nouveau', texte: 'Signalement reçu' }]
    };
    localStorage.setItem(CLE, JSON.stringify([...base, cree]));
    return { status: 201, donnees: cree };
  }

  // k. GET /signalements : lister, rechercher, filtrer, découper en pages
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

  // l. GET /signalements/3 : le détail d'un signalement
  const morceaux = route.split('/'); // "/signalements/3" -> ["", "signalements", "3"]
  if (methode === 'GET' && morceaux[1] === 'signalements' && morceaux[2]) {
    const trouve = base.find((s) => s.id === Number(morceaux[2]));
    if (!trouve) return erreur(404, 'NOT_FOUND', 'Signalement introuvable.');
    return { status: 200, donnees: trouve };
  }

  // m. Tout le reste : inconnu
  return erreur(404, 'NOT_FOUND', 'Ressource introuvable.');
}