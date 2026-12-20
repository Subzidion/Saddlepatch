import { useCallback, useState } from 'react';
import { XrpcResponseError } from '@atproto/lex';
import type { Status } from '../components/fg/Stamp';
import { findEntry } from '../guide/data';
import type { Collection } from './records';
import { SessionEndedError } from './session';
import { ChangedElsewhereError, NoteError } from './writes';

// A readable message for a failed save.
export function saveErrorMessage(e: unknown): string {
  console.error('Save failed:', e);
  if (e instanceof NoteError || e instanceof SessionEndedError || e instanceof ChangedElsewhereError) return e.message;
  if (e instanceof XrpcResponseError) {
    if (e.error === 'InvalidSwap') return 'This entry was changed somewhere else. Reload the page and try again.';
    return `The save was refused (${e.error}). Try again.`;
  }
  return 'The save didn’t go through. Check your connection and try again.';
}

// One stamp per record: sighted if owned, wanted if on the wishlist, both
// if both.
export function statusesFor(slug: string, collection: Collection | undefined): Status[] {
  const statuses: Status[] = [];
  const entry = findEntry(slug);
  if (!entry || !collection) return statuses;
  const owned = collection.inventory.get(slug);
  if (owned) statuses.push({ kind: 'sighted', plate: entry.plate, count: owned.quantity });
  if (collection.wishlist.has(slug)) statuses.push({ kind: 'wanted', plate: entry.plate });
  return statuses;
}

// Unsaved input survives a reload or a trip through the sign-in page
// (PLAN.md: "without losing what they typed"). Cleared once saved.
export function useDraft(key: string, initial: string): [string, (v: string) => void, () => void] {
  const storageKey = `saddlepatch:draft:${key}`;
  const [value, setValue] = useState(() => sessionStorage.getItem(storageKey) ?? initial);
  const set = useCallback(
    (v: string) => {
      setValue(v);
      sessionStorage.setItem(storageKey, v);
    },
    [storageKey],
  );
  const clear = useCallback(() => sessionStorage.removeItem(storageKey), [storageKey]);
  return [value, set, clear];
}
