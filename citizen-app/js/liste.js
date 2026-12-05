// liste.js - affiche la liste des signalements avec les filtres

import { requete } from "./api.js";

const liste = document.getElementById("liste");
const formulaire = document.getElementById("filtres");
const rappel = document.getElementById("rappel");
const etatChargement = document.getElementById("etat-chargement");
const etatVide = document.getElementById("etat-vide");
const etatErreur = document.getElementById("etat-erreur");
const pageInfo = document.getElementById("page-info");

let pageCourante = 1;
let totalPages = 1;
let numeroRecherche = 0; // sert à ignorer les anciennes réponses

// Pour chaque statut : la classe CSS et le symbole
const STATUTS = {
  Nouveau: { classe: "nouveau", icone: "●" },
  "Pris en charge": { classe: "pris", icone: "◆" },
  "En cours": { classe: "encours", icone: "◐" },
  Résolu: { classe: "resolu", icone: "✓" },
  Rejeté: { classe: "rejete", icone: "✕" },
};

// Montre un seul état à la fois et enlève les anciennes cartes
function montrerEtat(etat) {
  etatChargement.hidden = etat !== "chargement";
  etatVide.hidden = etat !== "vide";
  etatErreur.hidden = etat !== "erreur";
  liste.setAttribute("aria-busy", etat === "chargement");
  for (const carte of liste.querySelectorAll(".carte")) {
    carte.remove();
  }
}

// Fabrique la carte d'un signalement (textContent : pas d'injection de script)
function creerCarte(s) {
  const infos = STATUTS[s.statut];
  const carte = document.createElement("article");
  carte.className = "carte";

  const titre = document.createElement("h3");
  titre.textContent = s.titre;
  const lieu = document.createElement("p");
  lieu.textContent = s.categorie + " · " + s.quartier;
  const date = document.createElement("p");
  date.textContent = new Date(s.dateCreation).toLocaleDateString("fr-FR");

  const pastille = document.createElement("span");
  pastille.className = "statut " + infos.classe;
  pastille.textContent = infos.icone + " " + s.statut;
  const pStatut = document.createElement("p");
  pStatut.append(pastille);

  const lien = document.createElement("a");
  lien.className = "bouton-secondaire";
  lien.href = "detail.html?id=" + s.id;
  lien.textContent = "Voir le détail";

  carte.append(titre, lieu, date, pStatut, lien);
  return carte;
}

// Lit les champs du formulaire
function lireFiltres() {
  return {
    mot: document.getElementById("mot").value,
    categorie: document.getElementById("categorie").value,
    quartier: document.getElementById("quartier").value,
    statut: document.getElementById("statut").value,
    page: pageCourante,
  };
}

// Écrit "Filtres actifs : ..." (ou "aucun")
function afficherRappel(filtres) {
  const actifs = [];
  if (filtres.mot) actifs.push("mot « " + filtres.mot + " »");
  if (filtres.categorie) actifs.push(filtres.categorie);
  if (filtres.quartier) actifs.push(filtres.quartier);
  if (filtres.statut) actifs.push(filtres.statut);
  rappel.textContent =
    "Filtres actifs : " + (actifs.length ? actifs.join(", ") : "aucun");
}

// Demande les données au faux serveur puis affiche le bon état
async function charger() {
  numeroRecherche++;
  const monNumero = numeroRecherche;
  const filtres = lireFiltres();
  afficherRappel(filtres);
  sessionStorage.setItem("filtresListe", JSON.stringify(filtres)); // pour le retour depuis le détail
  montrerEtat("chargement");

  try {
    const chemin =
      "/signalements?q=" +
      encodeURIComponent(filtres.mot) +
      "&categorie=" +
      encodeURIComponent(filtres.categorie) +
      "&quartier=" +
      encodeURIComponent(filtres.quartier) +
      "&statut=" +
      encodeURIComponent(filtres.statut) +
      "&page=" +
      filtres.page;
    const { status, donnees } = await requete("GET", chemin);
    if (monNumero !== numeroRecherche) return; // une recherche plus récente existe
    if (status !== 200 || !donnees) throw new Error("Réponse " + status);

    if (donnees.items.length === 0) {
      montrerEtat("vide");
    } else {
      montrerEtat("resultat");
      for (const s of donnees.items) {
        liste.append(creerCarte(s));
      }
    }
    totalPages = donnees.totalPages || 1;
    pageInfo.textContent = "Page " + pageCourante + " sur " + totalPages;
  } catch (erreur) {
    if (monNumero !== numeroRecherche) return;
    montrerEtat("erreur");
  }
}

// Remplit la liste des quartiers avec GET /referentiels (3 essais car le serveur bugue parfois)
async function chargerQuartiers() {
  const select = document.getElementById("quartier");
  for (let essai = 0; essai < 3; essai++) {
    try {
      const { status, donnees } = await requete("GET", "/referentiels");
      if (status === 200 && donnees) {
        for (const nom of donnees.quartiers) {
          const option = document.createElement("option");
          option.textContent = nom;
          select.append(option);
        }
        return;
      }
    } catch (erreur) {
      // on réessaie
    }
  }
}

// Les boutons
formulaire.addEventListener("submit", function (e) {
  e.preventDefault(); // pas de rechargement de la page
  pageCourante = 1;
  charger();
});

formulaire.addEventListener("reset", function () {
  pageCourante = 1;
  setTimeout(charger, 0); // on attend que les champs soient vidés
});

document.getElementById("reinitialiser").addEventListener("click", function () {
  formulaire.reset();
});

document.getElementById("reessayer").addEventListener("click", charger);

document.getElementById("precedent").addEventListener("click", function () {
  if (pageCourante > 1) {
    pageCourante--;
    charger();
  }
});

document.getElementById("suivant").addEventListener("click", function () {
  if (pageCourante < totalPages) {
    pageCourante++;
    charger();
  }
});

// Au chargement de la page : on charge les quartiers, puis on remet les derniers filtres et la dernière page
await chargerQuartiers();
const sauvegarde = sessionStorage.getItem("filtresListe");
if (sauvegarde) {
  const f = JSON.parse(sauvegarde);
  document.getElementById("mot").value = f.mot;
  document.getElementById("categorie").value = f.categorie;
  document.getElementById("quartier").value = f.quartier;
  document.getElementById("statut").value = f.statut;
  pageCourante = f.page;
}
charger();
