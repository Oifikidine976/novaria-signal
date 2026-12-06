// Statistiques.jsx  statistiques et DF-09 indicateurs 

import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import useDonnees from '../hooks/useDonnees.js';
import MessageErreur from '../components/MessageErreur.jsx';
import { formaterDateHeure } from '../outils.js';
import './nouran.css';

// { Voirie: 3, Déchets: 2 } devient [{ nom: 'Voirie', nombre: 3 }, { nom: 'Déchets', nombre: 2 }]
function enLignes(objet) {
  return Object.keys(objet).map((nom) => ({ nom: nom, nombre: objet[nom] }));
}

// Un graphique en barres + les mêmes chiffres en tableau (pour ceux qui ne voient pas le graphique)
function Graphique({ titre, lignes, horizontal }) {
  return (
    <section className="graphique">
      <h3>{titre}</h3>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={lignes} layout={horizontal ? 'vertical' : 'horizontal'}>
          <CartesianGrid strokeDasharray="3 3" />
          {horizontal ? <XAxis type="number" allowDecimals={false} /> : <XAxis dataKey="nom" />}
          {horizontal ? <YAxis type="category" dataKey="nom" width={140} /> : <YAxis allowDecimals={false} />}
          <Tooltip />
          <Bar dataKey="nombre" name="Signalements" fill="#0b6e6e" />
        </BarChart>
      </ResponsiveContainer>

      <details>
        <summary>Voir les chiffres en tableau</summary>
        <table className="tableau">
          <thead>
            <tr>
              <th scope="col">{titre}</th>
              <th scope="col">Signalements</th>
            </tr>
          </thead>
          <tbody>
            {lignes.map((l) => (
              <tr key={l.nom}>
                <td>{l.nom}</td>
                <td>{l.nombre}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}

export default function Statistiques() {
  const indicateurs = useDonnees('/indicateurs'); // DF-09
  const stats = useDonnees('/statistiques');      // DF-08

  // L'heure d'ouverture de la page, pour savoir si les chiffres sont périmés (plus de 24 h)
  const [maintenant] = useState(Date.now);
  let perime = false;
  if (indicateurs.etat === 'resultat') {
    perime = maintenant - new Date(indicateurs.donnees.dateCalcul) > 24 * 60 * 60 * 1000;
  }

  return (
    <>
      <h2>Statistiques</h2>

      <section aria-labelledby="titre-indicateurs" aria-busy={indicateurs.etat === 'chargement'}>
        <h3 id="titre-indicateurs">Indicateurs</h3>

        {indicateurs.etat === 'chargement' && <p className="message">Chargement des indicateurs…</p>}

        {indicateurs.etat === 'erreur' && (
          <MessageErreur texte="Indicateurs indisponibles : le serveur ne répond pas." onReessayer={indicateurs.recharger} />
        )}

        {indicateurs.etat === 'resultat' && (
          <>
            <div className="indicateurs">
              <div className="indicateur">
                <p className="valeur">{indicateurs.donnees.ouvertes}</p>
                <p>demandes ouvertes</p>
              </div>
              <div className="indicateur">
                {/* Pas de signalement résolu : on écrit « indisponible », jamais 0 */}
                <p className="valeur">
                  {typeof indicateurs.donnees.delaiMoyenJours === 'number'
                    ? indicateurs.donnees.delaiMoyenJours + ' jours'
                    : 'indisponible'}
                </p>
                <p>délai moyen de résolution</p>
              </div>
            </div>
            <p>Calculé le {formaterDateHeure(indicateurs.donnees.dateCalcul)}</p>
            {perime && (
              <p className="message erreur">Données périmées : calculées il y a plus de 24 heures.</p>
            )}
          </>
        )}
      </section>

      <section aria-labelledby="titre-graphiques" aria-busy={stats.etat === 'chargement'}>
        <h3 id="titre-graphiques">Signalements par catégorie, quartier et mois</h3>

        {stats.etat === 'chargement' && <p className="message">Chargement des statistiques…</p>}

        {stats.etat === 'erreur' && (
          <MessageErreur texte="Statistiques indisponibles : le serveur ne répond pas." onReessayer={stats.recharger} />
        )}

        {stats.etat === 'resultat' && (
          <>
            <p>Calculé le {formaterDateHeure(stats.donnees.dateCalcul)}</p>
            <Graphique
              titre="Par catégorie"
              horizontal
              lignes={enLignes(stats.donnees.parCategorie).sort((a, b) => b.nombre - a.nombre)}
            />
            <Graphique
              titre="Par quartier"
              horizontal
              lignes={enLignes(stats.donnees.parQuartier).sort((a, b) => b.nombre - a.nombre)}
            />
            <Graphique
              titre="Par mois"
              lignes={enLignes(stats.donnees.parMois).sort((a, b) => a.nom.localeCompare(b.nom))}
            />
          </>
        )}
      </section>
    </>
  );
}