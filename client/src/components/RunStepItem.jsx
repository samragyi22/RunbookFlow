import { useState } from 'react';
import StatusBadge from './StatusBadge.jsx';
import useElapsed from '../hooks/useElapsed.js';
import { copyToClipboard } from '../utils/clipboard.js';
import { formatDateTime, formatDuration } from '../utils/format.js';

function RunStepItem({ step, isCurrent, runFinished, busy, onResolve }) {
  const [note, setNote] = useState('');
  const [copied, setCopied] = useState(false);

  const elapsed = useElapsed(step.startedAt, isCurrent && step.status === 'pending' && !runFinished);

  const handleCopy = async () => {
    if (!step.command) return;
    const ok = await copyToClipboard(step.command);
    setCopied(ok);
    if (ok) {
      setTimeout(() => setCopied(false), 1500);
    }
  };

  const handleResolve = (status) => {
    onResolve(step.order, status, note.trim() || undefined);
    setNote('');
  };

  return (
    <li
      className={`checklist-item checklist-item--${step.status}${isCurrent ? ' checklist-item--current' : ''}`}
    >
      <div className="checklist-head">
        <span className="checklist-order">{step.order}</span>
        <span className="checklist-title">{step.title}</span>
        <StatusBadge status={step.status} />
      </div>

      <div className="checklist-body">
        {step.instructions ? <p className="checklist-instructions">{step.instructions}</p> : null}

        {step.command ? (
          <div className="command">
            <code>{step.command}</code>
            <button type="button" className="command-copy" onClick={handleCopy}>
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        ) : null}

        <div className="step-meta">
          {isCurrent && step.status === 'pending' && !runFinished ? (
            <span>Elapsed {formatDuration(elapsed)}</span>
          ) : null}
          {step.durationSec !== null && step.durationSec !== undefined ? (
            <span>Duration {formatDuration(step.durationSec)}</span>
          ) : null}
          {step.completedBy ? <span>By {step.completedBy.name}</span> : null}
          {step.completedAt ? <span>{formatDateTime(step.completedAt)}</span> : null}
          {step.note ? <span>Note: {step.note}</span> : null}
        </div>

        {isCurrent && !runFinished ? (
          <div className="note-row">
            <input
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Add a note (optional)"
              aria-label={`Note for step ${step.order}`}
            />
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => handleResolve('done')}
              disabled={busy}
            >
              Done
            </button>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => handleResolve('skipped')}
              disabled={busy}
            >
              Skip
            </button>
          </div>
        ) : null}
      </div>
    </li>
  );
}

export default RunStepItem;
