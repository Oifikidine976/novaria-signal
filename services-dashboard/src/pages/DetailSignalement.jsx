// DetailSignalement.jsx - DF-03 : fiche détaillée (Nouran)
// Les actions DF-04 à DF-07 (Mohamed) seront dans le composant Actions.jsx, ajouté dans cette page
import { useParams } from 'react-router-dom';

export default function DetailSignalement() {
  const { id } = useParams(); // le numéro dans l'adresse : /signalements/3 donne "3"
  return <h2>Signalement n°{id}</h2>;
}
