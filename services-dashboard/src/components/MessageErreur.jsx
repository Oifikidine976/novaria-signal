// MessageErreur.jsx - un message d'erreur compréhensible avec un bouton « Réessayer »
export default function MessageErreur({ texte, onReessayer }) {
  return (
    <div className="message erreur" role="alert">
      <p>{texte}</p>
      {onReessayer && (
        <button type="button" className="bouton-secondaire" onClick={onReessayer}>
          Réessayer
        </button>
      )}
    </div>
  );
}