import raw from '../data/orca.json';
import type { FieldGuide, GuideEntry, Series } from './validate';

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

const releasedYear = (e: GuideEntry) => (e.released ? Number(e.released.slice(0, 4)) : undefined);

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
