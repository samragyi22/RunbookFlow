function ProgressBar({ value, max, label = 'Progress' }) {
  const percent = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;

  return (
    <div className="progress">
      <div className="row row--between text-sm">
        <span className="muted">{label}</span>
        <span className="muted">
          {value} / {max} · {percent}%
        </span>
      </div>
      <div className="progress-track" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
        <div className="progress-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

export default ProgressBar;
