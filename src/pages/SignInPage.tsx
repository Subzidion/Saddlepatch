import { useId, useState, type FormEvent } from 'react';
import { Navigate, useSearchParams } from 'react-router';
import { isHandle, normalizeHandle } from '../atproto/identity';
import { signIn } from '../atproto/oauth';
import { useSession } from '../atproto/session';
import { usePageTitle } from '../components/usePageTitle';

// Only same-site paths are accepted as a place to return to.
const safeReturn = (path: string | null) => (path && path.startsWith('/') && !path.startsWith('//') ? path : '/');

export function SignInPage() {
  usePageTitle('Sign in');
  const id = useId();
  const [params] = useSearchParams();
  const returnTo = safeReturn(params.get('return'));
  const { status, ended, me } = useSession();
  const [handle, setHandle] = useState(params.get('handle') ?? '');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  if (status === 'signedIn' && !ended) {
    return <Navigate to={me?.handle && returnTo === '/' ? `/u/${me.handle}` : returnTo} replace />;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const h = normalizeHandle(handle);
    if (!isHandle(h) && !h.startsWith('did:')) {
      setError('Enter a handle such as alice.bsky.social.');
      return;
    }
    setError(undefined);
    setBusy(true);
    try {
      await signIn(h, returnTo); // redirects away on success
    } catch {
      setError(`Couldn’t start sign-in for @${h}. Check the handle and try again.`);
      setBusy(false);
    }
  }

  return (
    <section className="prose">
      <h1 className="page-title" tabIndex={-1}>
        Sign in
      </h1>
      <p className="body">
        Sign in with your Bluesky or other AT Protocol account. Your inventory and wishlist are kept in your own
        account, and anyone can see them.
      </p>
      <p className="body">
        Saddlepatch asks to manage only its own two record types: your Saddlepatch inventory and wishlist. It can’t
        read or change anything else in your account.
      </p>
      <form className="form-panel" onSubmit={onSubmit} noValidate>
        <div className="field">
          <label className="label" htmlFor={id}>
            Handle
          </label>
          <input
            id={id}
            className="field__input serial"
            type="text"
            inputMode="url"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="alice.bsky.social"
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            required
          />
          {error && (
            <p className="body-small field__error" id={`${id}-error`} role="alert">
              {error}
            </p>
          )}
        </div>
        <p>
          <button type="submit" className="fg-btn" disabled={busy}>
            {busy ? 'Signing in' : 'Sign in'}
          </button>
        </p>
      </form>
    </section>
  );
}
