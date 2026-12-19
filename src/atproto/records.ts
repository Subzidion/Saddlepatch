import { Client, type ListRecordItem } from '@atproto/lex';
import * as inventoryItem from '../lexicons/app/saddlepatch/inventoryItem';
import * as wishlistItem from '../lexicons/app/saddlepatch/wishlistItem';
import { system } from '../guide/data';
import { looksLikeCardNumber } from './notes';

// A collector's two lists, keyed by Field Guide slug.
export interface Owned {
  slug: string;
  quantity: number;
  note?: string;
  createdAt: string;
  cid: string;
}

export interface Wanted {
  slug: string;
  note?: string;
  createdAt: string;
  cid: string;
}

export interface Collection {
  inventory: Map<string, Owned>;
  wishlist: Map<string, Wanted>;
}

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// Records are keyed "<system>:<slug>", e.g. "orca:u-link", so designs from
// different fare-card systems can never collide.
export const recordKey = (slug: string) => `${system.id}:${slug}`;

const rkeyOf = (uri: string) => uri.slice(uri.lastIndexOf('/') + 1);

// Records that pass the Lexicon schema still have to be keyed by their own
// system and slug. Other apps can write to these collections, so anything
// else is skipped, as are records for systems this guide doesn't cover. A
// note that looks like a card number is hidden rather than shown.
function common(item: ListRecordItem<inventoryItem.Main> | ListRecordItem<wishlistItem.Main>) {
  if (!item.valid) return undefined;
  const { system: sys, design: slug } = item.value;
  if (sys !== system.id || !SLUG_RE.test(slug) || rkeyOf(item.uri) !== `${sys}:${slug}`) return undefined;
  const note = item.value.note && !looksLikeCardNumber(item.value.note) ? item.value.note : undefined;
  return { slug, note, createdAt: item.value.createdAt, cid: item.cid };
}

export function toOwned(item: ListRecordItem<inventoryItem.Main>): Owned | undefined {
  const c = common(item);
  return c && item.valid ? { ...c, quantity: item.value.quantity } : undefined;
}

export function toWanted(item: ListRecordItem<wishlistItem.Main>): Wanted | undefined {
  return common(item);
}

// Reads both lists from the account's PDS, following pagination. Works
// signed out: `client` can be a plain Client for the PDS URL.
export async function loadCollection(client: Client, did: string): Promise<Collection> {
  const inventory = new Map<string, Owned>();
  const wishlist = new Map<string, Wanted>();
  const repo = did as `did:${string}:${string}`;
  await Promise.all([
    (async () => {
      for await (const item of client.listAll(inventoryItem, { repo, limit: 100 })) {
        const e = toOwned(item);
        if (e) inventory.set(e.slug, e);
      }
    })(),
    (async () => {
      for await (const item of client.listAll(wishlistItem, { repo, limit: 100 })) {
        const e = toWanted(item);
        if (e) wishlist.set(e.slug, e);
      }
    })(),
  ]);
  return { inventory, wishlist };
}
