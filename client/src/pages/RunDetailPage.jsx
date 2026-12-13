import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getRun } from '../api/run.api.js';
import ErrorState from '../components/ErrorState.jsx';
import Loading from '../components/Loading.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { formatDateTime, formatDuration, pluralizeSteps } from '../utils/format.js';

function RunDetailPage() {
  const { id } = useParams();
  const [run, setRun] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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

  const steps = run?.stepResults || [];

  const slowestOrder = useMemo(() => {
    let current = null;
    steps.forEach((step) => {
      if (step.durationSec === null || step.durationSec === undefined) return;
      if (!current || step.durationSec > current.durationSec) {
        current = step;
      }
    });
    return current ? current.order : null;
  }, [steps]);

  const chartData = useMemo(
    () =>
      steps.map((step) => ({
        name: `#${step.order}`,
        label: step.title,
        duration: step.durationSec || 0,
      })),
    [steps]
  );

  if (loading) {
    return <Loading label="Loading run summary..." />;
  }

  if (error) {
    return <ErrorState message={error.message} onRetry={load} />;
  }

  if (!run) {
    return <ErrorState message="Run not found" />;
  }

  const doneCount = steps.filter((step) => step.status === 'done').length;
  const skippedCount = steps.filter((step) => step.status === 'skipped').length;

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <div className="row">
            <h1>{run.runbookTitle}</h1>
            <StatusBadge status={run.status} />
          </div>
          <p>
            Started by {run.startedBy?.name || 'Unknown'} · {formatDateTime(run.startedAt)} ·{' '}
            {pluralizeSteps(steps.length)}
          </p>
        </div>
        <div className="row">
          <Link to={`/runs/${run._id}`} className="btn btn--secondary btn--sm">
            Open run
          </Link>
          <Link to="/runs" className="btn btn--secondary btn--sm">
            Back to history
          </Link>
        </div>
      </div>

      <div className="summary-grid">
        <div className="stat-card">
          <div className="stat-label">Total duration</div>
          <div className="stat-value">
            {run.totalDurationSec !== null && run.totalDurationSec !== undefined
              ? formatDuration(run.totalDurationSec)
              : '—'}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Steps done</div>
          <div className="stat-value">
            {doneCount} / {steps.length}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Steps skipped</div>
          <div className="stat-value">{skippedCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed at</div>
          <div className="stat-value text-sm">{run.completedAt ? formatDateTime(run.completedAt) : '—'}</div>
        </div>
      </div>

      <div className="card">
        <h3>Per-step duration (seconds)</h3>
        {steps.length > 0 ? (
          <div style={{ width: '100%', height: 280 }}>
            <ResponsiveContainer>
              <BarChart data={chartData} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e6ef" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(value, name, entry) => [formatDuration(value), entry.payload.label]}
                  labelFormatter={(label) => `Step ${label}`}
                />
                <Bar dataKey="duration" fill="#3355ff" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="muted">No step data available.</p>
        )}
      </div>

      <div className="card">
        <h3>Step timeline</h3>
        <ul className="timeline">
          {steps.map((step) => (
            <li
              key={step.order}
              className={`timeline-item${step.order === slowestOrder ? ' timeline-item--slowest' : ''}`}
            >
              <span className={`timeline-marker timeline-marker--${step.status}`} aria-hidden="true" />
              <div className="timeline-content">
                <div className="row row--between">
                  <div className="row">
                    <strong>
                      #{step.order} {step.title}
                    </strong>
                    <StatusBadge status={step.status} />
                    {step.order === slowestOrder ? <span className="badge badge--high">Slowest</span> : null}
                  </div>
                  <span className="muted text-sm">{formatDuration(step.durationSec)}</span>
                </div>

                {step.instructions ? <p className="checklist-instructions">{step.instructions}</p> : null}

                <div className="step-meta">
                  {step.completedBy ? <span>Completed by {step.completedBy.name}</span> : null}
                  {step.completedAt ? <span>{formatDateTime(step.completedAt)}</span> : null}
                </div>

                {step.note ? <p className="muted text-sm">Note: {step.note}</p> : null}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default RunDetailPage;
