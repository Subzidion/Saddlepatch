import { useState } from 'react';

// Removing an entry asks for confirmation first (PLAN.md), inline rather
// than in a browser dialog.
export function RemoveButton({
  label = 'Remove',
  what,
  onRemove,
  disabled,
}: {
  label?: string;
  what: string;
  onRemove: () => void;
  disabled?: boolean;
}) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" className="fg-btn fg-btn--text" onClick={() => setAsking(true)} disabled={disabled}>
        {label}
      </button>
    );
  }
  return (
    <span className="confirm" role="group" aria-label={`Remove ${what}?`}>
      <span className="body-small">Remove {what}?</span>
      <button
        type="button"
        className="fg-btn fg-btn--quiet"
        autoFocus
        disabled={disabled}
        onClick={() => {
          setAsking(false);
          onRemove();
        }}
      >
        Remove
      </button>
      <button type="button" className="fg-btn fg-btn--text" onClick={() => setAsking(false)}>
        Keep
      </button>
    </span>
  );
}
