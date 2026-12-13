import { useEffect, useState } from 'react';
import { getRunbookStats } from '../api/runbook.api.js';
import { formatDuration } from '../utils/format.js';

function StatsPanel({ runbookId }) {
  const [stats, setStats] = useState(null);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let active = true;
    setStatus('loading');

    getRunbookStats(runbookId)
      .then((data) => {
        if (active) {
          setStats(data);
          setStatus('ready');
        }
      })
      .catch(() => {
        if (active) setStatus('error');
      });

    return () => {
      active = false;
    };
  }, [runbookId]);

  return (
    <div className="stats">
      <strong className="text-sm">Run stats</strong>
      {status === 'loading' ? <p className="muted text-sm">Loading stats...</p> : null}
      {status === 'error' ? <p className="muted text-sm">Stats unavailable</p> : null}
      {status === 'ready' && stats ? (
        <div className="stats-grid">
          <div>
            <div className="stats-value">{stats.totalRuns ?? 0}</div>
            <div className="stats-label">Total runs</div>
          </div>
          <div>
            <div className="stats-value">{stats.completedRuns ?? 0}</div>
            <div className="stats-label">Completed</div>
          </div>
          <div>
            <div className="stats-value">{formatDuration(stats.avgDurationSec)}</div>
            <div className="stats-label">Avg duration</div>
          </div>
          <div>
            <div className="stats-value">
              {stats.slowestStep ? `#${stats.slowestStep.order} ${stats.slowestStep.title}` : '—'}
            </div>
            <div className="stats-label">Slowest step</div>
          </div>
          <div>
            <div className="stats-value">
              {stats.mostSkippedStep
                ? `#${stats.mostSkippedStep.order} ${stats.mostSkippedStep.title} (${stats.mostSkippedStep.skipCount})`
                : '—'}
            </div>
            <div className="stats-label">Most skipped</div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default StatsPanel;
