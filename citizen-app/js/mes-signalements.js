// mes-signalements.js - mes signalements avec les compteurs par statut

import { requete } from "./api.js";

const zone = document.getElementById("zone");
const etatChargement = document.getElementById("etat-chargement");
const etatVide = document.getElementById("etat-vide");
const etatErreur = document.getElementById("etat-erreur");
const etatNonConnecte = document.getElementById("etat-non-connecte");
const resultat = document.getElementById("resultat");
const total = document.getElementById("total");
const compteurs = document.getElementById("compteurs");
const cartes = document.getElementById("cartes");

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
  etatVide.hidden = etat !== "vide";
  etatErreur.hidden = etat !== "erreur";
  etatNonConnecte.hidden = etat !== "non-connecte";
  resultat.hidden = etat !== "resultat";
  zone.setAttribute("aria-busy", etat === "chargement");
}

// Fabrique la pastille d'un statut (symbole + texte + couleur)
function creerPastille(nom) {
  const infos = STATUTS[nom];
  const pastille = document.createElement("span");
  pastille.className = "statut " + infos.classe;
  pastille.textContent = infos.icone + " " + nom;
  return pastille;
}

// Fabrique la carte d'un signalement
function creerCarte(s) {
  const carte = document.createElement("article");
  carte.className = "carte";

  const titre = document.createElement("h3");
  titre.textContent = s.titre;
  const lieu = document.createElement("p");
  lieu.textContent = s.categorie + " · " + s.quartier;
  const date = document.createElement("p");
  date.textContent = new Date(s.dateCreation).toLocaleDateString("fr-FR");
  const pStatut = document.createElement("p");
  pStatut.append(creerPastille(s.statut));

  const lien = document.createElement("a");
  lien.className = "bouton-secondaire";
  lien.href = "detail.html?id=" + s.id;
  lien.textContent = "Voir le détail";

  carte.append(titre, lieu, date, pStatut, lien);
  return carte;
}

// Un compteur par statut : on compte les signalements de la liste
function afficherCompteurs(items) {
  compteurs.textContent = "";
  for (const nom in STATUTS) {
    let nombre = 0;
    for (const s of items) {
      if (s.statut === nom) nombre++;
    }
    const ligne = document.createElement("li");
    ligne.append(creerPastille(nom), " : " + nombre);
    compteurs.append(ligne);
  }
}

async function charger() {
  montrerEtat("chargement");
  try {
    const { status, donnees } = await requete("GET", "/me/signalements");
    if (status === 401) {
      montrerEtat("non-connecte");
      return;
    }
    if (status !== 200 || !donnees) throw new Error("Réponse " + status);

    if (donnees.items.length === 0) {
      montrerEtat("vide");
      return;
    }
    total.textContent = "Total : " + donnees.total + " signalement(s)";
    afficherCompteurs(donnees.items);
    cartes.textContent = "";
    for (const s of donnees.items) {
      cartes.append(creerCarte(s));
    }
    montrerEtat("resultat");
  } catch (erreur) {
    montrerEtat("erreur");
  }
}

document.getElementById("reessayer").addEventListener("click", charger);

charger();
