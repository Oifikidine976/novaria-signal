// mock-api.js - faux serveur du tableau de bord (remplacé par l'API Laravel au bloc 2)
import { CONFIG } from './config.js';
import donneesDeDepart from '../data/signalements.json';
import comptes from '../data/comptes.json';

const CLE = 'novaria-dashboard-signalements';
const CLE_SESSION = 'novaria-dashboard-session';

// Les changements de statut autorisés (DF-05)
const TRANSITIONS = {
  'Nouveau': ['Pris en charge', 'Rejeté'],
  'Pris en charge': ['En cours', 'Rejeté'],
  'En cours': ['Résolu'],
  'Résolu': [],
  'Rejeté': []
};

// 1. Attendre un moment, comme un vrai réseau
function attendre(ms) {
  return new Promise(function (resoudre) {
    setTimeout(resoudre, ms);
  });
}

// 2. Lire et enregistrer les signalements (dans le localStorage)
function lireBase() {
  if (localStorage.getItem(CLE) === null) {
    localStorage.setItem(CLE, JSON.stringify(donneesDeDepart));
  }
  return JSON.parse(localStorage.getItem(CLE));
}

function enregistrerBase(base) {
  localStorage.setItem(CLE, JSON.stringify(base));
}

// 3. Qui est connecté ? (null si personne)
function sessionCourante() {
  return JSON.parse(localStorage.getItem(CLE_SESSION) || 'null');
}

// 4. Fabriquer une réponse d'erreur au format du cahier des charges
function erreur(status, code, message, fields) {
  return { status: status, donnees: { error: { code: code, message: message, fields: fields } } };
}

// 5. Ajouter une ligne dans l'historique d'un signalement
function ajouterHistorique(signalement, statut, texte) {
  signalement.historique.push({ date: new Date().toISOString(), statut: statut, texte: texte });
}

