// Actions.jsx - les actions d'un agent sur un signalement (DF-04 à DF-07)
// Utilisation dans la fiche : <Actions signalement={signalement} onMiseAJour={setSignalement} />
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { requete } from "../api/api.js";

// Les changements de statut autorisés : on ne propose que ceux-là (DF-05)
const TRANSITIONS = {
  Nouveau: ["Pris en charge", "Rejeté"],
  "Pris en charge": ["En cours", "Rejeté"],
  "En cours": ["Résolu"],
  Résolu: [],
  Rejeté: [],
};

export default function Actions({ signalement, onMiseAJour }) {
  const [enCours, setEnCours] = useState(false); // une action est en train d'être envoyée
  const [message, setMessage] = useState("");
  const [enErreur, setEnErreur] = useState(false);
  const [nouveauStatut, setNouveauStatut] = useState("");
  const naviguer = useNavigate();

  // DF-06 : le commentaire en cours d'écriture et sa visibilité (aucune par défaut)
  const [texteCommentaire, setTexteCommentaire] = useState("");
  const [visibilite, setVisibilite] = useState("");

  // DF-07 : la liste des agents et celui qu'on a choisi
  const [agents, setAgents] = useState([]);
  const [agentChoisi, setAgentChoisi] = useState("");

  // Au premier affichage, on charge la liste des agents
  useEffect(function () {
    async function chargerAgents() {
      const reponse = await requete("GET", "/agents");
      if (reponse.status === 200) setAgents(reponse.donnees);
    }
    chargerAgents();
  }, []);

  // Recharge le signalement complet après une action (pour voir le nouveau commentaire)
  async function recharger() {
    const reponse = await requete("GET", "/signalements/" + signalement.id);
    if (reponse.status === 200) onMiseAJour(reponse.donnees);
  }

  const statutsPossibles = TRANSITIONS[signalement.statut] || [];

  // Traite la réponse du serveur, la même pour toutes les actions
  function traiterReponse(reponse, texteSucces) {
    if (reponse.status === 200 || reponse.status === 201) {
      setEnErreur(false);
      setMessage(texteSucces);
      return true;
    }
    if (reponse.status === 401) {
      naviguer("/connexion"); // session expirée
      return false;
    }
    setEnErreur(true);
    if (reponse.donnees && reponse.donnees.error) {
      setMessage(reponse.donnees.error.message); // le refus expliqué par le serveur
    } else {
      setMessage("Le service est indisponible. Réessayez dans un instant.");
    }
    return false;
  }

  // DF-04 : prendre en charge
  async function prendreEnCharge() {
    setEnCours(true); // le bouton se désactive : pas de double clic
    const reponse = await requete(
      "POST",
      "/signalements/" + signalement.id + "/prise-en-charge",
    );
    setEnCours(false);
    if (traiterReponse(reponse, "Signalement pris en charge.")) {
      onMiseAJour(reponse.donnees); // la fiche affiche le nouveau statut
    }
  }

  // DF-05 : changer le statut
  async function changerStatut(evenement) {
    evenement.preventDefault();
    if (nouveauStatut === "") {
      setEnErreur(true);
      setMessage("Choisissez un nouveau statut.");
      return;
    }
    setEnCours(true);
    const reponse = await requete(
      "PATCH",
      "/signalements/" + signalement.id + "/statut",
      { statut: nouveauStatut },
    );
    setEnCours(false);
    if (
      traiterReponse(reponse, "Statut changé en « " + nouveauStatut + " ».")
    ) {
      onMiseAJour(reponse.donnees);
      setNouveauStatut("");
    }
    // En cas de refus, on n'appelle pas onMiseAJour : l'ancien statut reste affiché
  }

  // DF-06 : ajouter un commentaire
  async function ajouterCommentaire(evenement) {
    evenement.preventDefault();
    if (texteCommentaire.trim() === "" || visibilite === "") {
      setEnErreur(true);
      setMessage("Écrivez un commentaire et choisissez sa visibilité.");
      return;
    }
    setEnCours(true);
    const reponse = await requete(
      "POST",
      "/signalements/" + signalement.id + "/commentaires",
      { texte: texteCommentaire, visibilite: visibilite },
    );
    setEnCours(false);
    if (traiterReponse(reponse, "Commentaire ajouté.")) {
      setTexteCommentaire("");
      setVisibilite(""); // à choisir de nouveau pour le prochain commentaire
      recharger();
    }
  }

  // DF-07 : affecter à un agent (le serveur refuse si on n'est pas responsable : 403)
  async function affecter(evenement) {
    evenement.preventDefault();
    if (agentChoisi === "") {
      setEnErreur(true);
      setMessage("Choisissez un agent.");
      return;
    }
    setEnCours(true);
    const reponse = await requete(
      "PATCH",
      "/signalements/" + signalement.id + "/affectation",
      { agentId: Number(agentChoisi) },
    );
    setEnCours(false);
    if (traiterReponse(reponse, "Signalement affecté.")) {
      onMiseAJour(reponse.donnees);
      setAgentChoisi("");
    }
  }

  // Le nom de l'agent affecté (ou « personne »)
  let nomAffecte = "personne";
  for (const a of agents) {
    if (a.id === signalement.agentId) nomAffecte = a.nom;
  }

  return (
    <section className="actions" aria-labelledby="titre-actions">
      <h3 id="titre-actions">Actions</h3>

      {message !== "" && (
        <p className={enErreur ? "message erreur" : "message"} role="status">
          {message}
        </p>
      )}

      {signalement.statut === "Nouveau" && (
        <button
          type="button"
          className="bouton-principal"
          onClick={prendreEnCharge}
          disabled={enCours}
        >
          {enCours ? "Envoi en cours…" : "Prendre en charge"}
        </button>
      )}

      {statutsPossibles.length > 0 && (
        <form onSubmit={changerStatut}>
          <label htmlFor="nouveau-statut">Nouveau statut</label>
          <select
            id="nouveau-statut"
            value={nouveauStatut}
            onChange={(e) => setNouveauStatut(e.target.value)}
          >
            <option value="">Choisissez</option>
            {statutsPossibles.map((statut) => (
              <option key={statut} value={statut}>
                {statut}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="bouton-secondaire"
            disabled={enCours}
          >
            Changer le statut
          </button>
        </form>
      )}

      {statutsPossibles.length === 0 && (
        <p>Ce signalement est clos : aucun changement de statut possible.</p>
      )}
      <h3>Commentaires</h3>
      {signalement.commentaires.length === 0 && <p>Aucun commentaire.</p>}
      <ul className="commentaires">
        {signalement.commentaires.map((c, index) => (
          <li key={index}>
            <strong>{c.auteur}</strong> ·{" "}
            {new Date(c.date).toLocaleString("fr-FR")} ·{" "}
            {c.visibilite === "interne" ? "Interne" : "Visible du citoyen"}
            <br />
            {c.texte}
          </li>
        ))}
      </ul>

      <form onSubmit={ajouterCommentaire}>
        <label htmlFor="commentaire">Nouveau commentaire</label>
        <textarea
          id="commentaire"
          rows="3"
          maxLength="500"
          value={texteCommentaire}
          onChange={(e) => setTexteCommentaire(e.target.value)}
        />

        <fieldset>
          <legend>Visibilité</legend>
          <label>
            <input
              type="radio"
              name="visibilite"
              value="interne"
              checked={visibilite === "interne"}
              onChange={(e) => setVisibilite(e.target.value)}
            />{" "}
            Interne (agents seulement)
          </label>
          <label>
            <input
              type="radio"
              name="visibilite"
              value="public"
              checked={visibilite === "public"}
              onChange={(e) => setVisibilite(e.target.value)}
            />{" "}
            Visible du citoyen
          </label>
        </fieldset>

        <button type="submit" className="bouton-secondaire" disabled={enCours}>
          Ajouter le commentaire
        </button>
      </form>

      <h3>Affectation</h3>
      <p>
        Affecté à : <strong>{nomAffecte}</strong>
      </p>
      <form onSubmit={affecter}>
        <label htmlFor="agent">Affecter à</label>
        <select
          id="agent"
          value={agentChoisi}
          onChange={(e) => setAgentChoisi(e.target.value)}
        >
          <option value="">Choisissez un agent</option>
          {agents.map((a) => (
            <option key={a.id} value={a.id}>
              {a.nom} ({a.role})
            </option>
          ))}
        </select>
        <button type="submit" className="bouton-secondaire" disabled={enCours}>
          Affecter
        </button>
      </form>
    </section>
  );
}
