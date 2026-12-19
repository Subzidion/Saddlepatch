import raw from '../data/field-guide.json';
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

// "2009–2022", "2022–" (still issued), or undefined if unknown.
export function yearsInCirculation(e: GuideEntry): string | undefined {
  if (e.year && e.retired) return e.year === e.retired ? String(e.year) : `${e.year}–${e.retired}`;
  if (e.year) return `${e.year}–`;
  if (e.retired) return `–${e.retired}`;
  return undefined;
}
