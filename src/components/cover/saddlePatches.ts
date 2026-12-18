// Geometry for the home cover's saddle-patch pattern (design README §5).
//
// A saddle patch is the grey marking behind an orca's dorsal fin: a rounded,
// slightly hooked blob, wider than it is tall. Each patch here is an ellipse
// whose radius is nudged at evenly spaced points, bent into a shallow
// crescent, rotated, and closed with a smooth curve. Placement and shape come
// from a seeded generator, so the pattern is the same on every visit.

export interface Patch {
  d: string; // SVG path data
  tone: 'fog' | 'paper';
}

// mulberry32: a small, fast, seedable PRNG. Same seed, same sequence.
export function seededRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Point = [number, number];

// Closed Catmull-Rom spline through the points, as cubic Béziers.
function smoothClosedPath(pts: Point[]): string {
  const n = pts.length;
  const f = (v: number) => v.toFixed(1);
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [pts[(i - 1 + n) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]];
    const c1: Point = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Point = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f(c1[0])},${f(c1[1])} ${f(c2[0])},${f(c2[1])} ${f(p2[0])},${f(p2[1])}`;
  }
  return `${d}Z`;
}

export function patchPoints(cx: number, cy: number, rx: number, rand: () => number): Point[] {
  const ry = rx * (0.38 + rand() * 0.2); // wider than tall
  const bend = ry * (0.5 + rand() * 0.6); // how far the ends hook up
  const rot = ((rand() - 0.5) * 50 * Math.PI) / 180; // ±25°
  const sides = 10;
  const pts: Point[] = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    const wobble = 1 + (rand() - 0.5) * 0.36; // ±18% radius jitter
    let x = Math.cos(a) * rx * wobble;
    let y = Math.sin(a) * ry * wobble;
    y -= bend * (x / rx) ** 2; // bend into a shallow crescent
    // The trailing end tapers, like a saddle patch sweeping back.
    if (x > 0) y *= 1 - 0.35 * (x / rx);
    [x, y] = [x * Math.cos(rot) - y * Math.sin(rot), x * Math.sin(rot) + y * Math.cos(rot)];
    pts.push([cx + x, cy + y]);
  }
  return pts;
}

// One square tile, seamless: patches are placed on a torus (distances wrap
// around the edges) and drawn again shifted by ±size, so the tile repeats
// without visible seams.
export function saddlePatchTile(seed: number, size = 480, count = 7): Patch[] {
  const rand = seededRandom(seed);
  const placed: { x: number; y: number; r: number }[] = [];
  const wrapDist = (a: number, b: number) => {
    const d = Math.abs(a - b) % size;
    return Math.min(d, size - d);
  };

  for (let tries = 0; placed.length < count && tries < 500; tries++) {
    const r = 34 + rand() * 46; // 34–80 units across the long radius
    const x = rand() * size;
    const y = rand() * size;
    const clear = placed.every((p) => Math.hypot(wrapDist(p.x, x), wrapDist(p.y, y)) > p.r + r + 28);
    if (clear) placed.push({ x, y, r });
  }

  const patches: Patch[] = [];
  for (const p of placed) {
    const tone = rand() < 0.7 ? 'fog' : 'paper';
    const shapeSeed = Math.floor(rand() * 2 ** 32);
    for (const dx of [-size, 0, size]) {
      for (const dy of [-size, 0, size]) {
        // Same shape in every copy: reseed per copy.
        const pts = patchPoints(p.x + dx, p.y + dy, p.r, seededRandom(shapeSeed));
        if (pts.some(([x, y]) => x > -1 && x < size + 1 && y > -1 && y < size + 1)) {
          patches.push({ d: smoothClosedPath(pts), tone });
        }
      }
    }
  }
  return patches;
}
