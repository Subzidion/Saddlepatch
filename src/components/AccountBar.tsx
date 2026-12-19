import { Link, useLocation } from 'react-router';
import { useSession } from '../atproto/session';

// The account links at the right of the masthead's edition line.
export function AccountBar() {
  const { status, me, signOut } = useSession();
  const { pathname, search } = useLocation();
  const signInHref = `/signin?return=${encodeURIComponent(pathname + search)}`;

  if (status === 'loading') return <p className="account-bar" aria-hidden="true" />;
  if (status === 'signedOut' || !me) {
    return (
      <p className="account-bar">
        {pathname !== '/signin' && (
          <Link className="fg-btn fg-btn--text label" to={signInHref}>
            Sign in
          </Link>
        )}
      </p>
    );
  }
  return (
    <p className="account-bar">
      <span className="data-small account-bar__who">
        <span className="visually-hidden">Signed in as </span>
        {me.handle ? `@${me.handle}` : me.did}
      </span>
      {me.handle && (
        <Link className="fg-btn fg-btn--text label" to={`/u/${me.handle}`}>
          Your collection
        </Link>
      )}
      <button type="button" className="fg-btn fg-btn--text label" onClick={() => void signOut()}>
        Sign out
      </button>
    </p>
  );
}

// Shown under the masthead when the sign-in has expired or been revoked.
export function SessionEndedNotice() {
  const { ended, me } = useSession();
  const { pathname, search } = useLocation();
  if (!ended || pathname === '/signin') return null;
  const handle = me?.handle ? `&handle=${encodeURIComponent(me.handle)}` : '';
  return (
    <div className="wrap">
      <p className="notice body-small" role="status">
        Your sign-in has expired. Anything you typed is kept.{' '}
        <Link to={`/signin?return=${encodeURIComponent(pathname + search)}${handle}`}>Sign in again</Link>
      </p>
    </div>
  );
}
