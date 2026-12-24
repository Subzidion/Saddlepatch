import type { Collection } from '../atproto/records';

// Each tab's filters, from the address: /u/x?show=extras&show=wanted, or
// /u/x?tab=wishlist&show=spare. Each one narrows the list, so together they
// keep, say, the spares the viewer wants.
export type Filter = 'extras' | 'wanted' | 'owned' | 'spare';
export type Tab = 'inventory' | 'wishlist';

export const tabFilters: Record<Tab, Filter[]> = {
  inventory: ['extras', 'wanted'],
  wishlist: ['owned', 'spare'],
};

export const filterLabel: Record<Filter, string> = {
  extras: 'Extras',
  wanted: 'On my wishlist',
  owned: 'In my inventory',
  spare: 'My extras',
};

// The filters this tab offers: all but "extras" compare against the viewer's
// own lists, so they need them. "spare" keeps the wanted cards the viewer
// holds more than one of, ready to trade.
export function offeredFilters(tab: Tab, mine?: Collection): Filter[] {
  return tabFilters[tab].filter((f) => f === 'extras' || !!mine);
}

export function readFilters(values: string[], offered: Filter[]): Set<Filter> {
  return new Set(offered.filter((f) => values.includes(f)));
}

export function applyFilters<T extends { slug: string; quantity?: number }>(
  entries: T[],
  on: Set<Filter>,
  mine?: Collection,
): T[] {
  return entries.filter(
    (e) =>
      (!on.has('extras') || (e.quantity ?? 0) > 1) &&
      (!on.has('wanted') || !!mine?.wishlist.has(e.slug)) &&
      (!on.has('owned') || !!mine?.inventory.has(e.slug)) &&
      (!on.has('spare') || (mine?.inventory.get(e.slug)?.quantity ?? 0) > 1),
  );
}
