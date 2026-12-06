// TestActions.jsx - page de test de mes actions (en attendant la fiche de Nouran)
import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { requete } from '../api/api.js';
import Actions from '../components/Actions.jsx';

export default function TestActions() {
  const { id } = useParams();
  const [signalement, setSignalement] = useState(null);

  useEffect(function () {
    async function charger() {
      const reponse = await requete('GET', '/signalements/' + id);
      if (reponse.status === 200) setSignalement(reponse.donnees);
    }
    charger();
  }, [id]);

  if (signalement === null) return <p>Chargement… (rechargez en cas de panne simulée)</p>;

  return (
    <>
      <h2>{signalement.titre}</h2>
      <p>Statut actuel : <strong>{signalement.statut}</strong></p>
      <Actions signalement={signalement} onMiseAJour={setSignalement} />
    </>
  );
}