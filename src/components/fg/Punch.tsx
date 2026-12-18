// Punch-hole abundance meter: ● ○ ○ ○ common → ● ● ● ● accidental.
const LEVELS = ['common', 'uncommon', 'rare', 'accidental'] as const;

export function Punch({ level }: { level: 1 | 2 | 3 | 4 }) {
  return (
    <span className="fg-punch" role="img" aria-label={`Abundance: ${LEVELS[level - 1]}`}>
      {[1, 2, 3, 4].map((n) => (
        <i key={n} className={n <= level ? 'on' : undefined} />
      ))}
    </span>
  );
}
