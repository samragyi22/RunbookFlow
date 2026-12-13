import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { createRunbook, getRunbook, updateRunbook } from '../api/runbook.api.js';
import ErrorState from '../components/ErrorState.jsx';
import Loading from '../components/Loading.jsx';
import StepsEditor from '../components/StepsEditor.jsx';
import { SEVERITIES } from '../utils/format.js';

const emptyStep = { title: '', instructions: '', command: '' };

function RunbookFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({ title: '', description: '', severity: 'medium', tags: '' });
  const [steps, setSteps] = useState([{ ...emptyStep }]);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isEdit) {
      return undefined;
    }

    let active = true;
    setLoading(true);

    getRunbook(id)
      .then((runbook) => {
        if (!active) return;
        setForm({
          title: runbook.title,
          description: runbook.description || '',
          severity: runbook.severity,
          tags: (runbook.tags || []).join(', '),
        });
        setSteps(
          runbook.steps.map((step) => ({
            title: step.title,
            instructions: step.instructions || '',
            command: step.command || '',
          }))
        );
      })
      .catch((err) => {
        if (active) setLoadError(err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, isEdit]);

  const handleFieldChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const validate = () => {
    const errors = {};
    const title = form.title.trim();

    if (title.length < 3 || title.length > 120) {
      errors.title = 'Title must be between 3 and 120 characters';
    }

    if (steps.length === 0) {
      errors.steps = 'A runbook requires at least one step';
    }

    steps.forEach((step, index) => {
      if (!step.title.trim()) {
        errors[`step-${index}`] = `Step ${index + 1} needs a title`;
      }
    });

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError(null);

    if (!validate()) {
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      severity: form.severity,
      tags: form.tags
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
      steps: steps.map((step) => ({
        title: step.title.trim(),
        instructions: step.instructions.trim(),
        command: step.command.trim(),
      })),
    };

    setSubmitting(true);
    try {
      if (isEdit) {
        await updateRunbook(id, payload);
      } else {
        await createRunbook(payload);
      }
      navigate('/runbooks');
    } catch (err) {
      setSubmitError(err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <Loading label="Loading runbook..." />;
  }

  if (loadError) {
    return <ErrorState message={loadError.message} />;
  }

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>{isEdit ? 'Edit runbook' : 'New runbook'}</h1>
          <p>Define the ordered steps an operator should follow during an incident.</p>
        </div>
      </div>

      {submitError ? (
        <div className="alert alert--error" role="alert">
          <div>{submitError.message}</div>
          {submitError.errors?.length ? (
            <ul>
              {submitError.errors.map((item) => (
                <li key={item.field}>{item.message}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <form className="card form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="title">Title</label>
          <input
            id="title"
            name="title"
            className={fieldErrors.title ? 'input--error' : undefined}
            value={form.title}
            onChange={handleFieldChange}
            placeholder="e.g. Database failover"
          />
          {fieldErrors.title ? <span className="field-error">{fieldErrors.title}</span> : null}
        </div>

        <div className="field">
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            name="description"
            rows={3}
            value={form.description}
            onChange={handleFieldChange}
            placeholder="When should this runbook be used?"
          />
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="severity">Severity</label>
            <select id="severity" name="severity" value={form.severity} onChange={handleFieldChange}>
              {SEVERITIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="tags">Tags (comma separated)</label>
            <input
              id="tags"
              name="tags"
              value={form.tags}
              onChange={handleFieldChange}
              placeholder="database, failover, prod"
            />
          </div>
        </div>

        <div className="field">
          <label>Steps</label>
          {fieldErrors.steps ? <span className="field-error">{fieldErrors.steps}</span> : null}
          <StepsEditor steps={steps} onChange={setSteps} />
          {steps.map((_, index) =>
            fieldErrors[`step-${index}`] ? (
              <span className="field-error" key={`error-${index}`}>
                {fieldErrors[`step-${index}`]}
              </span>
            ) : null
          )}
        </div>

        <div className="row row--end">
          <button type="button" className="btn btn--secondary" onClick={() => navigate('/runbooks')}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary" disabled={submitting}>
            {submitting ? 'Saving...' : isEdit ? 'Save changes' : 'Create runbook'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default RunbookFormPage;
