import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { abortRun, completeRun, getRun, updateRunStep } from '../api/run.api.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import ErrorState from '../components/ErrorState.jsx';
import Loading from '../components/Loading.jsx';
import ProgressBar from '../components/ProgressBar.jsx';
import RunStepItem from '../components/RunStepItem.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import useElapsed from '../hooks/useElapsed.js';
import { formatDateTime, formatDuration } from '../utils/format.js';

function RunPage() {
  const { id } = useParams();

  const [run, setRun] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirmAbort, setConfirmAbort] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRun(await getRun(id));
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const finished = Boolean(run) && run.status !== 'in_progress';
  const runElapsed = useElapsed(run?.startedAt, Boolean(run) && !finished);

  const currentOrder = useMemo(() => {
    if (!run) return null;
    const next = run.stepResults.find((step) => step.status === 'pending');
    return next ? next.order : null;
  }, [run]);

  const totalCount = run ? run.stepResults.length : 0;
  const resolvedCount = run ? run.stepResults.filter((step) => step.status !== 'pending').length : 0;

  const handleResolve = async (order, status, note) => {
    setActionError(null);
    setBusy(true);
    try {
      const updated = await updateRunStep(id, order, { status, note });
      setRun(updated);
    } catch (err) {
      setActionError(err);
      if (err.status === 409) {
        await load();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleComplete = async () => {
    setActionError(null);
    setBusy(true);
    try {
      setRun(await completeRun(id));
    } catch (err) {
      setActionError(err);
      if (err.status === 409) await load();
    } finally {
      setBusy(false);
    }
  };

  const handleAbort = async () => {
    setActionError(null);
    setBusy(true);
    try {
      setRun(await abortRun(id));
      setConfirmAbort(false);
    } catch (err) {
      setActionError(err);
      if (err.status === 409) await load();
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <Loading label="Loading run..." />;
  }

  if (error) {
    return <ErrorState message={error.message} onRetry={load} />;
  }

  if (!run) {
    return <ErrorState message="Run not found" />;
  }

  const allResolved = totalCount > 0 && resolvedCount === totalCount;

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <div className="row">
            <h1>{run.runbookTitle}</h1>
            <StatusBadge status={run.status} />
          </div>
          <p>
            Started by {run.startedBy?.name || 'Unknown'} · {formatDateTime(run.startedAt)}
          </p>
        </div>
        <div className="row">
          <Link to="/runs" className="btn btn--secondary btn--sm">
            Back to history
          </Link>
          {finished ? (
            <Link to={`/runs/${run._id}/summary`} className="btn btn--primary btn--sm">
              View summary
            </Link>
          ) : null}
        </div>
      </div>

      {actionError ? <ErrorState message={actionError.message} /> : null}

      <div className="card stack">
        <div className="timers">
          <div className="timer">
            <span className="timer-label">Run time</span>
            <span className="timer-value">
              {finished ? formatDuration(run.totalDurationSec) : formatDuration(runElapsed)}
            </span>
          </div>
          <div className="timer">
            <span className="timer-label">Current step</span>
            <span className="timer-value">{currentOrder ? `#${currentOrder}` : finished ? '—' : 'Done'}</span>
          </div>
          <div className="timer">
            <span className="timer-label">Completed at</span>
            <span className="timer-value text-sm">{run.completedAt ? formatDateTime(run.completedAt) : '—'}</span>
          </div>
        </div>

        <ProgressBar value={resolvedCount} max={totalCount} label="Steps resolved" unit="step" />

        {!finished ? (
          <div className="row row--end">
            <button
              type="button"
              className="btn btn--success"
              onClick={handleComplete}
              disabled={busy || !allResolved}
              title={allResolved ? 'Mark the run complete' : 'Resolve every step first'}
            >
              Complete Run
            </button>
            <button type="button" className="btn btn--danger" onClick={() => setConfirmAbort(true)} disabled={busy}>
              Abort Run
            </button>
          </div>
        ) : null}
      </div>

      <ul className="checklist">
        {run.stepResults.map((step) => (
          <RunStepItem
            key={step.order}
            step={step}
            isCurrent={step.order === currentOrder}
            runFinished={finished}
            busy={busy}
            onResolve={handleResolve}
          />
        ))}
      </ul>

      <ConfirmDialog
        open={confirmAbort}
        title="Abort run"
        message="Abort this run? Remaining steps will stay pending and the run will be marked aborted."
        confirmLabel="Abort run"
        busy={busy}
        onConfirm={handleAbort}
        onCancel={() => setConfirmAbort(false)}
      />
    </div>
  );
}

export default RunPage;
