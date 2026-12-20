// Lists every account with Saddlepatch records, using the Bluesky relay's
// collection index and then each account's own PDS. Reads only public data; nothing is stored.
// Run with: npm run users

const RELAY = 'https://relay1.us-east.bsky.network';
const APPVIEW = 'https://public.api.bsky.app';
const INVENTORY = 'app.saddlepatch.inventoryItem';
const WISHLIST = 'app.saddlepatch.wishlistItem';

type Rec = { value: { quantity?: number } };

async function json<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} from ${url}`);
  return (await res.json()) as T;
}

async function reposWith(collection: string): Promise<string[]> {
  const dids: string[] = [];
  let cursor: string | undefined;
  do {
    const q = new URLSearchParams({ collection, limit: '1000', ...(cursor && { cursor }) });
    const page = await json<{ repos: { did: string }[]; cursor?: string }>(
      `${RELAY}/xrpc/com.atproto.sync.listReposByCollection?${q}`,
    );
    dids.push(...page.repos.map((r) => r.did));
    cursor = page.cursor;
  } while (cursor);
  return dids;
}

async function handles(dids: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (let i = 0; i < dids.length; i += 25) {
    const q = new URLSearchParams();
    for (const did of dids.slice(i, i + 25)) q.append('actors', did);
    const { profiles } = await json<{ profiles: { did: string; handle: string }[] }>(
      `${APPVIEW}/xrpc/app.bsky.actor.getProfiles?${q}`,
    );
    for (const p of profiles) out.set(p.did, p.handle);
  }
  return out;
}

async function pdsOf(did: string): Promise<string> {
  const doc = await json<{ service?: { id: string; serviceEndpoint: unknown }[] }>(
    did.startsWith('did:web:')
      ? `https://${did.slice('did:web:'.length)}/.well-known/did.json`
      : `https://plc.directory/${did}`,
  );
  const pds = doc.service?.find((s) => s.id.endsWith('#atproto_pds'));
  if (!pds) throw new Error('no PDS in DID document');
  // The account controls this address: only visit an HTTPS origin, never
  // something on this machine's local network.
  const endpoint = pds.serviceEndpoint;
  const url = typeof endpoint === 'string' && URL.canParse(endpoint) ? new URL(endpoint) : undefined;
  if (!url || url.protocol !== 'https:' || url.username || url.password || url.origin !== String(endpoint).replace(/\/$/, '')) {
    throw new Error('PDS address is not an HTTPS origin');
  }
  return url.origin;
}

async function records(pds: string, did: string, collection: string): Promise<Rec[]> {
  const out: Rec[] = [];
  let cursor: string | undefined;
  do {
    const q = new URLSearchParams({ repo: did, collection, limit: '100', ...(cursor && { cursor }) });
    const page = await json<{ records: Rec[]; cursor?: string }>(`${pds}/xrpc/com.atproto.repo.listRecords?${q}`);
    out.push(...page.records);
    cursor = page.records.length ? page.cursor : undefined;
  } while (cursor);
  return out;
}

const dids = [...new Set([...(await reposWith(INVENTORY)), ...(await reposWith(WISHLIST))])];
const names = await handles(dids);

const rows = await Promise.all(
  dids.map(async (did) => {
    const handle = names.get(did) ?? '(no handle)';
    try {
      const pds = await pdsOf(did);
      const [owned, wanted] = await Promise.all([records(pds, did, INVENTORY), records(pds, did, WISHLIST)]);
      const copies = owned.reduce((n, r) => n + (r.value.quantity ?? 0), 0);
      return { handle, did, pds: new URL(pds).host, owned: owned.length, copies, wanted: wanted.length };
    } catch (e) {
      return { handle, did, pds: `error: ${(e as Error).message}`, owned: NaN, copies: NaN, wanted: NaN };
    }
  }),
);

// The relay's index keeps accounts that have since deleted every record, so
// leave out those whose PDS now has none.
const active = rows.filter((r) => Number.isNaN(r.owned) || r.owned + r.wanted > 0);
const emptied = rows.length - active.length;
active.sort((a, b) => a.handle.localeCompare(b.handle));
console.table(active);
const plural = (n: number) => `${n} account${n === 1 ? '' : 's'}`;
console.log(`${plural(active.length)}.${emptied ? ` ${plural(emptied)} with no records left not shown.` : ''}`);
