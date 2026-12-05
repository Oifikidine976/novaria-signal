// detail.js - affiche un seul signalement

import { requete } from "./api.js";

const detail = document.getElementById("detail");
const etatChargement = document.getElementById("etat-chargement");
const etatErreur = document.getElementById("etat-erreur");
const messageErreur = document.getElementById("message-erreur");
const boutonReessayer = document.getElementById("reessayer");
const contenu = document.getElementById("contenu");

// Le numéro du signalement est dans l'adresse : detail.html?id=2
const id = new URLSearchParams(window.location.search).get("id");

const STATUTS = {
  Nouveau: { classe: "nouveau", icone: "●" },
  "Pris en charge": { classe: "pris", icone: "◆" },
  "En cours": { classe: "encours", icone: "◐" },
  Résolu: { classe: "resolu", icone: "✓" },
  Rejeté: { classe: "rejete", icone: "✕" },
};

// Montre un seul état à la fois
function montrerEtat(etat) {
  etatChargement.hidden = etat !== "chargement";
  etatErreur.hidden = etat !== "erreur";
  contenu.hidden = etat !== "resultat";
  detail.setAttribute("aria-busy", etat === "chargement");
}

function montrerErreur(message, peutReessayer) {
  messageErreur.textContent = message;
  boutonReessayer.hidden = !peutReessayer;
  montrerEtat("erreur");
}

// Écrit le statut avec symbole + texte + couleur
function remplirStatut(element, nom) {
  const infos = STATUTS[nom];
  element.className = "statut " + infos.classe;
  element.textContent = infos.icone + " " + nom;
}

function formaterDate(texte) {
  return new Date(texte).toLocaleDateString("fr-FR");
}

// Met les données du signalement dans la page (textContent : pas d'injection)
function afficher(s) {
  document.getElementById("titre").textContent = s.titre;
  remplirStatut(document.getElementById("statut"), s.statut);
  document.getElementById("lieu").textContent =
    s.categorie + " · " + s.quartier;
  document.getElementById("date").textContent =
    "Signalé le " + formaterDate(s.dateCreation);
  document.getElementById("description").textContent = s.description;

  // La photo n'existe pas toujours
  const photo = document.getElementById("photo");
  photo.hidden = !s.photo;
  if (s.photo) photo.textContent = "Photo jointe : " + s.photo;

  // Historique : une ligne par changement de statut
  const historique = document.getElementById("historique");
  historique.textContent = "";
  for (const h of s.historique || []) {
    const ligne = document.createElement("li");
    const pastille = document.createElement("span");
    remplirStatut(pastille, h.statut);
    ligne.append(
      formaterDate(h.date) + " · ",
      pastille,
      h.texte ? " " + h.texte : "",
    );
    historique.append(ligne);
  }
}

async function charger() {
  if (!id) {
    montrerErreur("Aucun signalement demandé.", false);
    return;
  }
  montrerEtat("chargement");
  try {
    const { status, donnees } = await requete("GET", "/signalements/" + id);
    if (status === 404) {
      montrerErreur("Ce signalement n'existe pas.", false);
      return;
    }
    if (status !== 200 || !donnees) throw new Error("Réponse " + status);
    afficher(donnees);
    montrerEtat("resultat");
  } catch (erreur) {
    montrerErreur("Le serveur ne répond pas. Vous pouvez réessayer.", true);
  }
}

boutonReessayer.addEventListener("click", charger);

charger();
