// Field Guide schema check. Runs at build time (see vite.config.ts) and in
// unit tests, so an invalid entry or a duplicate slug fails the build.
//
// Users' records refer to a design only by its slug, so a slug must never be
// renamed, reused, or removed after launch. Plate numbers are permanent too
// (design/components/SpecimenPlate): new designs get new numbers, and
// existing ones are never renumbered. Every other field can be added or
// edited at any time.

// Abundance levels, 1 = abundant … 6 = unobtanium.
export const ABUNDANCE = ['Abundant', 'Common', 'Uncommon', 'Scarce', 'Rare', 'Unobtanium'] as const;
export type Abundance = 1 | 2 | 3 | 4 | 5 | 6;
export type Generation = 1 | 2;

export interface Series {
  id: string;
  name: string;
  description?: string;
}

export interface GuideEntry {
  slug: string;
  plate: number;
  name: string;
  series?: string; // a Series id
  abundance?: Abundance; // 1 = abundant … 6 = unobtanium
  // First public release: "2024-04-27", or "2024-05" / "2026" when only the
  // month or year is known. Plates are numbered in this order.
  released?: string;
  retired?: number; // year
  agency?: string; // who issued it, e.g. "Sound Transit"; joint issues as "A & B"
  artist?: string;
  editionSize?: number; // cards printed
  distributed?: number; // cards handed out, when fewer than were printed
  // ORCA card generation: 1 up to the black standard card (Oct 2022), 2 from it on.
  generation?: Generation;
  // Still distributed: can you go and get one without trying too hard?
  // An agency occasionally finding a pile of old cards doesn't count.
  // Or a phrase for anything in between, e.g. "Occasionally available at
  // select ORCA events". Omit if unknown.
  available?: boolean | string;
  distribution?: string; // where or how you could get it, e.g. "In person at Metro's Pass Sales Office"
  description?: string;
  sourceUrl?: string;
  photo?: string; // path under public/, e.g. "/u-link.webp"; fronts only
  photoAlt?: string; // required with photo: describe it like a field mark
}

// The fare-card system the guide covers. `id` namespaces card URLs
// (/orca/<slug>); `region` is printed on the collected stamp.
export interface CardSystem {
  id: string;
  name: string;
  region: string;
}

export interface FieldGuide {
  system: CardSystem;
  series: Series[];
  designs: GuideEntry[];
}

// Lowercase letters, digits, and single hyphens between words.
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// The Lexicon allows 64; the guide keeps slugs short (PLAN.md slug rule).
export const SLUG_MAX_LENGTH = 24;
// Every design is an ORCA card, so these words add nothing to a slug.
const SLUG_BANNED_WORDS = ['orca', 'card'];

const FIRST_YEAR = 2009; // ORCA launched in 2009.

const DESIGN_KEYS = new Set([
  'slug',
  'plate',
  'name',
  'series',
  'abundance',
  'released',
  'retired',
  'agency',
  'artist',
  'editionSize',
  'distributed',
  'generation',
  'available',
  'distribution',
  'description',
  'sourceUrl',
  'photo',
  'photoAlt',
]);
const SERIES_KEYS = new Set(['id', 'name', 'description']);

// Safety rule 3: reduced-fare and personalized cards stay out of the guide,
// because listing one publicly could reveal income, age, or disability.
const RESTRICTED_NAME =
  /\b(lift|reduced[\s-]?fare|rrfp|senior|youth|disabilit\w*|personali[sz]ed|permit)\b/i;

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const nonEmptyString = (v: unknown): v is string =>
  typeof v === 'string' && v.trim().length > 0;

// A real calendar date at day, month or year precision.
const RELEASED_RE = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/;
function isReleased(v: unknown, maxYear: number): v is string {
  if (typeof v !== 'string') return false;
  const m = RELEASED_RE.exec(v);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), m[2] && Number(m[2]), m[3] && Number(m[3])];
  if (y < FIRST_YEAR || y > maxYear) return false;
  if (mo !== undefined && mo !== '' && (mo < 1 || mo > 12)) return false;
  if (d) {
    const date = new Date(Date.UTC(y, (mo as number) - 1, d));
    if (date.getUTCMonth() !== (mo as number) - 1) return false;
  }
  return true;
}

