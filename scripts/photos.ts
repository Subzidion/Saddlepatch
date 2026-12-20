// Converts card scans to the WebP files the site serves.
//
//   npm run photos             converts every scan in photos/
//   npm run photos -- u-link   converts only the named slugs
//
// Put the originals (PNG, JPEG or TIFF, named by slug, e.g. photos/u-link.png)
// in photos/, which isn't committed. Each becomes public/<slug>.webp, 1100px
// wide: sharp at 2x on a card page, where the photo shows about 520px wide.
// Needs cwebp (brew install webp).

import { execFileSync } from 'node:child_process';
import { existsSync, openSync, readdirSync, readSync, closeSync, statSync } from 'node:fs';
import { basename, extname, join } from 'node:path';

const SOURCE = 'photos';
const TARGET = 'public';
const WIDTH = 1100;
const QUALITY = '82';
const INPUTS = new Set(['.png', '.jpg', '.jpeg', '.tif', '.tiff']);

type Design = { slug: string; photo?: string; photoAlt?: string };
const { designs } = (await import('../src/data/orca.json', { with: { type: 'json' } })).default as {
  designs: Design[];
};
const bySlug = new Map(designs.map((d) => [d.slug, d]));

// Pixel width from a PNG or JPEG header; undefined for other formats.
function widthOf(path: string): number | undefined {
  const fd = openSync(path, 'r');
  try {
    const head = Buffer.alloc(Math.min(statSync(path).size, 256 * 1024));
    readSync(fd, head, 0, head.length, 0);
    if (head.readUInt32BE(0) === 0x89504e47) return head.readUInt32BE(16);
    if (head[0] === 0xff && head[1] === 0xd8) {
      for (let i = 2; i + 9 < head.length; ) {
        if (head[i] !== 0xff) return undefined;
        const marker = head[i + 1];
        const length = head.readUInt16BE(i + 2);
        // Start-of-frame markers carry the image size.
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return head.readUInt16BE(i + 7);
        i += 2 + length;
      }
    }
    return undefined;
  } finally {
    closeSync(fd);
  }
}

try {
  execFileSync('cwebp', ['-version'], { stdio: 'ignore' });
} catch {
  console.error('cwebp is not installed. Install it with: brew install webp');
  process.exit(1);
}
if (!existsSync(SOURCE)) {
  console.error(`Put the scans in ${SOURCE}/ (named by slug, e.g. ${SOURCE}/u-link.png) and run again.`);
  process.exit(1);
}

const only = new Set(process.argv.slice(2));
const files = readdirSync(SOURCE)
  .filter((f) => INPUTS.has(extname(f).toLowerCase()))
  .filter((f) => only.size === 0 || only.has(basename(f, extname(f))));
if (files.length === 0) {
  console.error(`No scans to convert in ${SOURCE}/.`);
  process.exit(1);
}

let failed = false;
const needsData: string[] = [];
for (const file of files.sort()) {
  const slug = basename(file, extname(file));
  const design = bySlug.get(slug);
  if (!design) {
    console.error(`✗ ${file}: no card has the slug "${slug}". Rename the file to a card's slug.`);
    failed = true;
    continue;
  }
  const input = join(SOURCE, file);
  const output = join(TARGET, `${slug}.webp`);
  const width = widthOf(input);
  // Never enlarge: a small scan stays at its own size.
  const resize = width !== undefined && width < WIDTH ? [] : ['-resize', String(WIDTH), '0'];
  execFileSync('cwebp', ['-quiet', '-q', QUALITY, '-metadata', 'none', ...resize, input, '-o', output]);
  const kb = Math.round(statSync(output).size / 1024);
  const note = width !== undefined && width < WIDTH ? ` (only ${width}px wide; ask for a larger scan)` : '';
  console.log(`✓ ${output}  ${kb}KB${note}`);
  if (design.photo !== `/${slug}.webp` || !design.photoAlt) needsData.push(slug);
}

if (needsData.length > 0) {
  console.log(`\nIn src/data/orca.json, set "photo": "/<slug>.webp" and a "photoAlt" description for:`);
  for (const slug of needsData) console.log(`  ${slug}`);
}
process.exit(failed ? 1 : 0);
