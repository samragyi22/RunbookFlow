import { pluralWord } from '../utils/format.js';

function ProgressBar({ value, max, label = 'Progress', unit }) {
  const percent = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const countText = unit ? `${value} of ${max} ${pluralWord(max, unit)}` : `${value} / ${max}`;

  return (
    <div className="progress">
      <div className="row row--between text-sm">
        <span className="muted">{label}</span>
        <span className="muted">
          {countText} · {percent}%
        </span>
      </div>
      <div className="progress-track" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
        <div className="progress-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

export default ProgressBar;
