import { useId } from 'react';
import { saddlePatchTile } from './saddlePatches';

const TILE = 1200;
// Fixed seed: change it to reshuffle the pattern; keep it to keep the cover.
const SEED = 2009;
const patches = saddlePatchTile(SEED, TILE, 18);

// The home cover's saddle-patch pattern (design README §5). Decorative only.
export function SaddlePatchPattern() {
  const id = useId();
  return (
    <svg className="saddle-pattern" aria-hidden="true" focusable="false">
      <defs>
        <pattern id={id} width={TILE} height={TILE} patternUnits="userSpaceOnUse">
          {patches.map((p, i) => (
            <path key={i} d={p.d} className={`saddle-pattern__${p.tone}`} />
          ))}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
