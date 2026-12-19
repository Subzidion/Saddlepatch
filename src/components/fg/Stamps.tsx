import { Stamp, type Status } from './Stamp';

// A card can carry one stamp per record: wanted and sighted together when
// it's both owned and on the wishlist. They sit side by side in the stamp's
// usual corner, sighted in the corner itself. Only sighted presses in.
export function Stamps({ statuses, press }: { statuses: Status[]; press?: boolean }) {
  if (statuses.length === 0) return null;
  const ordered = [...statuses].sort((a, b) => (a.kind === 'sighted' ? 1 : 0) - (b.kind === 'sighted' ? 1 : 0));
  return (
    <span className="stamps">
      {ordered.map((s) =>
        s.kind === 'sighted' && s.count && s.count > 1 ? (
          <StampStack key={s.kind} status={s} press={press} />
        ) : (
          <Stamp key={s.kind} status={s} press={press && s.kind === 'sighted'} />
        ),
      )}
    </span>
  );
}

// More than one copy: plain stamp discs peek out behind the sighted stamp,
// up and to the left, like a small pile of passport entries. Two copies show
// two stamps; three or more show three. Upright and flat: no rotation or
// shadow. The exact count is in the stamp's label and on the card page.
function StampStack({ status, press }: { status: Status; press?: boolean }) {
  const count = status.kind === 'sighted' ? (status.count ?? 1) : 1;
  const behind = Math.min(count, 3) - 1;
  return (
    <span className={`stamp-stack stamp-stack--${behind}`}>
      {Array.from({ length: behind }, (_, i) => (
        <svg key={i} className={`stamp-stack__back stamp-stack__back--${behind - i}`} viewBox="0 0 100 100" aria-hidden="true">
          <circle className="disc" cx="50" cy="50" r="47" />
          <circle className="inner" cx="50" cy="50" r="30" />
        </svg>
      ))}
      <Stamp status={status} press={press} />
    </span>
  );
}
