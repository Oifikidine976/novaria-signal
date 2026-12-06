// ListeSignalements.jsx  : liste, tri, pagination, filtres dans l'URL 

import { Link, useSearchParams } from 'react-router-dom';
import useDonnees from '../hooks/useDonnees.js';
import StatutPastille from '../components/StatutPastille.jsx';
import MessageErreur from '../components/MessageErreur.jsx';
import { CATEGORIES, QUARTIERS, STATUTS, formaterDate } from '../outils.js';
import './nouran.css';

// Le nom de chaque filtre dans l'adresse, et comment on l'écrit dans le rappel
const NOMS_FILTRES = { statut: 'Statut', categorie: 'Catégorie', quartier: 'Quartier', du: 'Du', au: 'Au' };

export default function ListeSignalements() {
  // Les filtres sont dans l'adresse : /signalements?statut=Nouveau&page=2
  // Un rechargement ou un lien partagé donne donc la même vue
  const [parametres, setParametres] = useSearchParams();
  const texte = parametres.toString();
  const { etat, donnees, recharger } = useDonnees('/signalements' + (texte ? '?' + texte : ''));

  const page = Number(parametres.get('page')) || 1;

  function lire(nom) {
    return parametres.get(nom) || '';
  }

  // Change un filtre dans l'adresse (valeur vide = on l'enlève)
  function changer(nom, valeur) {
    const nouveaux = new URLSearchParams(parametres);
    if (valeur === '') {
      nouveaux.delete(nom);
    } else {
      nouveaux.set(nom, valeur);
    }
    if (nom !== 'page') {
      nouveaux.delete('page'); // un filtre change : on repart de la page 1
    }
    setParametres(nouveaux);
  }

  function reinitialiser() {
    setParametres({});
  }

  // Une liste déroulante de filtre
  function liste(nom, libelle, options) {
    return (
      <div>
        <label htmlFor={nom}>{libelle}</label>
        <select id={nom} value={lire(nom)} onChange={(e) => changer(nom, e.target.value)}>
          <option value="">Tous</option>
          {options.map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
      </div>
    );
  }

  // Rappel des filtres actifs
  const actifs = Object.keys(NOMS_FILTRES)
    .filter((nom) => lire(nom) !== '')
    .map((nom) => NOMS_FILTRES[nom] + ' : ' + lire(nom));

  return (
    <>
      <h2>Signalements</h2>

      <div className="filtres">
        {liste('statut', 'Statut', STATUTS)}
        {liste('categorie', 'Catégorie', CATEGORIES)}
        {liste('quartier', 'Quartier', QUARTIERS)}
        <div>
          <label htmlFor="du">Du</label>
          <input id="du" type="date" value={lire('du')} onChange={(e) => changer('du', e.target.value)} />
        </div>
        <div>
          <label htmlFor="au">Au</label>
          <input id="au" type="date" value={lire('au')} onChange={(e) => changer('au', e.target.value)} />
        </div>
        <div>
          <label htmlFor="tri">Tri</label>
          <select id="tri" value={lire('tri') || 'recent'} onChange={(e) => changer('tri', e.target.value)}>
            <option value="recent">Plus récents d'abord</option>
            <option value="ancien">Plus anciens d'abord</option>
          </select>
        </div>
      </div>

      <p className="rappel">
        Filtres actifs : {actifs.length > 0 ? actifs.join(', ') : 'aucun'}
        {actifs.length > 0 && (
          <button type="button" className="bouton-secondaire" onClick={reinitialiser}>
            Réinitialiser les filtres
          </button>
        )}
      </p>

      <section aria-live="polite" aria-busy={etat === 'chargement'}>
        {etat === 'chargement' && <p className="message">Chargement des signalements…</p>}

        {etat === 'erreur' && (
          <MessageErreur texte="Le serveur ne répond pas. Vos filtres sont conservés." onReessayer={recharger} />
        )}

        {etat === 'resultat' && donnees.items.length === 0 && (
          <div className="message">
            <p>Aucun signalement pour ces filtres.</p>
            <button type="button" className="bouton-secondaire" onClick={reinitialiser}>
              Réinitialiser les filtres
            </button>
          </div>
        )}

        {etat === 'resultat' && donnees.items.length > 0 && (
          <>
            <p>{donnees.total} signalement(s)</p>
            <div className="tableau-defilant">
              <table className="tableau">
                <thead>
                  <tr>
                    <th scope="col">N°</th>
                    <th scope="col">Date</th>
                    <th scope="col">Titre</th>
                    <th scope="col">Catégorie</th>
                    <th scope="col">Quartier</th>
                    <th scope="col">Adresse</th>
                    <th scope="col">Statut</th>
                    <th scope="col">Fiche</th>
                  </tr>
                </thead>
                <tbody>
                  {donnees.items.map((s) => (
                    <tr key={s.id}>
                      <td>{s.id}</td>
                      <td>{formaterDate(s.dateCreation)}</td>
                      <td>{s.titre}</td>
                      <td>{s.categorie}</td>
                      <td>{s.quartier}</td>
                      <td>{s.adresse}</td>
                      <td><StatutPastille statut={s.statut} /></td>
                      <td>
                        {/* ?retour=... garde les filtres, le tri et la page pour le bouton « Retour » */}
                        <Link
                          className="bouton-secondaire lien-bouton"
                          to={'/signalements/' + s.id + '?retour=' + encodeURIComponent(texte)}
                        >
                          Ouvrir
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <nav className="pagination" aria-label="Pagination">
              <button
                type="button"
                className="bouton-secondaire"
                disabled={page <= 1}
                onClick={() => changer('page', String(page - 1))}
              >
                Précédent
              </button>
              <span>Page {donnees.page} sur {donnees.totalPages}</span>
              <button
                type="button"
                className="bouton-secondaire"
                disabled={page >= donnees.totalPages}
                onClick={() => changer('page', String(page + 1))}
              >
                Suivant
              </button>
            </nav>
          </>
        )}
      </section>
    </>
  );
}