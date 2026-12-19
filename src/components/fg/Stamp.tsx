import { useId } from 'react';
import { plateNo } from './format';

// design/components/Stamp: a round sighting stamp, upright, one per plate.
// Statuses come from the signed-in collector's records (PLAN.md Phase 2).
export type Status =
  | { kind: 'sighted'; date: Date; count?: number }
  | { kind: 'wanted'; plate: number }
  | { kind: 'trade'; count: number };

const RING = {
  sighted: 'SIGHTED · PUGET SOUND · SIGHTED ·',
  wanted: 'WANTED · NOT YET SIGHTED · WANTED ·',
  trade: 'FOR TRADE · DUPLICATE · FOR TRADE ·',
};

export function Stamp({ status, press = false }: { status: Status; press?: boolean }) {
  const id = useId();
  const className = [
    'fg-stamp',
    status.kind === 'wanted' && 'fg-stamp--wanted',
    status.kind === 'trade' && 'fg-stamp--trade',
    press && 'fg-stamp--press',
  ]
    .filter(Boolean)
    .join(' ');

  let label: string;
  let mid: React.ReactNode;
  if (status.kind === 'sighted') {
    const d = status.date;
    label = `Collected ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`;
    if (status.count && status.count > 1) label += `, ${status.count} copies`;
    mid = (
      <>
        <text className="mid" x="50" y="49" fontSize="13">
          {d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }).toUpperCase()}
        </text>
        <text className="mid" x="50" y="63" fontSize="11">
          {d.getFullYear()}
        </text>
      </>
    );
  } else if (status.kind === 'wanted') {
    label = 'Wanted';
    mid = (
      <text className="mid" x="50" y="53" fontSize="13">
        No {plateNo(status.plate)}
      </text>
    );
  } else {
    label = `For trade, ${status.count} duplicate${status.count === 1 ? '' : 's'}`;
    mid = (
      <text className="mid" x="50" y="53" fontSize="13">
        × {status.count}
      </text>
    );
  }

  return (
    <span className={className} role="img" aria-label={label}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <path id={id} d="M14,50 a36,36 0 1,1 72,0 a36,36 0 1,1 -72,0" />
        </defs>
        <circle className="disc" cx="50" cy="50" r="47" />
        <circle className="inner" cx="50" cy="50" r="30" />
        <text className="ring">
          <textPath href={`#${id}`} textLength="224" lengthAdjust="spacing">
            {RING[status.kind]}
          </textPath>
        </text>
        {mid}
      </svg>
    </span>
  );
}
