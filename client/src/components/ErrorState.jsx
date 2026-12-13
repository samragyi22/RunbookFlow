function ErrorState({ message = 'Something went wrong', onRetry }) {
  return (
    <div className="alert alert--error" role="alert">
      <div className="row row--between">
        <span>{message}</span>
        {onRetry ? (
          <button type="button" className="btn btn--secondary btn--sm" onClick={onRetry}>
            Retry
          </button>
        ) : null}
      </div>
    </div>
  );
}

export default ErrorState;
