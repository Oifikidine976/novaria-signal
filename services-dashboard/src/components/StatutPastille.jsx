// StatutPastille.jsx - un statut avec un symbole ET un texte (jamais la couleur seule)
const STYLES = {
  'Nouveau': { classe: 'nouveau', icone: '●' },
  'Pris en charge': { classe: 'pris', icone: '◆' },
  'En cours': { classe: 'encours', icone: '◐' },
  'Résolu': { classe: 'resolu', icone: '✓' },
  'Rejeté': { classe: 'rejete', icone: '✕' }
};

export default function StatutPastille({ statut }) {
  const style = STYLES[statut] || { classe: '', icone: '?' };
  return (
    <span className={'statut ' + style.classe}>
      {style.icone} {statut}
    </span>
  );
}