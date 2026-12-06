// Entete.jsx - le titre et le menu, affichés sur toutes les pages
import { NavLink } from 'react-router-dom';

export default function Entete() {
  return (
    <header>
      <h1>Novaria Signal · Services</h1>
      <nav aria-label="Menu principal">
        <NavLink to="/signalements">Signalements</NavLink>
        <NavLink to="/statistiques">Statistiques</NavLink>
        <NavLink to="/connexion">Connexion</NavLink>
      </nav>
    </header>
  );
}
