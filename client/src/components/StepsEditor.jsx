function StepsEditor({ steps, onChange }) {
  const updateStep = (index, field, value) => {
    onChange(steps.map((step, i) => (i === index ? { ...step, [field]: value } : step)));
  };

  const addStep = () => {
    onChange([...steps, { title: '', instructions: '', command: '' }]);
  };

  const removeStep = (index) => {
    onChange(steps.filter((_, i) => i !== index));
  };

  const moveStep = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= steps.length) return;

    const next = [...steps];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  return (
    <div className="steps-editor">
      {steps.map((step, index) => (
        <div className="step-editor-item" key={index}>
          <div className="step-editor-head">
            <span className="step-editor-index">Step {index + 1}</span>
            <div className="step-editor-buttons">
              <button
                type="button"
                className="btn btn--secondary btn--icon"
                onClick={() => moveStep(index, -1)}
                disabled={index === 0}
                aria-label="Move step up"
              >
                ↑
              </button>
              <button
                type="button"
                className="btn btn--secondary btn--icon"
                onClick={() => moveStep(index, 1)}
                disabled={index === steps.length - 1}
                aria-label="Move step down"
              >
                ↓
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--icon"
                onClick={() => removeStep(index)}
                disabled={steps.length === 1}
                aria-label="Remove step"
              >
                Remove
              </button>
            </div>
          </div>

          <div className="stack">
            <div className="field">
              <label htmlFor={`step-title-${index}`}>Title</label>
              <input
                id={`step-title-${index}`}
                value={step.title}
                onChange={(event) => updateStep(index, 'title', event.target.value)}
                placeholder="e.g. Drain traffic from the node"
              />
            </div>
            <div className="field">
              <label htmlFor={`step-instructions-${index}`}>Instructions</label>
              <textarea
                id={`step-instructions-${index}`}
                rows={2}
                value={step.instructions}
                onChange={(event) => updateStep(index, 'instructions', event.target.value)}
                placeholder="What should the operator do?"
              />
            </div>
            <div className="field">
              <label htmlFor={`step-command-${index}`}>Command</label>
              <input
                id={`step-command-${index}`}
                value={step.command}
                onChange={(event) => updateStep(index, 'command', event.target.value)}
                placeholder="kubectl drain node-1"
              />
            </div>
          </div>
        </div>
      ))}

      <button type="button" className="btn btn--secondary" onClick={addStep}>
        + Add step
      </button>
    </div>
  );
}

export default StepsEditor;
