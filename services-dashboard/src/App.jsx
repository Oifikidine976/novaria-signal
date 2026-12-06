// App.jsx - la structure commune et la liste des pages (routes)
import { Routes, Route, Navigate } from 'react-router-dom';
import Entete from './components/Entete.jsx';
import Connexion from './pages/Connexion.jsx';
import ListeSignalements from './pages/ListeSignalements.jsx';
import DetailSignalement from './pages/DetailSignalement.jsx';
import Statistiques from './pages/Statistiques.jsx';
import PageIntrouvable from './pages/PageIntrouvable.jsx';

export default function App() {
  return (
    <>
      <p className="bandeau-demo">Mode démonstration : les données sont simulées</p>
      <Entete />
      <main>
        <Routes>
          <Route path="/" element={<Navigate to="/signalements" />} />
          <Route path="/connexion" element={<Connexion />} />
          <Route path="/signalements" element={<ListeSignalements />} />
          <Route path="/signalements/:id" element={<DetailSignalement />} />
          <Route path="/statistiques" element={<Statistiques />} />
          <Route path="*" element={<PageIntrouvable />} />
        </Routes>
      </main>
    </>
  );
}