// Compares two release dates at the precision they share, so "2026" ties
// with "2026-05-28" and "2024-05" ties with "2024-05-10".
export function compareReleased(a: string, b: string): number {
  const n = Math.min(a.length, b.length);
  return a.slice(0, n).localeCompare(b.slice(0, n));
}

const isYear = (v: unknown, max: number) =>
  Number.isInteger(v) && (v as number) >= FIRST_YEAR && (v as number) <= max;

const PHOTO_PATTERN = /^\/[A-Za-z0-9_\-./]+\.(png|jpe?g|webp)$/;

export interface ValidateOptions {
  // Checks that a photo path exists under public/. Omitted in the browser.
  photoExists?: (path: string) => boolean;
}

export function validateFieldGuide(data: unknown, options: ValidateOptions = {}): string[] {
  const errors: string[] = [];
  if (!isObject(data)) return ['Field Guide must be an object with "system", "series" and "designs".'];
  for (const key of Object.keys(data)) {
    if (key !== 'system' && key !== 'series' && key !== 'designs') errors.push(`Unknown top-level field "${key}".`);
  }
  const { system } = data;
  if (
    !isObject(system) ||
    typeof system.id !== 'string' ||
    !SLUG_PATTERN.test(system.id) ||
    !nonEmptyString(system.name) ||
    !nonEmptyString(system.region) ||
    Object.keys(system).some((k) => !['id', 'name', 'region'].includes(k))
  ) {
    errors.push('"system" must be { id, name, region }, with a slug-style id such as "orca".');
  }
  const { series, designs } = data;
  if (!Array.isArray(series)) errors.push('"series" must be an array.');
  if (!Array.isArray(designs)) errors.push('"designs" must be an array.');
  if (errors.length) return errors;

  // Series
  const seriesIds = new Set<string>();
  (series as unknown[]).forEach((s, i) => {
    const at = (msg: string) => errors.push(`Series ${i}: ${msg}`);
    if (!isObject(s)) return at('must be an object.');
    for (const key of Object.keys(s)) if (!SERIES_KEYS.has(key)) at(`unknown field "${key}".`);
    if (typeof s.id !== 'string' || !SLUG_PATTERN.test(s.id)) {
      at('id must use lowercase letters, digits, and single hyphens.');
    } else if (seriesIds.has(s.id)) {
      at(`duplicate id "${s.id}".`);
    } else {
      seriesIds.add(s.id);
    }
    if (!nonEmptyString(s.name)) at('name is required.');
    if (s.description !== undefined && !nonEmptyString(s.description)) {
      at('description must be a non-empty string if present.');
    }
  });

  // Designs
  const maxYear = new Date().getFullYear() + 1;
  const seen = new Map<string, number>();
  const seenPlates = new Map<number, number>();

  (designs as unknown[]).forEach((entry, i) => {
    const at = (msg: string) => {
      const slug = isObject(entry) && typeof entry.slug === 'string' ? ` (${entry.slug})` : '';
      errors.push(`Entry ${i}${slug}: ${msg}`);
    };

    if (!isObject(entry)) return at('must be an object.');

    for (const key of Object.keys(entry)) {
      if (!DESIGN_KEYS.has(key)) at(`unknown field "${key}".`);
    }

    const e = entry;

    if (typeof e.slug !== 'string' || !SLUG_PATTERN.test(e.slug)) {
      at('slug must use lowercase letters, digits, and single hyphens.');
    } else if (e.slug.length > SLUG_MAX_LENGTH) {
      at(`slug must be at most ${SLUG_MAX_LENGTH} characters.`);
    } else if (e.slug.split('-').some((w) => SLUG_BANNED_WORDS.includes(w))) {
      at(`slug must not contain the words ${SLUG_BANNED_WORDS.map((w) => `"${w}"`).join(' or ')}.`);
    } else if (seen.has(e.slug)) {
      at(`duplicate slug, also used by entry ${seen.get(e.slug)}.`);
    } else {
      seen.set(e.slug, i);
    }

    if (!Number.isInteger(e.plate) || (e.plate as number) < 1 || (e.plate as number) > 9999) {
      at('plate must be a whole number from 1 to 9999.');
    } else if (seenPlates.has(e.plate as number)) {
      at(`duplicate plate number, also used by entry ${seenPlates.get(e.plate as number)}.`);
    } else {
      seenPlates.set(e.plate as number, i);
    }

    if (!nonEmptyString(e.name)) at('name is required.');
    else if (RESTRICTED_NAME.test(e.name)) {
      at('reduced-fare and personalized cards must not be listed (safety rule 3).');
    }

    if (e.series !== undefined && (typeof e.series !== 'string' || !seriesIds.has(e.series))) {
      at('series must be the id of an entry in "series".');
    }
    if (e.abundance !== undefined && ![1, 2, 3, 4, 5, 6].includes(e.abundance as number)) {
      at('abundance must be 1 (abundant) to 6 (unobtanium).');
    }
    if (e.released !== undefined && !isReleased(e.released, maxYear)) {
      at(`released must be a real date written YYYY-MM-DD, YYYY-MM or YYYY, from ${FIRST_YEAR} to ${maxYear}.`);
    }
    if (e.retired !== undefined) {
      if (!isYear(e.retired, maxYear)) {
        at(`retired must be a whole number from ${FIRST_YEAR} to ${maxYear}.`);
      } else if (isReleased(e.released, maxYear) && (e.retired as number) < Number(e.released.slice(0, 4))) {
        at('retired must not be before the release year.');
      }
    }
    for (const key of ['agency', 'artist', 'distribution', 'description'] as const) {
      if (e[key] !== undefined && !nonEmptyString(e[key])) {
        at(`${key} must be a non-empty string if present.`);
      }
    }
    if (e.editionSize !== undefined && (!Number.isInteger(e.editionSize) || (e.editionSize as number) < 1)) {
      at('editionSize must be a positive whole number.');
    }
    if (e.distributed !== undefined) {
      if (!Number.isInteger(e.distributed) || (e.distributed as number) < 1) {
        at('distributed must be a positive whole number.');
      } else if (Number.isInteger(e.editionSize) && (e.distributed as number) > (e.editionSize as number)) {
        at('distributed must not be more than editionSize.');
      }
    }
    if (e.generation !== undefined && e.generation !== 1 && e.generation !== 2) {
      at('generation must be 1 or 2.');
    }
    if (e.available !== undefined && typeof e.available !== 'boolean' && !nonEmptyString(e.available)) {
      at('available must be true, false or a non-empty phrase if present.');
    }
    if (e.photo !== undefined) {
      if (typeof e.photo !== 'string' || !PHOTO_PATTERN.test(e.photo) || e.photo.includes('..')) {
        at('photo must be a path under public/ ending in .png, .jpg, or .webp, e.g. "/card.png".');
      } else if (options.photoExists && !options.photoExists(e.photo)) {
        at(`photo "${e.photo}" was not found in public/.`);
      }
      if (!nonEmptyString(e.photoAlt)) at('photoAlt is required when photo is set.');
    } else if (e.photoAlt !== undefined) {
      at('photoAlt is set but photo is not.');
    }
    if (e.sourceUrl !== undefined) {
      if (typeof e.sourceUrl !== 'string') at('sourceUrl must be a string if present.');
      else {
        try {
          if (new URL(e.sourceUrl).protocol !== 'https:') at('sourceUrl must use https.');
        } catch {
          at('sourceUrl must be a valid URL.');
        }
      }
    }
  });

  // Plates are numbered by release date: each dated card's release must not
  // be before the one on the plate below it, and undated cards come last.
  if (errors.length === 0) {
    const byPlate = (designs as GuideEntry[]).toSorted((a, b) => a.plate - b.plate);
    let prev: GuideEntry | undefined;
    let undated: GuideEntry | undefined;
    for (const e of byPlate) {
      if (e.released === undefined) {
        undated ??= e;
        continue;
      }
      if (undated) {
        errors.push(`${e.slug} (plate ${e.plate}) has a release date but comes after undated ${undated.slug} (plate ${undated.plate}); undated cards go last.`);
      } else if (prev?.released && compareReleased(e.released, prev.released) < 0) {
        errors.push(`${e.slug} (plate ${e.plate}, released ${e.released}) is numbered after ${prev.slug} (plate ${prev.plate}, released ${prev.released}); plates follow release dates.`);
      }
      prev = e;
    }
  }
  return errors;
}
