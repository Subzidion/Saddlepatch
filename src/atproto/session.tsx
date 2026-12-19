import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { Client } from '@atproto/lex';
import type { OAuthSession } from '@atproto/oauth-client-browser';
import { resolveDid } from './identity';
import { initOAuth, isSessionEnded, onSessionEnded } from './oauth';
import { loadCollection, type Collection } from './records';

export interface Me {
  did: string;
  handle?: string;
  client: Client;
  // undefined while loading
  collection?: Collection;
  loadError?: string;
}

interface SessionValue {
  status: 'loading' | 'signedOut' | 'signedIn';
  me?: Me;
  // The session ended unexpectedly (expired or revoked): ask to sign in again.
  ended: boolean;
  signOut(): Promise<void>;
  reload(): Promise<void>;
  // Runs a write, then reloads the collection from the PDS. Throws a
  // readable error on failure; the caller keeps the user's input.
  write(action: (client: Client) => Promise<void>): Promise<void>;
}

export class SessionEndedError extends Error {
  constructor() {
    super('Your sign-in has expired. Sign in again to save; your changes are kept.');
  }
}

const SessionContext = createContext<SessionValue | null>(null);

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession outside SessionProvider');
  return value;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [status, setStatus] = useState<SessionValue['status']>('loading');
  const [session, setSession] = useState<OAuthSession>();
  const [me, setMe] = useState<Me>();
  const [ended, setEnded] = useState(false);

  const load = useCallback(async (s: OAuthSession) => {
    // A reload keeps the current lists on screen until the new ones arrive,
    // so stamps don't unmount and replay their press animation.
    setMe((prev) =>
      prev?.did === s.did ? { ...prev, loadError: undefined } : { did: s.did, client: new Client(s) },
    );
    const client = new Client(s);
    const [identity, collection] = await Promise.allSettled([resolveDid(s.did), loadCollection(client, s.did)]);
    setMe((prev) => {
      const same = prev?.did === s.did;
      return {
        did: s.did,
        client,
        handle: identity.status === 'fulfilled' ? identity.value.handle : same ? prev.handle : undefined,
        collection: collection.status === 'fulfilled' ? collection.value : same ? prev.collection : undefined,
        loadError: collection.status === 'rejected' ? 'Your lists could not be loaded.' : undefined,
      };
    });
    if (collection.status === 'rejected' && isSessionEnded(collection.reason)) setEnded(true);
  }, []);

  useEffect(() => {
    let cancelled = false;
    initOAuth()
      .then((result) => {
        if (cancelled) return;
        if (!result) {
          setStatus('signedOut');
          return;
        }
        setSession(result.session);
        setStatus('signedIn');
        setEnded(false);
        void load(result.session);
        // Back from the sign-in page: return to where the user started.
        if (result.state) navigate(result.state, { replace: true });
      })
      .catch(() => !cancelled && setStatus('signedOut'));

    const off = onSessionEnded(() => setEnded(true));
    return () => {
      cancelled = true;
      off();
    };
  }, [load, navigate]);

  const signOut = useCallback(async () => {
    try {
      await session?.signOut();
    } catch {
      // Already invalid on the server: forgetting it locally is enough.
    } finally {
      setSession(undefined);
      setMe(undefined);
      setEnded(false);
      setStatus('signedOut');
    }
  }, [session]);

  const reload = useCallback(async () => {
    if (session) await load(session);
  }, [session, load]);

  const write = useCallback(
    async (action: (client: Client) => Promise<void>) => {
      if (!me) throw new SessionEndedError();
      try {
        await action(me.client);
      } catch (e) {
        if (isSessionEnded(e)) {
          setEnded(true);
          throw new SessionEndedError();
        }
        throw e;
      }
      await reload();
    },
    [me, reload],
  );

  return (
    <SessionContext.Provider value={{ status, me, ended, signOut, reload, write }}>{children}</SessionContext.Provider>
  );
}
