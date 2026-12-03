// confirmation.js - affiche le signalement que le serveur vient de créer

import { requete } from './api.js';

const message = document.getElementById('message');
const resultat = document.getElementById('resultat');
const details = document.getElementById('details');
const boutonReessayer = document.getElementById('reessayer');

// Lit le numéro dans l'adresse : confirmation.html?id=19 donne "19"
const parametres = new URLSearchParams(window.location.search);
const id = parametres.get('id');

// Ajoute une ligne « intitulé : valeur » dans la liste des détails
function ajouterLigne(intitule, valeur) {
  const dt = document.createElement('dt');
  dt.textContent = intitule;
  const dd = document.createElement('dd');
  dd.textContent = valeur;
  details.append(dt, dd);
}

// Affiche un message d'erreur (avec ou sans bouton Réessayer)
function afficherErreur(texte, avecReessayer) {
  message.textContent = texte;
  message.className = 'message erreur';
  message.hidden = false;
  boutonReessayer.hidden = !avecReessayer;
}

// Demande le signalement au serveur et l'affiche
async function charger() {
  if (!id) {
    afficherErreur('Aucun signalement indiqué.', false);
    return;
  }

  message.textContent = 'Chargement de votre signalement…';
  message.className = 'message';
  message.hidden = false;
  boutonReessayer.hidden = true;

  const reponse = await requete('GET', '/signalements/' + id);

  if (reponse.status === 200) {
    const s = reponse.donnees;
    document.getElementById('numero').textContent = s.id;
    details.textContent = ''; // vide les détails si on recharge
    ajouterLigne('Titre', s.titre);
    ajouterLigne('Catégorie', s.categorie);
    ajouterLigne('Quartier', s.quartier);
    ajouterLigne('Adresse ou point de repère', s.adresse);
    ajouterLigne('Photo', s.photo ? s.photo : 'Aucune');
    ajouterLigne('Statut', s.statut);
    ajouterLigne('Envoyé le', new Date(s.dateCreation).toLocaleString('fr-FR'));
    message.hidden = true;
    resultat.hidden = false;
  } else if (reponse.status === 404) {
    afficherErreur('Ce signalement est introuvable.', false);
  } else {
    afficherErreur('Le service est indisponible. Votre signalement a bien été envoyé : réessayez pour l\'afficher.', true);
  }
}

boutonReessayer.addEventListener('click', charger);

// Au chargement de la page
charger();