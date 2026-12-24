import { ABUNDANCE, type Abundance } from '../../guide/validate';

// Punch-hole abundance meter: ● ○ ○ ○ ○ ○ abundant → ● ● ● ● ● ● unobtanium.
export function Punch({ level }: { level: Abundance }) {
  return (
    <span className="fg-punch" role="img" aria-label={`Abundance: ${ABUNDANCE[level - 1].toLowerCase()}`}>
      {ABUNDANCE.map((_, i) => (
        <i key={i} className={i < level ? 'on' : undefined} />
      ))}
    </span>
  );
}
