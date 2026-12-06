// PageIntrouvable.jsx - adresse qui n'existe pas
import { Link } from 'react-router-dom';

export default function PageIntrouvable() {
  return (
    <>
      <h2>Page introuvable</h2>
      <p><Link to="/signalements">Retour à la liste des signalements</Link></p>
    </>
  );
}
