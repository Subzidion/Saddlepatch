import { Link } from 'react-router';
import { usePageTitle } from '../components/usePageTitle';

export function NotFoundPage() {
  usePageTitle('Page not found');
  return (
    <section className="prose">
      <h1 className="page-title" tabIndex={-1}>
        Page not found
      </h1>
      <p className="body">Nothing is recorded at this address.</p>
      <p>
        <Link className="fg-btn fg-btn--text" to="/guide">
          View all cards
        </Link>
      </p>
    </section>
  );
}
