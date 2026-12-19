import { describe, expect, it } from 'vitest';
import { identityFromDocument } from './identity';
import { toOwned, toWanted } from './records';

const did = 'did:plc:abc123';
const item = (rkey: string, value: Record<string, unknown>, valid = true) =>
  ({ uri: `at://${did}/app.saddlepatch.inventoryItem/${rkey}`, cid: 'bafycid', valid, value }) as never;

describe('reading records', () => {
  it('reads a valid inventory record', () => {
    expect(toOwned(item('u-link', { design: 'u-link', quantity: 10, createdAt: '2026-12-19T00:00:00Z' }))).toEqual({
      slug: 'u-link',
      quantity: 10,
      note: undefined,
      createdAt: '2026-12-19T00:00:00Z',
      cid: 'bafycid',
    });
  });

  it('skips records that failed the Lexicon schema', () => {
    expect(toOwned(item('u-link', { design: 'u-link', quantity: 0 }, false))).toBeUndefined();
  });

  it('skips records whose key is not their own slug', () => {
    expect(toWanted(item('3kabc', { design: 'u-link', createdAt: '2026-12-19T00:00:00Z' }))).toBeUndefined();
    expect(toWanted(item('U_Link', { design: 'U_Link', createdAt: '2026-12-19T00:00:00Z' }))).toBeUndefined();
  });

  it('hides a note that looks like a card number', () => {
    const w = toWanted(item('storm', { design: 'storm', note: 'mine is 1234 5678 9012', createdAt: '2026-12-19T00:00:00Z' }));
    expect(w?.note).toBeUndefined();
  });
});

describe('identityFromDocument', () => {
  it('finds the PDS and handle', () => {
    const doc = {
      id: did,
      alsoKnownAs: ['at://alice.example.com'],
      service: [{ id: '#atproto_pds', type: 'AtprotoPersonalDataServer', serviceEndpoint: 'https://pds.example.com' }],
    };
    expect(identityFromDocument(did, doc)).toEqual({ did, handle: 'alice.example.com', pds: 'https://pds.example.com' });
  });

  it('rejects a document for a different DID', () => {
    expect(() => identityFromDocument(did, { id: 'did:plc:other' })).toThrow();
  });
});
