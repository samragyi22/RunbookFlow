import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createRun } from '../api/run.api.js';
import { deleteRunbook, duplicateRunbook, listRunbooks } from '../api/runbook.api.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import Loading from '../components/Loading.jsx';
import Pagination from '../components/Pagination.jsx';
import SeverityBadge from '../components/SeverityBadge.jsx';
import StatsPanel from '../components/StatsPanel.jsx';
import { SEVERITIES, pluralizeSteps } from '../utils/format.js';

const LIMIT = 6;

function RunbooksPage() {
  const navigate = useNavigate();

  const [runbooks, setRunbooks] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: LIMIT, total: 0, pages: 0 });
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [severity, setSeverity] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const { data, pagination: meta } = await listRunbooks({
        page,
        limit: LIMIT,
        search: appliedSearch || undefined,
        severity: severity || undefined,
      });
      setRunbooks(data);
      setPagination(meta);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [page, appliedSearch, severity]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    setPage(1);
    setAppliedSearch(search.trim());
  };

  const handleSeverityChange = (event) => {
    setSeverity(event.target.value);
    setPage(1);
  };

  const handleStartRun = async (runbook) => {
    setActionError(null);
    setBusyId(runbook._id);
    try {
      const run = await createRun(runbook._id);
      navigate(`/runs/${run._id}`);
    } catch (err) {
      setActionError(err);
      setBusyId(null);
    }
  };

  const handleDuplicate = async (runbook) => {
    setActionError(null);
    setBusyId(runbook._id);
    try {
      await duplicateRunbook(runbook._id);
      await load();
    } catch (err) {
      setActionError(err);
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    setActionError(null);
    try {
      await deleteRunbook(pendingDelete._id);
      setPendingDelete(null);
      await load();
    } catch (err) {
      setActionError(err);
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters = Boolean(appliedSearch || severity);

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Runbooks</h1>
          <p>Reusable incident procedures you can execute as tracked checklists.</p>
        </div>
        <Link to="/runbooks/new" className="btn btn--primary">
          New runbook
        </Link>
      </div>

      <form className="card filters" onSubmit={handleSearchSubmit}>
        <div className="field">
          <label htmlFor="search">Search</label>
          <input
            id="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Title, description or tag"
          />
        </div>
        <div className="field">
          <label htmlFor="severity">Severity</label>
          <select id="severity" value={severity} onChange={handleSeverityChange}>
            <option value="">All severities</option>
            {SEVERITIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <div className="row">
          <button type="submit" className="btn btn--secondary">
            Apply
          </button>
          {hasFilters ? (
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                setSearch('');
                setAppliedSearch('');
                setSeverity('');
                setPage(1);
              }}
            >
              Clear
            </button>
          ) : null}
        </div>
      </form>

      {actionError ? <ErrorState message={actionError.message} /> : null}

      {loading ? <Loading label="Loading runbooks..." /> : null}

      {!loading && error ? <ErrorState message={error.message} onRetry={load} /> : null}

      {!loading && !error && runbooks.length === 0 ? (
        <div className="card">
          <EmptyState
            title={hasFilters ? 'No runbooks match your filters' : 'No runbooks yet'}
            message={
              hasFilters
                ? 'Try adjusting or clearing the filters.'
                : 'Create your first runbook to start tracking incident response.'
            }
            action={
              hasFilters ? null : (
                <Link to="/runbooks/new" className="btn btn--primary">
                  New runbook
                </Link>
              )
            }
          />
        </div>
      ) : null}

      {!loading && !error && runbooks.length > 0 ? (
        <>
          <div className="grid grid--runbooks">
            {runbooks.map((runbook) => (
              <article className="card runbook-card" key={runbook._id}>
                <div className="row row--between">
                  <h3>{runbook.title}</h3>
                  <SeverityBadge severity={runbook.severity} />
                </div>

                {runbook.description ? <p className="description">{runbook.description}</p> : null}

                {runbook.tags?.length ? (
                  <div className="tag-list">
                    {runbook.tags.map((tag) => (
                      <span className="tag" key={tag}>
                        {tag}
                      </span>
                    ))}
                  </div>
                ) : null}

                <span className="muted text-sm">{pluralizeSteps(runbook.steps?.length || 0)}</span>

                <StatsPanel runbookId={runbook._id} />

                <div className="card-actions">
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    onClick={() => handleStartRun(runbook)}
                    disabled={busyId === runbook._id}
                  >
                    Start Run
                  </button>
                  <Link to={`/runbooks/${runbook._id}/edit`} className="btn btn--secondary btn--sm">
                    Edit
                  </Link>
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => handleDuplicate(runbook)}
                    disabled={busyId === runbook._id}
                  >
                    Duplicate
                  </button>
                  <button
                    type="button"
                    className="btn btn--danger btn--sm"
                    onClick={() => setPendingDelete(runbook)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>

          <Pagination page={pagination.page} pages={pagination.pages} total={pagination.total} onChange={setPage} />
        </>
      ) : null}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete runbook"
        message={`Delete "${pendingDelete?.title}"? This cannot be undone.`}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}

export default RunbooksPage;
