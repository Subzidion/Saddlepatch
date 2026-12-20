// Handle -> DID -> DID document -> PDS, for reading anyone's lists without
// signing in. Browsers can't look up DNS, so handles are resolved by a public
// service (the only third-party call the site makes).
export const HANDLE_RESOLVER = 'https://public.api.bsky.app';
const PLC_DIRECTORY = 'https://plc.directory';

export interface Identity {
  did: string;
  handle?: string;
  pds: string;
}

export class IdentityError extends Error {}

const HANDLE_RE = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]([a-z0-9-]{0,61}[a-z0-9])?$/;

export function normalizeHandle(input: string): string {
  return input.trim().replace(/^@/, '').toLowerCase();
}

export function isHandle(input: string): boolean {
  return input.length <= 253 && HANDLE_RE.test(input);
}

export async function resolveHandle(handle: string, signal?: AbortSignal): Promise<string> {
  const url = `${HANDLE_RESOLVER}/xrpc/com.atproto.identity.resolveHandle?handle=${encodeURIComponent(handle)}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new IdentityError(`No account found for @${handle}.`);
  const { did } = (await res.json()) as { did?: string };
  if (!did?.startsWith('did:')) throw new IdentityError(`No account found for @${handle}.`);
  return did;
}

interface DidDocument {
  id: string;
  alsoKnownAs?: string[];
  service?: { id: string; type: string; serviceEndpoint: unknown }[];
}

export async function resolveDid(did: string, signal?: AbortSignal): Promise<Identity> {
  let url: string;
  if (did.startsWith('did:plc:')) url = `${PLC_DIRECTORY}/${did}`;
  else if (did.startsWith('did:web:')) url = `https://${decodeURIComponent(did.slice('did:web:'.length))}/.well-known/did.json`;
  else throw new IdentityError(`Unsupported account type: ${did}`);

  const res = await fetch(url, { signal });
  if (!res.ok) throw new IdentityError('Could not look up this account.');
  return identityFromDocument(did, (await res.json()) as DidDocument);
}

function isPdsUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !URL.canParse(value)) return false;
  const url = new URL(value);
  return url.protocol === 'https:' && !url.username && !url.password && url.origin === value.replace(/\/$/, '');
}

export function identityFromDocument(did: string, doc: DidDocument): Identity {
  if (doc.id !== did) throw new IdentityError('This account’s identity document doesn’t match.');
  const pds = doc.service?.find(
    (s) => (s.id === '#atproto_pds' || s.id === `${did}#atproto_pds`) && s.type === 'AtprotoPersonalDataServer',
  )?.serviceEndpoint;
  if (!pds) throw new IdentityError('This account has no data server.');
  // The account controls this address and visitors' browsers will request it,
  // so accept only what a real PDS looks like: an HTTPS origin.
  if (!isPdsUrl(pds)) throw new IdentityError('This account’s data server address isn’t valid.');
  const handle = doc.alsoKnownAs?.find((a) => a.startsWith('at://'))?.slice('at://'.length);
  return { did, handle, pds };
}

export async function resolveIdentity(handleOrDid: string, signal?: AbortSignal): Promise<Identity> {
  const input = handleOrDid.startsWith('did:') ? handleOrDid : normalizeHandle(handleOrDid);
  const did = input.startsWith('did:') ? input : await resolveHandle(input, signal);
  const identity = await resolveDid(did, signal);
  // The handle in the address was just resolved to this DID, so it's verified.
  return input.startsWith('did:') ? identity : { ...identity, handle: input };
}
