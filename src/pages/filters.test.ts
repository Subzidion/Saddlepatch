import { describe, expect, it } from 'vitest';
import type { Collection, Owned, Wanted } from '../atproto/records';
import { applyFilters, offeredFilters, readFilters } from './filters';

const own = (slug: string, quantity: number) => ({ slug, quantity }) as Owned;
const want = (slug: string) => ({ slug }) as Wanted;
const owned = [own('u-link', 3), own('storm', 1), own('water-taxi', 2), own('mariners', 1)];
const wanted = [want('u-link'), want('storm'), want('lynnwood')];
const mine = {
  inventory: new Map([['storm', own('storm', 1)], ['lynnwood', own('lynnwood', 2)]]),
  wishlist: new Map([['storm', want('storm')], ['water-taxi', want('water-taxi')]]),
} as Collection;
const slugs = (list: { slug: string }[]) => list.map((e) => e.slug);
const on = (...values: string[]) => readFilters(values, ['extras', 'wanted', 'owned', 'spare']);

describe('collector filters', () => {
  it('offers only Extras without the viewer’s own lists', () => {
    expect(offeredFilters('inventory')).toEqual(['extras']);
    expect(offeredFilters('wishlist')).toEqual([]);
    expect(offeredFilters('inventory', mine)).toEqual(['extras', 'wanted']);
    expect(offeredFilters('wishlist', mine)).toEqual(['owned', 'spare']);
  });

  it('reads only offered filters from the address', () => {
    expect([...readFilters(['wanted', 'nope', 'extras', 'owned'], ['extras', 'wanted'])]).toEqual(['extras', 'wanted']);
    expect([...readFilters(['wanted'], ['extras'])]).toEqual([]);
  });

  it('keeps everything with no filter on', () => {
    expect(slugs(applyFilters(owned, on(), mine))).toEqual(slugs(owned));
  });

  it('extras keeps cards held more than once', () => {
    expect(slugs(applyFilters(owned, on('extras'), mine))).toEqual(['u-link', 'water-taxi']);
  });

  it("wanted keeps cards on the viewer's wishlist", () => {
    expect(slugs(applyFilters(owned, on('wanted'), mine))).toEqual(['storm', 'water-taxi']);
  });

  it('extras and wanted together keep the spares the viewer wants', () => {
    expect(slugs(applyFilters(owned, on('extras', 'wanted'), mine))).toEqual(['water-taxi']);
  });

  it("owned keeps wanted cards in the viewer's inventory", () => {
    expect(slugs(applyFilters(wanted, on('owned'), mine))).toEqual(['storm', 'lynnwood']);
  });

  it("spare keeps wanted cards the viewer holds more than once", () => {
    expect(slugs(applyFilters(wanted, on('spare'), mine))).toEqual(['lynnwood']);
    expect(slugs(applyFilters(wanted, on('owned', 'spare'), mine))).toEqual(['lynnwood']);
  });

  it('a filter on the viewer’s lists keeps nothing when they are unknown', () => {
    expect(applyFilters(owned, on('wanted'))).toEqual([]);
    expect(applyFilters(wanted, on('owned'))).toEqual([]);
    expect(applyFilters(wanted, on('spare'))).toEqual([]);
  });
});
