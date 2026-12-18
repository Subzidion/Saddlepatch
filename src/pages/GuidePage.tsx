import { Ribbon } from '../components/fg/Ribbon';
import { SpecimenPlate } from '../components/fg/SpecimenPlate';
import { usePageTitle } from '../components/usePageTitle';
import { families, guide } from '../guide/data';

export function GuidePage() {
  usePageTitle('Field Guide');
  return (
    <>
      <header className="page-head">
        <h1 className="page-title" tabIndex={-1}>
          Field Guide
        </h1>
        <Ribbon>{guide.length} cards</Ribbon>
        <p className="body-small muted">Reduced-fare and personalized cards are not listed.</p>
      </header>
      {families().map((f) => (
        <section key={f.id} className="family" aria-labelledby={`family-${f.id}`}>
          <header className="family__head">
            <h2 className="section" id={`family-${f.id}`}>
              {f.name}
            </h2>
            <Ribbon tone="sound">
              {f.plates.length} {f.plates.length === 1 ? 'card' : 'cards'}
            </Ribbon>
            {f.description && <p className="specimen-name">{f.description}</p>}
          </header>
          <ul className="plate-grid">
            {f.plates.map((e) => (
              <li key={e.slug}>
                <SpecimenPlate entry={e} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
