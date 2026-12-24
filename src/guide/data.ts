import raw from '../data/orca.json';
import { ABUNDANCE, type FieldGuide, type GuideEntry, type Series } from './validate';

// The JSON is validated at build time by the plugin in vite.config.ts.
const data = raw as FieldGuide;

export const guide: GuideEntry[] = [...data.designs].sort((a, b) => a.plate - b.plate);
export const seriesList: Series[] = data.series;
export const system = data.system;

// A card's page: /orca/<slug>. Namespaced by system in case the guide ever
// covers other fare cards.
export const cardPath = (slug: string) => `/${system.id}/${slug}`;

const bySlug = new Map(guide.map((e) => [e.slug, e]));
const seriesById = new Map(seriesList.map((s) => [s.id, s]));

export const findEntry = (slug: string) => bySlug.get(slug);
export const findSeries = (id: string | undefined) => (id ? seriesById.get(id) : undefined);

export interface Family {
  id: string;
  name: string;
  description?: string;
  plates: GuideEntry[];
}

// One way to arrange the index into sections. To add another (by artist, say),
// add an entry to `arrangements`; the index page picks it up.
export interface Arrangement {
  id: string;
  label: string;
  families: () => Family[];
}

// Families for the index, in plate order: each family's plates ascend, and
// families are ordered by their lowest plate. Designs with no series yet are
// grouped last.
export function families(): Family[] {
  const groups = new Map<string, Family>();
  const unclassified: Family = {
    id: 'unclassified',
    name: 'Not yet classified',
    description: 'Cards awaiting a series.',
    plates: [],
  };
  for (const e of guide) {
    const s = findSeries(e.series);
    if (!s) {
      unclassified.plates.push(e);
      continue;
    }
    if (!groups.has(s.id)) groups.set(s.id, { ...s, plates: [] });
    groups.get(s.id)!.plates.push(e);
  }
  const ordered = [...groups.values()].sort((a, b) => a.plates[0].plate - b.plates[0].plate);
  return unclassified.plates.length ? [...ordered, unclassified] : ordered;
}

// One section per release year, oldest first. Plates follow release dates,
// so plate order is date order within each year. Undated cards go last.
export function years(): Family[] {
  const groups = new Map<number, Family>();
  const undated: Family = {
    id: 'undated',
    name: 'Release date not yet known',
    plates: [],
  };
  for (const e of guide) {
    const year = releasedYear(e);
    if (year === undefined) {
      undated.plates.push(e);
      continue;
    }
    if (!groups.has(year)) groups.set(year, { id: `year-${year}`, name: String(year), plates: [] });
    groups.get(year)!.plates.push(e);
  }
  const ordered = [...groups.entries()].sort(([a], [b]) => a - b).map(([, f]) => f);
  return undated.plates.length ? [...ordered, undated] : ordered;
}

// One section per abundance level, rarest first. Unrated cards go last.
export function rarities(): Family[] {
  const levels = ABUNDANCE.map((name, i) => ({ level: i + 1, id: `abundance-${i + 1}`, name }));
  const sections: Family[] = levels.toReversed().map(({ level, id, name }) => ({
    id,
    name,
    plates: guide.filter((e) => e.abundance === level),
  }));
  const unrated: Family = {
    id: 'unrated',
    name: 'Abundance not yet rated',
    plates: guide.filter((e) => !e.abundance),
  };
  return [...sections, unrated].filter((f) => f.plates.length);
}

// Still distributed first, then cards handed out now and then (their
// availability is a phrase), then retired ones. Unknown cards go last.
export function availabilities(): Family[] {
  const sections: Family[] = [
    { id: 'available', name: 'Still distributed', plates: guide.filter((e) => e.available === true) },
    {
      id: 'sometimes',
      name: 'Sometimes available',
      description: 'Handed out now and then; see each card for where.',
      plates: guide.filter((e) => typeof e.available === 'string'),
    },
    { id: 'unavailable', name: 'No longer distributed', plates: guide.filter((e) => e.available === false) },
    { id: 'availability-unknown', name: 'Availability not yet known', plates: guide.filter((e) => e.available === undefined) },
  ];
  return sections.filter((f) => f.plates.length);
}

// The first is the default.
export const arrangements: Arrangement[] = [
  { id: 'series', label: 'Series', families },
  { id: 'date', label: 'Date', families: years },
  { id: 'rarity', label: 'Rarity', families: rarities },
  { id: 'availability', label: 'Availability', families: availabilities },
];

export const findArrangement = (id: string | null) => arrangements.find((a) => a.id === id) ?? arrangements[0];

function releasedYear(e: GuideEntry): number | undefined {
  return e.released ? Number(e.released.slice(0, 4)) : undefined;
}

// "2009–2022" once retired, otherwise the release year ("2016"), or
// undefined if unknown.
export function yearsInCirculation(e: GuideEntry): string | undefined {
  const year = releasedYear(e);
  if (year && e.retired) return year === e.retired ? String(year) : `${year}–${e.retired}`;
  if (year) return String(year);
  if (e.retired) return `–${e.retired}`;
  return undefined;
}

// "Apr 27, 2024", "May 2024" or "2026", from the released field's precision.
export function formatReleased(released: string): string {
  const [y, m, d] = released.split('-').map(Number);
  const date = new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1));
  const opts: Intl.DateTimeFormatOptions = d
    ? { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }
    : m
      ? { month: 'short', year: 'numeric', timeZone: 'UTC' }
      : { year: 'numeric', timeZone: 'UTC' };
  return date.toLocaleDateString('en-US', opts);
}
