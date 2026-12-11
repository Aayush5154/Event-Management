let fieldCounter = 0;

function useFieldId(id, label) {
  // Stable ids so the label always points at its control.
  if (id) {
    return id;
  }

  fieldCounter += 1;
  return `${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${fieldCounter}`;
}

/**
 * A labelled input with an inline error message.
 * The error is linked with aria-describedby, so screen readers announce it.
 */
export default function Field({ label, id, error, hint, className = '', ...inputProps }) {
  const fieldId = useFieldId(id, label);
  const errorId = `${fieldId}-error`;

  return (
    <div className={className}>
      <label htmlFor={fieldId} className="field-label">
        {label}
      </label>
      <input
        id={fieldId}
        className="field-input"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        {...inputProps}
      />
      {hint && !error ? <p className="mt-1.5 text-xs text-slate-500">{hint}</p> : null}
      {error ? (
        <p id={errorId} className="field-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Same look as Field, but for a fixed list of choices. */
export function SelectField({ label, id, error, options = [], className = '', ...selectProps }) {
  const fieldId = useFieldId(id, label);
  const errorId = `${fieldId}-error`;

  return (
    <div className={className}>
      <label htmlFor={fieldId} className="field-label">
        {label}
      </label>
      <select
        id={fieldId}
        className="field-input"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        {...selectProps}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error ? (
        <p id={errorId} className="field-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
