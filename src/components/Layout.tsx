import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { guide } from '../guide/data';
import { EDITION } from './fg/format';

export function Layout() {
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);

  // After client-side navigation, move focus to the new page's heading so
  // keyboard and screen reader users start at the top of the new content.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const target = mainRef.current?.querySelector<HTMLElement>('h1') ?? mainRef.current;
    target?.focus();
    window.scrollTo(0, 0);
  }, [pathname]);

  const isHome = pathname === '/';
  // On the home page the masthead is the page's title.
  const Title = isHome ? 'h1' : 'p';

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
            A Field Guide to the Fare Cards of Puget Sound
          </p>
          <div className="masthead__edition">
            <p className="data-small">
              VOL. {EDITION.volume} · {EDITION.year} · {guide.length} CARDS
            </p>
            <nav aria-label="Main">
              <NavLink to="/guide" className="label">
                Field Guide
              </NavLink>
            </nav>
          </div>
        </div>
      </header>
      <main id="main" ref={mainRef} tabIndex={-1} className={isHome ? undefined : 'wrap site-main'}>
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
