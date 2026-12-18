import { Link } from 'react-router';
import { SaddlePatchPattern } from '../components/cover/SaddlePatchPattern';
import { Ribbon } from '../components/fg/Ribbon';
import { usePageTitle } from '../components/usePageTitle';
import { guide } from '../guide/data';

// The cover. The site name and subtitle are in the masthead above, so the
// cover carries the count and the one primary action.
export function HomePage() {
  usePageTitle('');
  return (
    <section className="cover fg-grain" aria-label="Cover">
      <SaddlePatchPattern />
      <div className="cover__crest fg-grain">
        <Ribbon>{guide.length} cards catalogued</Ribbon>
        <p className="body cover__text">One numbered entry for every card design, grouped by series.</p>
        <Link className="fg-btn" to="/guide">
          Open the guide
        </Link>
      </div>
    </section>
  );
}
