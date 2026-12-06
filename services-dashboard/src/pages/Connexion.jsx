// Connexion.jsx - DF-01 : connexion d'un agent ou d'un responsable
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { requete } from '../api/api.js';

export default function Connexion({ setAgent }) {
  // Les "états" : des valeurs que React surveille. Quand elles changent, la page se redessine
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [message, setMessage] = useState('');
  const [envoiEnCours, setEnvoiEnCours] = useState(false);
  const naviguer = useNavigate();

  async function seConnecter(evenement) {
    evenement.preventDefault(); // pas de rechargement de la page

    if (email.trim() === '' || motDePasse === '') {
      setMessage('Saisissez votre e-mail et votre mot de passe.');
      return;
    }

    setEnvoiEnCours(true); // désactive le bouton : pas de double clic
    setMessage('');
    const reponse = await requete('POST', '/auth/connexion', { email: email, motDePasse: motDePasse });
    setEnvoiEnCours(false);

    if (reponse.status === 200) {
      setAgent(reponse.donnees); // on prévient App : l'en-tête affichera le nom
      naviguer('/signalements'); // connecté : on va à la liste
    } else if (reponse.status === 401 || reponse.status === 403) {
      setMessage(reponse.donnees.error.message); // le refus du serveur, affiché clairement
    } else {
      setMessage('Le service est indisponible. Réessayez dans un instant.');
    }
  }

  return (
    <section className="carte-formulaire">
      <h2>Connexion des agents</h2>

      <form onSubmit={seConnecter} noValidate>
        <label htmlFor="email">E-mail</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="username"
        />

        <label htmlFor="mot-de-passe">Mot de passe</label>
        <input
          id="mot-de-passe"
          type="password"
          value={motDePasse}
          onChange={(e) => setMotDePasse(e.target.value)}
          autoComplete="current-password"
        />

        {message !== '' && <p className="message erreur" role="alert">{message}</p>}

        <button type="submit" className="bouton-principal" disabled={envoiEnCours}>
          {envoiEnCours ? 'Connexion en cours…' : 'Se connecter'}
        </button>
      </form>
    </section>
  );
}