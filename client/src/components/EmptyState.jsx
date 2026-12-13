function EmptyState({ title, message, action }) {
  return (
    <div className="state-block">
      <h3>{title}</h3>
      {message ? <p>{message}</p> : null}
      {action}
    </div>
  );
}

export default EmptyState;
