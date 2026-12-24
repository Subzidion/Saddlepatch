import { useSession } from '../atproto/session';
import { statusesFor } from '../atproto/ui';
import { Ribbon } from '../components/fg/Ribbon';
import { SpecimenPlate } from '../components/fg/SpecimenPlate';
import { usePageTitle } from '../components/usePageTitle';
import { useArrangement } from '../components/ArrangeToggle';

export function GuidePage() {
  usePageTitle('');
  const { me } = useSession();
  const collection = me?.collection;
  const current = useArrangement();
  return (
    <>
      {current.families().map((f) => (
        <section key={f.id} className="family" aria-labelledby={`family-${f.id}`}>
          <header className="family__head">
            <h2 className="section" id={`family-${f.id}`}>
              {f.name}
            </h2>
            <Ribbon tone="sound">
              {f.plates.length} {f.plates.length === 1 ? 'card' : 'cards'}
            </Ribbon>
            {/* Collected counts are gold, by the owner's choice. */}
            {collection && (
              <Ribbon>
                {f.plates.filter((e) => collection.inventory.has(e.slug)).length} collected
              </Ribbon>
            )}
            {f.description && <p className="specimen-name">{f.description}</p>}
          </header>
          <ul className="plate-grid">
            {f.plates.map((e) => (
              <li key={e.slug}>
                <SpecimenPlate entry={e} statuses={statusesFor(e.slug, collection)} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
