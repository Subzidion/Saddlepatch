import { describe, expect, it } from 'vitest';
import { Client } from '@atproto/lex';
import { addOwned, addWanted, ChangedElsewhereError, gotIt, NoteError, removeOwned, saveOwned } from './writes';

// A tiny in-memory PDS: enough of createRecord, putRecord, deleteRecord,
// getRecord and applyWrites to run the real Client against.
const DID = 'did:plc:ewvi7nxzyoun6zhxrhs64oiz';
const CID = 'bafyreie5737gdxlw5i64vzichcalba3z2v5n6icifvx5xytvske7mr3hpm';
const commit = { cid: CID, rev: '3lbcd2pq7ms2c' };

function fakePds() {
  const repo = new Map<string, Record<string, unknown>>();
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const uri = (c: string, k: string) => `at://${DID}/${c}/${k}`;
  const client = new Client({
    did: DID,
    fetchHandler: async (path: string, init: RequestInit) => {
      const url = new URL(path, 'https://pds.test');
      const method = url.pathname.split('.').pop();
      const body = init.body ? JSON.parse(String(init.body)) : undefined;
      if (body) expect(JSON.stringify(body)).not.toContain('undefined');
      switch (method) {
        case 'createRecord':
        case 'putRecord':
          if (method === 'createRecord' && repo.has(uri(body.collection, body.rkey))) {
            return json({ error: 'InvalidRequest', message: 'exists' }, 400);
          }
          repo.set(uri(body.collection, body.rkey), body.record);
          return json({ uri: uri(body.collection, body.rkey), cid: CID, commit });
        case 'deleteRecord':
          repo.delete(uri(body.collection, body.rkey));
          return json({ commit });
        case 'getRecord': {
          const u = uri(url.searchParams.get('collection')!, url.searchParams.get('rkey')!);
          const value = repo.get(u);
          return value ? json({ uri: u, cid: CID, value }) : json({ error: 'RecordNotFound', message: 'no' }, 400);
        }
        case 'applyWrites':
          for (const w of body.writes) {
            const u = uri(w.collection, w.rkey);
            if (w.$type.endsWith('#delete')) repo.delete(u);
            else repo.set(u, w.value);
          }
          return json({ commit, results: [] });
      }
      return json({ error: 'MethodNotImplemented' }, 501);
    },
  } as never);
  const get = (c: 'inventoryItem' | 'wishlistItem', k: string) => repo.get(uri(`app.saddlepatch.${c}`, `orca:${k}`));
  // Plants a record as another app might have written it.
  const plant = (c: 'inventoryItem' | 'wishlistItem', k: string, value: Record<string, unknown>) =>
    repo.set(uri(`app.saddlepatch.${c}`, `orca:${k}`), { $type: `app.saddlepatch.${c}`, ...value });
  return { client, get, plant };
}

describe('writes', () => {
  it('adds a card with no note, without an undefined note key', async () => {
    const pds = fakePds();
    await addOwned(pds.client, 'u-link');
    expect(pds.get('inventoryItem', 'u-link')).toMatchObject({ system: 'orca', design: 'u-link', quantity: 1 });
    expect(pds.get('inventoryItem', 'u-link')).not.toHaveProperty('note');
  });

  it('saves a quantity and note, then removes', async () => {
    const pds = fakePds();
    await addOwned(pds.client, 'u-link');
    const prev = { slug: 'u-link', quantity: 1, createdAt: '2026-12-19T00:00:00.000Z', cid: CID };
    await saveOwned(pds.client, prev, 10, '  Spares to trade ');
    expect(pds.get('inventoryItem', 'u-link')).toMatchObject({ quantity: 10, note: 'Spares to trade' });
    await removeOwned(pds.client, 'u-link');
    expect(pds.get('inventoryItem', 'u-link')).toBeUndefined();
  });

  it('rejects a note that looks like a card number before sending', async () => {
    const pds = fakePds();
    await expect(addWanted(pds.client, 'storm', 'mine: 1234 5678 9012')).rejects.toBeInstanceOf(NoteError);
    expect(pds.get('wishlistItem', 'storm')).toBeUndefined();
  });

  it('"Got it" creates the inventory record when the card is not owned', async () => {
    const pds = fakePds();
    await addWanted(pds.client, 'storm');
    expect(await gotIt(pds.client, 'storm', 1)).toBe(1);
    expect(pds.get('wishlistItem', 'storm')).toBeUndefined();
    expect(pds.get('inventoryItem', 'storm')).toMatchObject({ design: 'storm', quantity: 1 });
    expect(pds.get('inventoryItem', 'storm')).not.toHaveProperty('note');
  });

  it('"Got it" adds to the owned copies, keeping the note and createdAt', async () => {
    const pds = fakePds();
    await addOwned(pds.client, 'storm', 2, 'First two from Westlake');
    const createdAt = pds.get('inventoryItem', 'storm')!.createdAt;
    await addWanted(pds.client, 'storm');
    expect(await gotIt(pds.client, 'storm', 1, 'ignored')).toBe(3);
    expect(pds.get('wishlistItem', 'storm')).toBeUndefined();
    expect(pds.get('inventoryItem', 'storm')).toMatchObject({ quantity: 3, note: 'First two from Westlake', createdAt });
  });

  describe('records another app wrote badly', () => {
    const createdAt = '2026-12-01T00:00:00.000Z';
    const bad = {
      'a string quantity': { system: 'orca', design: 'u-link', quantity: '5', createdAt },
      'no createdAt': { system: 'orca', design: 'u-link', quantity: 5 },
      'the wrong design for its key': { system: 'orca', design: 'storm', quantity: 5, createdAt },
    };
    for (const [what, value] of Object.entries(bad)) {
      it(`"I have this" replaces one with ${what}`, async () => {
        const pds = fakePds();
        pds.plant('inventoryItem', 'u-link', value);
        await addOwned(pds.client, 'u-link', 2);
        expect(pds.get('inventoryItem', 'u-link')).toMatchObject({ system: 'orca', design: 'u-link', quantity: 2 });
      });

      it(`"Got it" replaces one with ${what}, counting only the new copies`, async () => {
        const pds = fakePds();
        pds.plant('inventoryItem', 'u-link', value);
        await addWanted(pds.client, 'u-link');
        expect(await gotIt(pds.client, 'u-link', 1)).toBe(1);
        expect(pds.get('wishlistItem', 'u-link')).toBeUndefined();
        expect(pds.get('inventoryItem', 'u-link')).toMatchObject({ system: 'orca', design: 'u-link', quantity: 1 });
      });
    }

    it('"I want this" replaces an unreadable wishlist record', async () => {
      const pds = fakePds();
      pds.plant('wishlistItem', 'u-link', { system: 'orca', design: 'u-link' });
      await addWanted(pds.client, 'u-link', 'For the set');
      expect(pds.get('wishlistItem', 'u-link')).toMatchObject({ design: 'u-link', note: 'For the set' });
    });

    it('a readable record the page did not know about is left alone', async () => {
      const pds = fakePds();
      pds.plant('inventoryItem', 'u-link', { system: 'orca', design: 'u-link', quantity: 7, createdAt });
      await expect(addOwned(pds.client, 'u-link', 1)).rejects.toBeInstanceOf(ChangedElsewhereError);
      expect(pds.get('inventoryItem', 'u-link')).toMatchObject({ quantity: 7 });
    });
  });
});
