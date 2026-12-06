// App.jsx - la structure commune et la liste des pages (routes)
import { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { requete } from './api/api.js';
import Entete from './components/Entete.jsx';
import Connexion from './pages/Connexion.jsx';
import ListeSignalements from './pages/ListeSignalements.jsx';
import DetailSignalement from './pages/DetailSignalement.jsx';
import Statistiques from './pages/Statistiques.jsx';
import PageIntrouvable from './pages/PageIntrouvable.jsx';
import TestActions from './pages/TestActions.jsx';

export default function App() {

  // Qui est connecté ? null = personne
  const [agent, setAgent] = useState(null);

  // Au premier affichage, on demande au serveur s'il y a déjà une session
  useEffect(function () {
    async function verifierSession() {
      const reponse = await requete('GET', '/auth/session');
      if (reponse.status === 200) {
        setAgent(reponse.donnees);
      }
    }
    verifierSession();
  }, []);

  return (
    <>
      <p className="bandeau-demo">Mode démonstration : les données sont simulées</p>
      <Entete agent={agent} setAgent={setAgent} />
      <main>
        <Routes>
          <Route path="/" element={<Navigate to="/signalements" />} />
          <Route path="/connexion" element={<Connexion setAgent={setAgent} />} />
          <Route path="/signalements" element={<ListeSignalements />} />
          <Route path="/signalements/:id" element={<DetailSignalement />} />
          <Route path="/statistiques" element={<Statistiques />} />
          <Route path="*" element={<PageIntrouvable />} />
          <Route path="/test-actions/:id" element={<TestActions />} />
        </Routes>
      </main>
    </>
  );
}
