// useDonnees.js - charge une adresse de l'API et dit où on en est (Nouran)
// Utilisation : const { etat, donnees, status, recharger } = useDonnees('/statistiques');
// etat vaut 'chargement', 'erreur' ou 'resultat'
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { requete } from '../api/api.js';

export default function useDonnees(chemin) {
  const [reponse, setReponse] = useState(null); // la dernière réponse reçue
  const [essai, setEssai] = useState(0);        // augmente quand on clique sur « Réessayer »
  const naviguer = useNavigate();

  useEffect(function () {
    let ignorer = false; // passe à true si une demande plus récente a été lancée

    async function charger() {
      const r = await requete('GET', chemin);
      if (ignorer) return;                       // réponse trop vieille : on l'oublie
      if (r.status === 401) {
        naviguer('/connexion');                  // session expirée : retour à la connexion
        return;
      }
      setReponse({ chemin: chemin, essai: essai, status: r.status, donnees: r.donnees });
    }

    charger();
    return function () {
      ignorer = true;
    };
  }, [chemin, essai, naviguer]);

  // Si la réponse ne correspond pas à la demande en cours, on est encore en chargement
  const aJour = reponse !== null && reponse.chemin === chemin && reponse.essai === essai;

  let etat = 'chargement';
  if (aJour) {
    etat = reponse.status === 200 && reponse.donnees ? 'resultat' : 'erreur';
  }

  return {
    etat: etat,
    donnees: aJour ? reponse.donnees : null,
    status: aJour ? reponse.status : null,
    recharger: function () {
      setEssai(essai + 1);
    }
  };
}