import { Fragment, type ReactNode } from 'react';

// design/components/FieldNotes. Rows with nothing to say are left out.
// dt/dd must be direct children of the dl: the bundle's grid and
// first-of-type rules depend on it.
export function FieldNotes({ rows }: { rows: [string, ReactNode][] }) {
  if (rows.length === 0) return null;
  return (
    <section className="fg-notes" aria-label="Card details">
      <dl>
        {rows.map(([label, body]) => (
          <Fragment key={label}>
            <dt className="fg-label">{label}</dt>
            <dd>{body}</dd>
          </Fragment>
        ))}
      </dl>
    </section>
  );
}
