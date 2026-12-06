// outils.js - listes et petites fonctions utilisées par mes pages (Nouran)

export const CATEGORIES = ['Voirie', 'Éclairage public', 'Déchets', 'Mobilier urbain', 'Circulation'];
export const QUARTIERS = ['Centre-ville', 'Le Port', 'Les Hauts', 'Quartier de la Gare', 'Novaria Nord'];
export const STATUTS = ['Nouveau', 'Pris en charge', 'En cours', 'Résolu', 'Rejeté'];

// "2026-11-25T18:40:00Z" devient "25/11/2026"
export function formaterDate(texte) {
  return new Date(texte).toLocaleDateString('fr-FR');
}

// Pareil avec l'heure : "25/11/2026 19:40"
export function formaterDateHeure(texte) {
  return new Date(texte).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
}