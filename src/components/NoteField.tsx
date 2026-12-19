import { useId } from 'react';
import { graphemeCount, NOTE_MAX_GRAPHEMES, noteProblem } from '../atproto/notes';

// The public note field. "This is public" sits beside every note field
// (PLAN.md safety rule 2), and a card-number lookalike is flagged as typed.
export function NoteField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const id = useId();
  const problem = value ? noteProblem(value) : undefined;
  return (
    <div className="field">
      <div className="field__head">
        <label className="label" htmlFor={id}>
          Optional note
        </label>
        <span className="data-small field__public" id={`${id}-public`}>
          This is public
        </span>
      </div>
      <textarea
        id={id}
        className="field__input field__input--note body-small"
        rows={3}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={`${id}-public ${id}-count${problem ? ` ${id}-problem` : ''}`}
        aria-invalid={problem ? true : undefined}
      />
      <p className="data-small muted field__count" id={`${id}-count`}>
        {graphemeCount(value)} / {NOTE_MAX_GRAPHEMES}
      </p>
      {problem && (
        <p className="body-small field__error" id={`${id}-problem`} role="alert">
          {problem}
        </p>
      )}
    </div>
  );
}
