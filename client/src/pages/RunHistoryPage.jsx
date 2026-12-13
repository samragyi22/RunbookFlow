import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listRuns } from '../api/run.api.js';
import { listRunbooks } from '../api/runbook.api.js';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import Loading from '../components/Loading.jsx';
import Pagination from '../components/Pagination.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { RUN_STATUSES, formatDateTime, formatDuration, pluralizeSteps } from '../utils/format.js';

const LIMIT = 10;

function RunHistoryPage() {
  const [runs, setRuns] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: LIMIT, total: 0, pages: 0 });
  const [runbooks, setRunbooks] = useState([]);
  const [filters, setFilters] = useState({ runbook: '', status: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    listRunbooks({ page: 1, limit: 100 })
      .then(({ data }) => {
        if (active) setRunbooks(data);
      })
      .catch(() => {
        if (active) setRunbooks([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, pagination: meta } = await listRuns({
        page,
        limit: LIMIT,
        runbook: filters.runbook || undefined,
        status: filters.status || undefined,
        from: filters.from || undefined,
        to: filters.to || undefined,
      });
      setRuns(data);
      setPagination(meta);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => {
    load();
  }, [load]);

  const handleFilterChange = (event) => {
    const { name, value } = event.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
    setPage(1);
  };

  const hasFilters = Boolean(filters.runbook || filters.status || filters.from || filters.to);

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Run history</h1>
          <p>Every execution of your runbooks, with durations and outcomes.</p>
        </div>
      </div>

      <div className="card filters">
        <div className="field">
          <label htmlFor="runbook">Runbook</label>
          <select id="runbook" name="runbook" value={filters.runbook} onChange={handleFilterChange}>
            <option value="">All runbooks</option>
            {runbooks.map((runbook) => (
              <option key={runbook._id} value={runbook._id}>
                {runbook.title}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="status">Status</label>
          <select id="status" name="status" value={filters.status} onChange={handleFilterChange}>
            <option value="">All statuses</option>
            {RUN_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="from">From</label>
          <input id="from" name="from" type="date" value={filters.from} onChange={handleFilterChange} />
        </div>
        <div className="field">
          <label htmlFor="to">To</label>
          <input id="to" name="to" type="date" value={filters.to} onChange={handleFilterChange} />
        </div>
        {hasFilters ? (
          <div className="row">
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                setFilters({ runbook: '', status: '', from: '', to: '' });
                setPage(1);
              }}
            >
              Clear
            </button>
          </div>
        ) : null}
      </div>

      {loading ? <Loading label="Loading run history..." /> : null}

      {!loading && error ? <ErrorState message={error.message} onRetry={load} /> : null}

      {!loading && !error && runs.length === 0 ? (
        <div className="card">
          <EmptyState
            title={hasFilters ? 'No runs match your filters' : 'No runs yet'}
            message={hasFilters ? 'Try widening the date range or clearing filters.' : 'Start a run from the Runbooks page.'}
          />
        </div>
      ) : null}

      {!loading && !error && runs.length > 0 ? (
        <>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Runbook</th>
                  <th>Steps</th>
                  <th>Status</th>
                  <th>Started</th>
                  <th>Completed</th>
                  <th>Duration</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {runs.map((run) => (
                  <tr key={run._id}>
                    <td>{run.runbookTitle}</td>
                    <td>{run.stepResults ? pluralizeSteps(run.stepResults.length) : '—'}</td>
                    <td>
                      <StatusBadge status={run.status} />
                    </td>
                    <td>{formatDateTime(run.startedAt)}</td>
                    <td>{run.completedAt ? formatDateTime(run.completedAt) : '—'}</td>
                    <td>{run.totalDurationSec !== null && run.totalDurationSec !== undefined ? formatDuration(run.totalDurationSec) : '—'}</td>
                    <td>
                      <div className="row">
                        <Link to={`/runs/${run._id}`} className="btn btn--secondary btn--sm">
                          Open
                        </Link>
                        <Link to={`/runs/${run._id}/summary`} className="btn btn--ghost btn--sm">
                          Summary
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination page={pagination.page} pages={pagination.pages} total={pagination.total} onChange={setPage} />
        </>
      ) : null}
    </div>
  );
}

export default RunHistoryPage;
