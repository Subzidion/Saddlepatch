import { Client, l, XrpcResponseError } from '@atproto/lex';
import * as inventoryItem from '../lexicons/app/saddlepatch/inventoryItem';
import * as wishlistItem from '../lexicons/app/saddlepatch/wishlistItem';
import { noteProblem } from './notes';
import { recordKey, toOwned, toWanted, type Owned, type Wanted } from './records';
import { system } from '../guide/data';

// Writes to the signed-in account's repo. Each record's key is the card's
// slug, so there's one inventory record per design (quantity counts copies)
// and one wishlist record per design.

export class NoteError extends Error {}

// The card is already in that list, but the page didn't know (e.g. it was
// added in another tab). Nothing was written.
export class ChangedElsewhereError extends Error {
  constructor() {
    super('This entry was changed somewhere else. Reload the page and try again.');
  }
}

// What's stored at a card's key, read without schema validation. `entry` is
// set only if the record passes the same checks as the page (records.ts), so
// a record another app wrote badly counts as absent and gets replaced,
// rather than blocking the card for good.
type Stored<T> = { cid: string; entry?: T } | undefined;

async function stored<T>(
  client: Client,
  schema: typeof inventoryItem | typeof wishlistItem,
  slug: string,
  read: (item: never) => T | undefined,
): Promise<Stored<T>> {
  try {
    const { body } = await client.getRecord(schema.$nsid, recordKey(slug));
    if (!body.cid) return undefined;
    const result = schema.$safeValidate(body.value);
    const item = result.success
      ? { uri: body.uri, cid: body.cid, valid: true, value: result.value }
      : { uri: body.uri, cid: body.cid, valid: false, value: body.value };
    return { cid: body.cid, entry: read(item as never) };
  } catch (e) {
    if (e instanceof XrpcResponseError && e.error === 'RecordNotFound') return undefined;
    throw e;
  }
}

const storedOwned = (client: Client, slug: string) => stored<Owned>(client, inventoryItem, slug, toOwned);
const storedWanted = (client: Client, slug: string) => stored<Wanted>(client, wishlistItem, slug, toWanted);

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
  const record = { system: system.id, design: slug, quantity, ...noteField(note), createdAt: now() };
  const at = await storedOwned(client, slug);
  if (at?.entry) throw new ChangedElsewhereError();
  if (at) {
    // Replace an unreadable record, but only the one just read.
    await client.put(inventoryItem, record, { rkey: recordKey(slug), swapRecord: at.cid, validateRequest: true });
  } else {
    await client.create(inventoryItem, record, { rkey: recordKey(slug), validateRequest: true });
  }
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
  const record = { system: system.id, design: slug, ...noteField(note), createdAt: now() };
  const at = await storedWanted(client, slug);
  if (at?.entry) throw new ChangedElsewhereError();
  if (at) {
    await client.put(wishlistItem, record, { rkey: recordKey(slug), swapRecord: at.cid, validateRequest: true });
  } else {
    await client.create(wishlistItem, record, { rkey: recordKey(slug), validateRequest: true });
  }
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
// fresh so the total is right even if the page is out of date. A readable
// inventory record keeps its note and createdAt; `note` is used only when the
// card wasn't owned yet. An unreadable one (see `stored`) is replaced.
// Returns the new number of copies.
export async function gotIt(client: Client, slug: string, gained: number, note = ''): Promise<number> {
  const at = await storedOwned(client, slug);
  const current = at?.entry;
  const quantity = Math.min((current?.quantity ?? 0) + gained, 999);
  const record = current
    ? {
        system: system.id,
        design: slug,
        quantity,
        ...(current.note ? { note: current.note } : {}),
        createdAt: current.createdAt as l.DatetimeString,
      }
    : { system: system.id, design: slug, quantity, ...noteField(note), createdAt: now() };
  await client.applyWrites((op) => [
    op.delete(wishlistItem, { rkey: recordKey(slug) }),
    at ? op.update(inventoryItem, record, { rkey: recordKey(slug) }) : op.create(inventoryItem, record, { rkey: recordKey(slug) }),
  ]);
  return quantity;
}
