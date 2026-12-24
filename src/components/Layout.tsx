import { useEffect, useLayoutEffect, useRef } from 'react';
import { Link, Outlet, useLocation, useNavigationType } from 'react-router';
import { AccountBar, SessionEndedNotice } from './AccountBar';
import { ArrangeToggle } from './ArrangeToggle';
import { UPDATED } from './fg/format';
import { guide } from '../guide/data';

// Scroll positions by history entry, so Back returns to where the reader was.
const scrollPositions = new Map<string, number>();
if (typeof history !== 'undefined') history.scrollRestoration = 'manual';

// Restores a scroll position once the page is tall enough to reach it (lists
// may still be rendering), giving up after about a second, or as soon as the
// reader scrolls, taps, clicks or types.
function restoreScroll(y: number) {
  let frames = 0;
  let stopped = false;
  const events = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
  const stop = () => {
    stopped = true;
    events.forEach((e) => window.removeEventListener(e, stop));
  };
  events.forEach((e) => window.addEventListener(e, stop, { passive: true }));
  const step = () => {
    if (stopped) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (max >= y || frames++ > 60) {
      window.scrollTo(0, Math.min(y, Math.max(max, 0)));
      stop();
    } else requestAnimationFrame(step);
  };
  step();
}

export function Layout() {
  const { pathname, key } = useLocation();
  const navigationType = useNavigationType();
  const mainRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);

  // Track where this page is scrolled to, so it can be restored on Back. The
  // last position is saved before the next page replaces this one.
  useLayoutEffect(() => {
    const save = () => scrollPositions.set(key, window.scrollY);
    window.addEventListener('scroll', save, { passive: true });
    return () => window.removeEventListener('scroll', save);
  }, [key]);

  // After client-side navigation, move focus to the new page's heading so
  // keyboard and screen reader users start at the top of the new content.
  // Going Back or Forward returns to the page's earlier scroll position.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const target = mainRef.current?.querySelector<HTMLElement>('h1') ?? mainRef.current;
    if (navigationType === 'POP') {
      target?.focus({ preventScroll: true });
      restoreScroll(scrollPositions.get(key) ?? 0);
      return;
    }
    target?.focus();
    window.scrollTo(0, 0);
    // Only a change of page counts; switching tabs (a query change) doesn't.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // On the home page the masthead is the page's title.
  const Title = pathname === '/' ? 'h1' : 'p';

  return (
    <>
      <a className="skip-link label" href="#main">
        Skip to content
      </a>
      <header className="masthead">
        <div className="wrap">
          <Title className="masthead__title hero">
            <Link to="/">Saddlepatch</Link>
          </Title>
          <p className="masthead__subtitle specimen-name">
            Collecting the ORCA cards of Puget Sound
          </p>
          <div className="masthead__edition">
            <p className="data-small">
              {guide.length} cards tracked. Updated {UPDATED}.
            </p>
            {pathname === '/' && <ArrangeToggle />}
            <AccountBar />
          </div>
        </div>
      </header>
      <SessionEndedNotice />
      <main id="main" ref={mainRef} tabIndex={-1} className="wrap site-main">
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="wrap">
          <p className="body-small">Not affiliated with ORCA or any transit agency.</p>
          <p className="body-small">Card photos are scans of cards in the collection.</p>
        </div>
      </footer>
    </>
  );
}
