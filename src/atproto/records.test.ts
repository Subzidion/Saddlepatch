import { describe, expect, it } from 'vitest';
import { identityFromDocument } from './identity';
import { toOwned, toWanted } from './records';

const did = 'did:plc:abc123';
const item = (rkey: string, value: Record<string, unknown>, valid = true) =>
  ({ uri: `at://${did}/app.saddlepatch.inventoryItem/${rkey}`, cid: 'bafycid', valid, value: { system: 'orca', ...value } }) as never;

describe('reading records', () => {
  it('reads a valid inventory record', () => {
    expect(toOwned(item('orca:u-link', { design: 'u-link', quantity: 10, createdAt: '2026-12-19T00:00:00Z' }))).toEqual({
      slug: 'u-link',
      quantity: 10,
      note: undefined,
      createdAt: '2026-12-19T00:00:00Z',
      cid: 'bafycid',
    });
  });

  it('skips records that failed the Lexicon schema', () => {
    expect(toOwned(item('orca:u-link', { design: 'u-link', quantity: 0 }, false))).toBeUndefined();
  });

  it('skips records whose key is not their own system and slug', () => {
    const t = '2026-12-19T00:00:00Z';
    expect(toWanted(item('3kabc', { design: 'u-link', createdAt: t }))).toBeUndefined();
    expect(toWanted(item('u-link', { design: 'u-link', createdAt: t }))).toBeUndefined();
    expect(toWanted(item('orca:storm', { design: 'u-link', createdAt: t }))).toBeUndefined();
    expect(toWanted(item('orca:U_Link', { design: 'U_Link', createdAt: t }))).toBeUndefined();
  });

  it('skips records for other fare-card systems', () => {
    const t = '2026-12-19T00:00:00Z';
    expect(toWanted(item('clipper:u-link', { system: 'clipper', design: 'u-link', createdAt: t }))).toBeUndefined();
  });

  it('hides a note that looks like a card number', () => {
    const w = toWanted(item('orca:storm', { design: 'storm', note: 'mine is 1234 5678 9012', createdAt: '2026-12-19T00:00:00Z' }));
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

  it('accepts only an HTTPS origin as the PDS', () => {
    const withPds = (serviceEndpoint: unknown) => ({
      id: did,
      service: [{ id: '#atproto_pds', type: 'AtprotoPersonalDataServer', serviceEndpoint }],
    });
    expect(identityFromDocument(did, withPds('https://pds.example.com/')).pds).toBe('https://pds.example.com/');
    for (const bad of [
      'http://192.168.1.1',
      'http://localhost:8080',
      'https://user:pass@pds.example.com',
      'https://pds.example.com/admin',
      'https://pds.example.com?x=1',
      'javascript:alert(1)',
      'not a url',
      { uri: 'https://pds.example.com' },
    ]) {
      expect(() => identityFromDocument(did, withPds(bad)), String(bad)).toThrow(/isn’t valid/);
    }
  });

  it('rejects a document for a different DID', () => {
    expect(() => identityFromDocument(did, { id: 'did:plc:other' })).toThrow();
  });
});
