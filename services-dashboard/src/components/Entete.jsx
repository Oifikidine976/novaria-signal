// Entete.jsx - le titre, le menu, et l'agent connecté avec la déconnexion (DF-01)
import { NavLink, useNavigate } from 'react-router-dom';
import { requete } from '../api/api.js';

export default function Entete({ agent, setAgent }) {
  const naviguer = useNavigate();

  async function seDeconnecter() {
    const reponse = await requete('POST', '/auth/deconnexion');
    if (reponse.status === 200) {
      setAgent(null); // plus personne de connecté
      naviguer('/connexion');
    }
  }

  return (
    <header>
      <h1>Novaria Signal · Services</h1>
      <nav aria-label="Menu principal">
        <NavLink to="/signalements">Signalements</NavLink>
        <NavLink to="/statistiques">Statistiques</NavLink>
        {agent === null && <NavLink to="/connexion">Connexion</NavLink>}
      </nav>
      {agent !== null && (
        <div className="agent-connecte">
          <span>{agent.nom} ({agent.role})</span>
          <button type="button" className="bouton-secondaire" onClick={seDeconnecter}>
            Se déconnecter
          </button>
        </div>
      )}
    </header>
  );
}