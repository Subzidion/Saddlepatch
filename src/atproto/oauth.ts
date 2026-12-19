import {
  BrowserOAuthClient,
  buildAtprotoLoopbackClientMetadata,
  TokenInvalidError,
  TokenRefreshError,
  TokenRevokedError,
  type OAuthSession,
} from '@atproto/oauth-client-browser';
import { XrpcAuthenticationError, XrpcResponseError } from '@atproto/lex';
import productionMetadata from '../../public/client-metadata.json';
import { HANDLE_RESOLVER } from './identity';
import { OAUTH_SCOPE } from './nsid';

// In development the site runs on 127.0.0.1 and uses the spec's "localhost"
// client, which needs no hosted metadata. In production the metadata is the
// static file served at https://saddlepatch.app/client-metadata.json.
function clientMetadata() {
  if (import.meta.env.DEV) {
    return buildAtprotoLoopbackClientMetadata({
      scope: OAUTH_SCOPE,
      redirect_uris: [`http://127.0.0.1:${location.port}/`],
    });
  }
  if (productionMetadata.scope !== OAUTH_SCOPE) throw new Error('client-metadata.json scope is out of date');
  return productionMetadata as ConstructorParameters<typeof BrowserOAuthClient>[0]['clientMetadata'];
}

// Called with the account's DID when a stored session is deleted: it couldn't
// be refreshed, was revoked, was signed out (here or in another tab), or was
// replaced by a new sign-in to the same account.
type EndedListener = (did: string, cause: unknown) => void;
const endedListeners = new Set<EndedListener>();
export function onSessionEnded(fn: EndedListener) {
  endedListeners.add(fn);
  return () => void endedListeners.delete(fn);
}

export const oauthClient = new BrowserOAuthClient({
  clientMetadata: clientMetadata(),
  handleResolver: HANDLE_RESOLVER,
  onSessionDeleted: (sub, cause) => endedListeners.forEach((fn) => fn(sub, cause)),
});

// init() must run exactly once per page load (it also finishes a sign-in
// that just redirected back here).
let initPromise: Promise<{ session: OAuthSession; state?: string | null } | undefined> | undefined;
export function initOAuth() {
  initPromise ??= oauthClient.init();
  return initPromise;
}

// Sends the browser to the account's sign-in page. `returnTo` is the path to
// come back to afterwards.
export function signIn(handle: string, returnTo: string) {
  return oauthClient.signIn(handle, { scope: OAUTH_SCOPE, state: returnTo });
}

// True when a failure means the user has to sign in again.
export function isSessionEnded(e: unknown): boolean {
  return (
    e instanceof TokenRefreshError ||
    e instanceof TokenRevokedError ||
    e instanceof TokenInvalidError ||
    e instanceof XrpcAuthenticationError ||
    (e instanceof XrpcResponseError && e.status === 401)
  );
}
