import { useSearchParams } from 'react-router';
import { arrangements, findArrangement } from '../guide/data';

// The index's arrangement, from the address: /?by=date. The default view
// keeps the plain address.
export function useArrangement() {
  const [params] = useSearchParams();
  return findArrangement(params.get('by'));
}

// "Arrange by Series · Date · Rarity · Availability" on the masthead's edition line, home page only.
export function ArrangeToggle() {
  const [, setParams] = useSearchParams();
  const current = useArrangement();
  return (
    <div className="arrange" role="group" aria-labelledby="arrange-label">
      <span className="data-small" id="arrange-label">
        Arrange by
      </span>
      {arrangements.map((a, i) => (
        <button
          key={a.id}
          type="button"
          aria-pressed={a === current}
          className="fg-btn fg-btn--text label"
          onClick={() => setParams(i === 0 ? {} : { by: a.id }, { replace: true })}
        >
          {a.label}
        </button>
      ))}
    </div>
  );
}
