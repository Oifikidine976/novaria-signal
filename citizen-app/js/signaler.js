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
    lien.href = 'connexion.html?retour=signaler.html';
    lien.textContent = 'Se connecter ou créer un compte';
    message.append(lien);
  } else {
    formulaire.hidden = false;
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

// La photo : formats acceptés et taille maximale (CF-03)
const champPhoto = document.getElementById('photo');
const FORMATS_ACCEPTES = ['image/jpeg', 'image/png'];
const TAILLE_MAX = 5 * 1024 * 1024; // 5 Mo, en octets
let photoChoisie = null;

champPhoto.addEventListener('change', function () {
  // On repart de zéro à chaque nouveau choix
  document.getElementById('erreur-photo').textContent = '';
  champPhoto.removeAttribute('aria-invalid');
  photoChoisie = null;

  const fichier = champPhoto.files[0];
  if (!fichier) {
    return; // aucun fichier choisi
  }

  if (!FORMATS_ACCEPTES.includes(fichier.type)) {
    afficherErreur('photo', 'Format refusé : choisissez une image JPEG ou PNG.');
    champPhoto.value = ''; // on retire le fichier refusé, le reste du formulaire ne bouge pas
    return;
  }

  if (fichier.size > TAILLE_MAX) {
    const tailleEnMo = (fichier.size / 1024 / 1024).toFixed(1);
    afficherErreur('photo', 'Photo trop lourde (' + tailleEnMo + ' Mo) : 5 Mo maximum.');
    champPhoto.value = '';
    return;
  }

  photoChoisie = fichier; // la photo est acceptée
});

// Le brouillon : la saisie est gardée en cas d'échec ou de rechargement
const CLE_BROUILLON = 'novaria-brouillon';
const CHAMPS_BROUILLON = ['titre', 'description', 'categorie', 'quartier', 'adresse'];

// Enregistre la saisie actuelle
function sauverBrouillon() {
  const brouillon = {};
  for (const champ of CHAMPS_BROUILLON) {
    brouillon[champ] = document.getElementById(champ).value;
  }
  localStorage.setItem(CLE_BROUILLON, JSON.stringify(brouillon));
}

// Remet la saisie enregistrée dans les champs (s'il y en a une)
function restaurerBrouillon() {
  const texte = localStorage.getItem(CLE_BROUILLON);
  if (texte === null) {
    return; // pas de brouillon
  }
  const brouillon = JSON.parse(texte);
  for (const champ of CHAMPS_BROUILLON) {
    if (brouillon[champ]) {
      document.getElementById(champ).value = brouillon[champ];
    }
  }
}

// À chaque frappe ou choix dans le formulaire, on enregistre
formulaire.addEventListener('input', sauverBrouillon);

// La géolocalisation (CF-05) : remplir l'adresse avec la position du téléphone
const boutonLocaliser = document.getElementById('localiser');
const champAdresse = document.getElementById('adresse');
let position = null; // { latitude, longitude } une fois la position trouvée

// En cas de refus ou d'échec : on explique, et la saisie manuelle reste possible (CF-04)
function localisationImpossible(texte) {
  document.getElementById('erreur-adresse').textContent = texte;
  boutonLocaliser.disabled = false;
  boutonLocaliser.textContent = 'Utiliser ma position';
  champAdresse.focus();
}

boutonLocaliser.addEventListener('click', function () {
  if (!navigator.geolocation) {
    localisationImpossible("Votre appareil ne permet pas la localisation : saisissez l'adresse ou un point de repère.");
    return;
  }

  document.getElementById('erreur-adresse').textContent = '';
  boutonLocaliser.disabled = true;
  boutonLocaliser.textContent = 'Localisation en cours…';

  navigator.geolocation.getCurrentPosition(
    // 1. Réussite : on remplit le champ adresse avec les coordonnées
    function (resultat) {
      position = {
        latitude: resultat.coords.latitude,
        longitude: resultat.coords.longitude
      };
      champAdresse.value = 'Position GPS : ' +
        position.latitude.toFixed(5) + ', ' + position.longitude.toFixed(5);
      sauverBrouillon(); // le champ a changé sans frappe : on enregistre quand même
      boutonLocaliser.disabled = false;
      boutonLocaliser.textContent = 'Utiliser ma position';
    },
    // 2. Refus ou échec
    function () {
      localisationImpossible("Localisation refusée ou impossible : saisissez l'adresse ou un point de repère.");
    },
    { timeout: 10000 } // on n'attend pas plus de 10 secondes
  );
});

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

  if (photoChoisie !== null) {
    signalement.photo = photoChoisie.name;
  }
  if (position !== null) {
    signalement.latitude = position.latitude;
    signalement.longitude = position.longitude;
  }

  try {
    const reponse = await requete('POST', '/signalements', signalement);

    if (reponse.status === 201) {
      localStorage.removeItem(CLE_BROUILLON); // envoyé : le brouillon ne sert plus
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
      afficherMessage('Votre session a expiré. Votre saisie est conservée. ', true);
      const lien = document.createElement('a');
      lien.href = 'connexion.html?retour=signaler.html';
      lien.textContent = 'Se reconnecter';
      message.append(lien);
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

  envoyer();
});

// Au chargement de la page
async function demarrer() {
  verifierConnexion();
  await chargerListes();
  restaurerBrouillon(); // après les listes : sinon la catégorie et le quartier n'existent pas encore
}
demarrer();

// Quand on revient sur la page avec « Retour », Chrome la réaffiche telle quelle :
// on remet le bouton et le message dans leur état normal
window.addEventListener('pageshow', function (evenement) {
  if (evenement.persisted) {
    document.getElementById('envoyer').disabled = false;
    message.hidden = true;
  }
});
