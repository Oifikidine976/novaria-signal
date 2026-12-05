// connexion.js - inscription, connexion et déconnexion

import { requete } from "./api.js";

const compte = document.getElementById("compte");
const etatChargement = document.getElementById("etat-chargement");
const etatErreur = document.getElementById("etat-erreur");
const zoneConnecte = document.getElementById("zone-connecte");
const formulaires = document.getElementById("formulaires");
const nomConnecte = document.getElementById("nom-connecte");
const messageDeconnexion = document.getElementById("message-deconnexion");
const boutonDeconnexion = document.getElementById("deconnexion");

// Page où renvoyer après la connexion : connexion.html?retour=signaler.html
// On accepte seulement un nom de page du site (pas une adresse vers un autre site)
const retour = new URLSearchParams(window.location.search).get("retour");
const pageRetour = /^[a-z-]+\.html$/.test(retour || "") ? retour : null;

// Montre un seul bloc à la fois
function montrerEtat(etat) {
  etatChargement.hidden = etat !== "chargement";
  etatErreur.hidden = etat !== "erreur";
  zoneConnecte.hidden = etat !== "connecte";
  formulaires.hidden = etat !== "formulaires";
  compte.setAttribute("aria-busy", etat === "chargement");
}

// Affiche "Connecté : nom (e-mail)"
function afficherConnecte(utilisateur) {
  nomConnecte.textContent =
    "Connecté : " + utilisateur.nom + " (" + utilisateur.email + ")";
  montrerEtat("connecte");
}

// Demande au serveur si on est déjà connecté (GET /auth/session)
async function verifierSession() {
  montrerEtat("chargement");
  try {
    const { status, donnees } = await requete("GET", "/auth/session");
    if (status === 200 && donnees) {
      if (pageRetour) {
        window.location.href = pageRetour;
        return;
      }
      afficherConnecte(donnees);
    } else if (status === 401) {
      montrerEtat("formulaires");
    } else {
      throw new Error("Réponse " + status);
    }
  } catch (erreur) {
    montrerEtat("erreur");
  }
}

// Efface les anciens messages d'erreur d'un formulaire
function effacerErreurs(form) {
  form.querySelector(".message-form").hidden = true;
  for (const p of form.querySelectorAll(".erreur-champ")) {
    p.textContent = "";
  }
  for (const champ of form.elements) {
    champ.removeAttribute("aria-invalid");
  }
}

// Affiche l'erreur : un message général + un message sous chaque champ fautif (422)
function afficherErreur(form, status, donnees) {
  const erreur = donnees && donnees.error;
  let message = "Le serveur ne répond pas. Réessayez dans un instant.";
  if (status === 401) {
    message = "E-mail ou mot de passe incorrect.";
  } else if (erreur && status !== 503) {
    message = erreur.message;
  }
  const zone = form.querySelector(".message-form");
  zone.textContent = message;
  zone.hidden = false;

  let premier = null;
  if (erreur && erreur.fields) {
    for (const nom in erreur.fields) {
      const champ = form.elements[nom];
      if (!champ) continue;
      document.getElementById(champ.id + "-erreur").textContent =
        erreur.fields[nom];
      champ.setAttribute("aria-invalid", "true");
      if (!premier) premier = champ;
    }
  }
  if (premier) premier.focus(); // le focus va sur le premier champ en erreur
}

// Le compte existe mais la connexion automatique a échoué
function messageCompteCree(form) {
  const zone = form.querySelector(".message-form");
  zone.textContent =
    "Votre compte est créé, mais la connexion a échoué. Connectez-vous avec le formulaire « Se connecter ».";
  zone.hidden = false;
}

// Envoi d'un formulaire (connexion ou inscription)
async function soumettre(e, chemin) {
  e.preventDefault();
  const form = e.target;
  const bouton = form.querySelector("button[type=submit]");
  const texteBouton = bouton.textContent;
  effacerErreurs(form);

  // On lit les champs : name="email" devient corps.email, etc.
  const corps = {};
  for (const champ of form.elements) {
    if (champ.name) corps[champ.name] = champ.value;
  }

  let compteCree = false;
  bouton.disabled = true; // pas de double clic
  bouton.textContent = "Envoi en cours…";
  try {
    let { status, donnees } = await requete("POST", chemin, corps);

    // Après une inscription réussie, on se connecte avec les mêmes identifiants
    if (chemin === "/auth/inscription" && (status === 200 || status === 201)) {
      compteCree = true;
      ({ status, donnees } = await requete("POST", "/auth/connexion", {
        email: corps.email,
        motDePasse: corps.motDePasse,
      }));
    }

    if (status === 200 || status === 201) {
      if (pageRetour) {
        window.location.href = pageRetour;
      } else {
        afficherConnecte(donnees); // réponse du serveur : on n'a pas besoin de redemander la session
      }
    } else if (compteCree) {
      messageCompteCree(form);
    } else {
      afficherErreur(form, status, donnees);
    }
  } catch (erreur) {
    if (compteCree) {
      messageCompteCree(form);
    } else {
      afficherErreur(form, 0, null);
    }
  }
  bouton.disabled = false;
  bouton.textContent = texteBouton;
}

document
  .getElementById("form-connexion")
  .addEventListener("submit", function (e) {
    soumettre(e, "/auth/connexion");
  });

document
  .getElementById("form-inscription")
  .addEventListener("submit", function (e) {
    soumettre(e, "/auth/inscription");
  });

boutonDeconnexion.addEventListener("click", async function () {
  boutonDeconnexion.disabled = true;
  messageDeconnexion.hidden = true;
  try {
    const { status } = await requete("POST", "/auth/deconnexion");
    if (status !== 200 && status !== 204) throw new Error("Réponse " + status);
    montrerEtat("formulaires");
  } catch (erreur) {
    messageDeconnexion.textContent = "Déconnexion impossible, réessayez.";
    messageDeconnexion.hidden = false;
  }
  boutonDeconnexion.disabled = false;
});

document.getElementById("reessayer").addEventListener("click", verifierSession);

verifierSession();
