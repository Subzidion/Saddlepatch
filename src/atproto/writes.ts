import { Client, l, XrpcResponseError } from '@atproto/lex';
import * as inventoryItem from '../lexicons/app/saddlepatch/inventoryItem';
import * as wishlistItem from '../lexicons/app/saddlepatch/wishlistItem';
import { noteProblem } from './notes';
import { recordKey, type Owned, type Wanted } from './records';
import { system } from '../guide/data';

// Writes to the signed-in account's repo. Each record's key is the card's
// slug, so there's one inventory record per design (quantity counts copies)
// and one wishlist record per design.

export class NoteError extends Error {}

// The note as a record field: `{ note }`, or `{}` when empty. AT Proto data
// can't hold `undefined`, so an empty note must leave the key out entirely.
function noteField(note: string | undefined): { note?: string } {
  const trimmed = note?.trim();
  if (!trimmed) return {};
  const problem = noteProblem(trimmed);
  if (problem) throw new NoteError(problem);
  return { note: trimmed };
}

const now = () => l.currentDatetimeString();

export async function addOwned(client: Client, slug: string, quantity = 1, note?: string) {
  await client.create(
    inventoryItem,
    { system: system.id, design: slug, quantity, ...noteField(note), createdAt: now() },
    { rkey: recordKey(slug), validateRequest: true },
  );
}

export async function saveOwned(client: Client, prev: Owned, quantity: number, note: string) {
  await client.put(
    inventoryItem,
    { system: system.id, design: prev.slug, quantity, ...noteField(note), createdAt: prev.createdAt as l.DatetimeString },
    { rkey: recordKey(prev.slug), swapRecord: prev.cid, validateRequest: true },
  );
}

export async function removeOwned(client: Client, slug: string) {
  await client.delete(inventoryItem, { rkey: recordKey(slug) });
}

export async function addWanted(client: Client, slug: string, note?: string) {
  await client.create(
    wishlistItem,
    { system: system.id, design: slug, ...noteField(note), createdAt: now() },
    { rkey: recordKey(slug), validateRequest: true },
  );
}

export async function saveWanted(client: Client, prev: Wanted, note: string) {
  await client.put(
    wishlistItem,
    { system: system.id, design: prev.slug, ...noteField(note), createdAt: prev.createdAt as l.DatetimeString },
    { rkey: recordKey(prev.slug), swapRecord: prev.cid, validateRequest: true },
  );
}

export async function removeWanted(client: Client, slug: string) {
  await client.delete(wishlistItem, { rkey: recordKey(slug) });
}

// "Got it": remove the wishlist record and add `gained` copies to the
// inventory, in one atomic applyWrites call. The inventory record is read
// fresh so the total is right even if the page is out of date. An existing
// inventory record keeps its note and createdAt; `note` is used only when the
// card wasn't owned yet. Returns the new number of copies.
export async function gotIt(client: Client, slug: string, gained: number, note = ''): Promise<number> {
  const current = await getOwned(client, slug);
  const quantity = Math.min((current?.quantity ?? 0) + gained, 999);
  await client.applyWrites((op) => [
    op.delete(wishlistItem, { rkey: recordKey(slug) }),
    current
      ? op.update(inventoryItem, { ...current, quantity }, { rkey: recordKey(slug) })
      : op.create(inventoryItem, { system: system.id, design: slug, quantity, ...noteField(note), createdAt: now() }, { rkey: recordKey(slug) }),
  ]);
  return quantity;
}

async function getOwned(client: Client, slug: string) {
  try {
    const { value } = await client.get(inventoryItem, { rkey: recordKey(slug) });
    const { $type: _, ...rest } = value;
    return rest;
  } catch (e) {
    if (e instanceof XrpcResponseError && e.error === 'RecordNotFound') return undefined;
    throw e;
  }
}
