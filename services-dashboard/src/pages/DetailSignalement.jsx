// DetailSignalement.jsx  : fiche détaillée 

import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import useDonnees from '../hooks/useDonnees.js';
import StatutPastille from '../components/StatutPastille.jsx';
import MessageErreur from '../components/MessageErreur.jsx';
import Actions from '../components/Actions.jsx';
import { formaterDate, formaterDateHeure } from '../outils.js';
import './nouran.css';

export default function DetailSignalement() {
  const { id } = useParams(); // le numéro dans l'adresse : /signalements/3 donne "3"
  const [parametres] = useSearchParams();
  const retour = parametres.get('retour') || ''; // les filtres de la liste, ex. "statut=Nouveau&page=2"

  const { etat, donnees, status, recharger } = useDonnees('/signalements/' + id);

  // Quand Actions change le signalement (statut, commentaire...), il nous renvoie la fiche à jour
  const [miseAJour, setSignalement] = useState(null);
  const signalement = miseAJour !== null && miseAJour.id === Number(id) ? miseAJour : donnees;

  return (
    <>
      <Link className="bouton-secondaire lien-bouton" to={'/signalements' + (retour ? '?' + retour : '')}>
        ← Retour à la liste
      </Link>

      <section aria-live="polite" aria-busy={etat === 'chargement'}>
        {etat === 'chargement' && <p className="message">Chargement du signalement…</p>}

        {etat === 'erreur' && status === 404 && (
          <MessageErreur texte="Ce signalement n'existe pas." />
        )}

        {etat === 'erreur' && status !== 404 && (
          <MessageErreur texte="Le serveur ne répond pas. Vous pouvez réessayer." onReessayer={recharger} />
        )}

        {etat === 'resultat' && (
          <>
            <article className="fiche">
              <h2>
                {signalement.titre} <StatutPastille statut={signalement.statut} />
              </h2>

              <dl>
                <dt>Numéro</dt>
                <dd>{signalement.id}</dd>
                <dt>Catégorie</dt>
                <dd>{signalement.categorie}</dd>
                <dt>Quartier</dt>
                <dd>{signalement.quartier}</dd>
                <dt>Adresse</dt>
                <dd>{signalement.adresse}</dd>
                <dt>Signalé le</dt>
                <dd>{formaterDate(signalement.dateCreation)}</dd>
              </dl>

              <h3>Description</h3>
              <p>{signalement.description}</p>

              {/* Dans le faux serveur, la photo est seulement un nom de fichier */}
              <p>{signalement.photo ? 'Photo jointe : ' + signalement.photo : 'Aucune photo jointe.'}</p>

              <h3>Historique</h3>
              <ul className="historique">
                {signalement.historique.map((h, index) => (
                  <li key={index}>
                    {formaterDateHeure(h.date)} · <StatutPastille statut={h.statut} /> {h.texte}
                  </li>
                ))}
              </ul>
            </article>

            <Actions signalement={signalement} onMiseAJour={setSignalement} />
          </>
        )}
      </section>
    </>
  );
}