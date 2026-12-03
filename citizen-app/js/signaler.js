// signaler.js - le formulaire de signalement

import { requete } from './api.js';

// Les éléments de la page dont on a besoin
const formulaire = document.getElementById('formulaire');
const message = document.getElementById('message');
const listeCategories = document.getElementById('categorie');
const listeQuartiers = document.getElementById('quartier');

// Ajoute une option dans une liste déroulante
function ajouterOption(liste, texte) {
  const option = document.createElement('option');
  option.value = texte;
  option.textContent = texte;
  liste.append(option);
}

// Demande les catégories et les quartiers au serveur, puis remplit les listes
async function chargerListes() {
  const reponse = await requete('GET', '/referentiels');

  if (reponse.status !== 200) {
    message.textContent = 'Impossible de charger les listes. Rechargez la page.';
    message.className = 'message erreur';
    message.hidden = false;
    return;
  }

  for (const categorie of reponse.donnees.categories) {
    ajouterOption(listeCategories, categorie);
  }
  for (const quartier of reponse.donnees.quartiers) {
    ajouterOption(listeQuartiers, quartier);
  }
}

// Vérifie que la personne est connectée. Sinon : on cache le formulaire
async function verifierConnexion() {
  const reponse = await requete('GET', '/auth/session');

  if (reponse.status === 401) {
    formulaire.hidden = true;
    message.textContent = 'Vous devez être connecté pour signaler un problème. ';
    message.className = 'message';
    message.hidden = false;

    const lien = document.createElement('a');
    lien.href = 'connexion.html';
    lien.textContent = 'Se connecter ou créer un compte';
    message.append(lien);
  }
}

// La liste des champs du formulaire
const CHAMPS = ['titre', 'description', 'categorie', 'quartier', 'adresse', 'photo'];

// Affiche un message d'erreur sous un champ et le marque en erreur
function afficherErreur(champ, texte) {
  document.getElementById('erreur-' + champ).textContent = texte;
  document.getElementById(champ).setAttribute('aria-invalid', 'true');
}

// Efface toutes les erreurs (avant une nouvelle vérification)
function effacerErreurs() {
  for (const champ of CHAMPS) {
    document.getElementById('erreur-' + champ).textContent = '';
    document.getElementById(champ).removeAttribute('aria-invalid');
  }
}

// Vérifie les champs et renvoie les erreurs trouvées
function verifierChamps() {
  const erreurs = {};
  const titre = document.getElementById('titre').value.trim();
  const description = document.getElementById('description').value.trim();
  const adresse = document.getElementById('adresse').value.trim();

  if (titre.length < 5 || titre.length > 100) {
    erreurs.titre = 'Le titre doit faire entre 5 et 100 caractères.';
  }
  if (description.length < 20 || description.length > 1000) {
    erreurs.description = 'La description doit faire entre 20 et 1 000 caractères.';
  }
  if (listeCategories.value === '') {
    erreurs.categorie = 'Choisissez une catégorie.';
  }
  if (listeQuartiers.value === '') {
    erreurs.quartier = 'Choisissez un quartier.';
  }
  if (adresse.length < 5 || adresse.length > 200) {
    erreurs.adresse = "L'adresse ou le point de repère doit faire entre 5 et 200 caractères.";
  }
  return erreurs;
}

// Affiche le message général (enErreur = true pour le style rouge)
function afficherMessage(texte, enErreur) {
  message.textContent = texte;
  if (enErreur) {
    message.className = 'message erreur';
  } else {
    message.className = 'message';
  }
  message.hidden = false;
}

// Envoie le signalement au serveur et traite sa réponse
async function envoyer() {
  const bouton = document.getElementById('envoyer');
  bouton.disabled = true; // empêche le double clic
  afficherMessage('Envoi en cours…', false);

  const signalement = {
    titre: document.getElementById('titre').value.trim(),
    description: document.getElementById('description').value.trim(),
    categorie: listeCategories.value,
    quartier: listeQuartiers.value,
    adresse: document.getElementById('adresse').value.trim()
  };

  try {
    const reponse = await requete('POST', '/signalements', signalement);

    if (reponse.status === 201) {
      // Succès : on va à la confirmation avec le numéro donné par le serveur
      window.location.href = 'confirmation.html?id=' + reponse.donnees.id;
      return;
    }

    if (reponse.status === 422) {
      // Le serveur a refusé des champs : on affiche ses erreurs sous chaque champ
      const erreurs = reponse.donnees.error.fields;
      for (const champ in erreurs) {
        afficherErreur(champ, erreurs[champ]);
      }
      afficherMessage('Certains champs sont à corriger.', true);
    } else if (reponse.status === 401) {
      afficherMessage('Votre session a expiré. Reconnectez-vous pour envoyer votre signalement.', true);
    } else {
      afficherMessage('Le service est indisponible. Votre saisie est conservée : réessayez dans un instant.', true);
    }
  } catch (erreur) {
    afficherMessage('Le service est indisponible. Votre saisie est conservée : réessayez dans un instant.', true);
  }

  bouton.disabled = false; // on peut réessayer
}

// Au clic sur « Envoyer le signalement »
formulaire.addEventListener('submit', function (evenement) {
  evenement.preventDefault(); // pas de rechargement de la page
  effacerErreurs();

  const erreurs = verifierChamps();
  let premierChampEnErreur = null;

  for (const champ in erreurs) {
    afficherErreur(champ, erreurs[champ]);
    if (premierChampEnErreur === null) {
      premierChampEnErreur = champ;
    }
  }

  if (premierChampEnErreur !== null) {
    document.getElementById(premierChampEnErreur).focus();
    return; // on n'envoie rien tant qu'il y a des erreurs
  }

  // Ici viendra l'envoi au serveur (partie 2d)
    envoyer();
});

// Au chargement de la page
verifierConnexion();
chargerListes();

// Quand on revient sur la page avec « Retour », Chrome la réaffiche telle quelle :
// on remet le bouton et le message dans leur état normal
window.addEventListener('pageshow', function () {
  document.getElementById('envoyer').disabled = false;
  message.hidden = true;
});