// 6. Le guichet : reçoit une demande et renvoie une réponse
export async function simuler(methode, chemin, corps) {
  // a. Attendre comme un vrai réseau
  const min = CONFIG.latence.min;
  const max = CONFIG.latence.max;
  await attendre(min + Math.random() * (max - min));

  // b. Parfois, faire semblant d'être en panne
  if (Math.random() < CONFIG.tauxErreur) {
    return erreur(503, 'SERVICE_UNAVAILABLE', 'Service momentanément indisponible.');
  }

  // c. Découper le chemin : la route et les filtres
  const url = new URL(chemin, 'http://simulation');
  const route = url.pathname;
  const filtres = url.searchParams;

  // d. POST /auth/connexion : connexion d'un agent ou d'un responsable (DF-01)
  if (methode === 'POST' && route === '/auth/connexion') {
    const email = (corps && corps.email ? corps.email : '').trim().toLowerCase();
    const motDePasse = corps && corps.motDePasse ? corps.motDePasse : '';
    const compte = comptes.find(function (c) {
      return c.email === email && c.motDePasse === motDePasse;
    });
    if (!compte) {
      return erreur(401, 'INVALID_CREDENTIALS', 'E-mail ou mot de passe incorrect.');
    }
    if (compte.role === 'citoyen') {
      return erreur(403, 'FORBIDDEN', 'Accès réservé aux agents et aux responsables de la ville.');
    }
    const session = { id: compte.id, nom: compte.nom, role: compte.role };
    localStorage.setItem(CLE_SESSION, JSON.stringify(session));
    return { status: 200, donnees: session };
  }

  // e. POST /auth/deconnexion
  if (methode === 'POST' && route === '/auth/deconnexion') {
    localStorage.removeItem(CLE_SESSION);
    return { status: 200, donnees: { message: 'Vous êtes déconnecté.' } };
  }

  // f. À partir d'ici, il faut être connecté
  const session = sessionCourante();
  if (!session) {
    return erreur(401, 'UNAUTHENTICATED', 'Connectez-vous pour accéder au tableau de bord.');
  }

  // g. GET /auth/session : qui est connecté ?
  if (methode === 'GET' && route === '/auth/session') {
    return { status: 200, donnees: session };
  }

  // h. GET /agents : la liste des agents (pour l'affectation, DF-07)
  if (methode === 'GET' && route === '/agents') {
    const agents = comptes
      .filter(function (c) { return c.role !== 'citoyen'; })
      .map(function (c) { return { id: c.id, nom: c.nom, role: c.role }; });
    return { status: 200, donnees: agents };
  }

  const base = lireBase();

  // i. GET /signalements : liste, filtres, tri et pages (DF-02)
  if (methode === 'GET' && route === '/signalements') {
    const statut = filtres.get('statut') || '';
    const categorie = filtres.get('categorie') || '';
    const quartier = filtres.get('quartier') || '';
    const du = filtres.get('du') || '';   // date de début, ex. 2026-11-01
    const au = filtres.get('au') || '';   // date de fin, ex. 2026-11-30
    const tri = filtres.get('tri') || 'recent';
    const page = Number(filtres.get('page')) || 1;
    const parPage = 5;

    const trouves = base
      .filter(function (s) { return !statut || s.statut === statut; })
      .filter(function (s) { return !categorie || s.categorie === categorie; })
      .filter(function (s) { return !quartier || s.quartier === quartier; })
      .filter(function (s) { return !du || s.dateCreation.slice(0, 10) >= du; })
      .filter(function (s) { return !au || s.dateCreation.slice(0, 10) <= au; })
      .sort(function (a, b) {
        if (tri === 'ancien') return a.dateCreation.localeCompare(b.dateCreation);
        return b.dateCreation.localeCompare(a.dateCreation);
      });

    const debut = (page - 1) * parPage;
    return {
      status: 200,
      donnees: {
        items: trouves.slice(debut, debut + parPage),
        page: page,
        totalPages: Math.max(1, Math.ceil(trouves.length / parPage)),
        total: trouves.length
      }
    };
  }

  // j. GET /statistiques : par catégorie, quartier et mois (DF-08)
  if (methode === 'GET' && route === '/statistiques') {
    const parCategorie = {};
    const parQuartier = {};
    const parMois = {};
    for (const s of base) {
      const mois = s.dateCreation.slice(0, 7); // ex. "2026-11"
      parCategorie[s.categorie] = (parCategorie[s.categorie] || 0) + 1;
      parQuartier[s.quartier] = (parQuartier[s.quartier] || 0) + 1;
      parMois[mois] = (parMois[mois] || 0) + 1;
    }
    return {
      status: 200,
      donnees: {
        parCategorie: parCategorie,
        parQuartier: parQuartier,
        parMois: parMois,
        dateCalcul: new Date().toISOString()
      }
    };
  }

  // k. GET /indicateurs : demandes ouvertes et délai moyen de résolution (DF-09)
  if (methode === 'GET' && route === '/indicateurs') {
    const ouvertes = base.filter(function (s) {
      return s.statut !== 'Résolu' && s.statut !== 'Rejeté';
    }).length;

    let totalJours = 0;
    let nombreResolus = 0;
    for (const s of base) {
      const resolution = s.historique.find(function (h) { return h.statut === 'Résolu'; });
      if (resolution) {
        const duree = new Date(resolution.date) - new Date(s.dateCreation);
        totalJours = totalJours + duree / (1000 * 60 * 60 * 24);
        nombreResolus = nombreResolus + 1;
      }
    }

    return {
      status: 200,
      donnees: {
        ouvertes: ouvertes,
        // null quand aucun signalement n'est résolu : l'écran affichera « indisponible », pas 0
        delaiMoyenJours: nombreResolus > 0 ? Math.round((totalJours / nombreResolus) * 10) / 10 : null,
        dateCalcul: new Date().toISOString()
      }
    };
  }

  // l. Les routes d'un signalement : /signalements/3, /signalements/3/statut…
  const morceaux = route.split('/'); // "/signalements/3/statut" -> ["", "signalements", "3", "statut"]
  if (morceaux[1] !== 'signalements' || !morceaux[2]) {
    return erreur(404, 'NOT_FOUND', 'Ressource introuvable.');
  }
  const signalement = base.find(function (s) { return s.id === Number(morceaux[2]); });
  if (!signalement) {
    return erreur(404, 'NOT_FOUND', 'Signalement introuvable.');
  }
  const action = morceaux[3] || '';

  // m. GET /signalements/3 : la fiche détaillée (DF-03)
  if (methode === 'GET' && action === '') {
    return { status: 200, donnees: signalement };
  }

  // n. POST /signalements/3/prise-en-charge (DF-04)
  if (methode === 'POST' && action === 'prise-en-charge') {
    if (signalement.statut !== 'Nouveau') {
      return erreur(409, 'CONFLICT', 'Ce signalement est déjà pris en charge.');
    }
    signalement.statut = 'Pris en charge';
    signalement.agentId = session.id;
    ajouterHistorique(signalement, 'Pris en charge', 'Pris en charge par ' + session.nom);
    enregistrerBase(base);
    return { status: 200, donnees: signalement };
  }

  // o. PATCH /signalements/3/statut { statut } (DF-05)
  if (methode === 'PATCH' && action === 'statut') {
    const nouveau = corps && corps.statut ? corps.statut : '';
    const permis = TRANSITIONS[signalement.statut] || [];
    if (!permis.includes(nouveau)) {
      return erreur(422, 'INVALID_TRANSITION',
        'Passage de « ' + signalement.statut + ' » à « ' + nouveau + ' » non autorisé.');
    }
    signalement.statut = nouveau;
    ajouterHistorique(signalement, nouveau, 'Statut changé par ' + session.nom);
    enregistrerBase(base);
    return { status: 200, donnees: signalement };
  }

  // p. POST /signalements/3/commentaires { texte, visibilite } (DF-06)
  if (methode === 'POST' && action === 'commentaires') {
    const texte = (corps && corps.texte ? corps.texte : '').trim();
    const visibilite = corps && corps.visibilite ? corps.visibilite : '';
    const erreurs = {};
    if (texte.length < 2 || texte.length > 500) {
      erreurs.texte = 'Le commentaire doit faire entre 2 et 500 caractères.';
    }
    if (visibilite !== 'interne' && visibilite !== 'public') {
      erreurs.visibilite = 'Choisissez « interne » ou « visible du citoyen ».';
    }
    if (Object.keys(erreurs).length > 0) {
      return erreur(422, 'VALIDATION_FAILED', 'Certains champs sont invalides.', erreurs);
    }
    const commentaire = { date: new Date().toISOString(), auteur: session.nom, texte: texte, visibilite: visibilite };
    signalement.commentaires.push(commentaire);
    enregistrerBase(base);
    return { status: 201, donnees: commentaire };
  }

  // q. PATCH /signalements/3/affectation { agentId } : responsable uniquement (DF-07)
  if (methode === 'PATCH' && action === 'affectation') {
    if (session.role !== 'responsable') {
      return erreur(403, 'FORBIDDEN', 'Seul un responsable peut affecter un signalement.');
    }
    const agent = comptes.find(function (c) { return c.id === Number(corps && corps.agentId); });
    if (!agent || agent.role === 'citoyen') {
      return erreur(422, 'VALIDATION_FAILED', 'Agent inconnu.', { agentId: 'Choisissez un agent.' });
    }
    signalement.agentId = agent.id;
    ajouterHistorique(signalement, signalement.statut, 'Affecté à ' + agent.nom);
    enregistrerBase(base);
    return { status: 200, donnees: signalement };
  }

  // r. Tout le reste : inconnu
  return erreur(404, 'NOT_FOUND', 'Ressource introuvable.');
}
