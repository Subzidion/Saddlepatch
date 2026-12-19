import { Link } from 'react-router';
import { cardPath, yearsInCirculation } from '../../guide/data';
import type { GuideEntry } from '../../guide/validate';
import { CardPhoto } from './CardPhoto';
import { plateNo } from './format';
import { Punch } from './Punch';
import type { Status } from './Stamp';
import { Stamps } from './Stamps';

// design/components/SpecimenPlate. The specimen line, abundance, years and
// stamp each appear only when there's data for them: never invent facts.
export function SpecimenPlate({ entry, statuses = [] }: { entry: GuideEntry; statuses?: Status[] }) {
  const years = yearsInCirculation(entry);
  return (
    <Link className="fg-plate" to={cardPath(entry.slug)}>
      <div className="fg-plate__head">
        <span className="fg-label">Card</span>
        <span className="fg-value">{plateNo(entry.plate)}</span>
      </div>
      <div className="fg-plate__mat">
        <CardPhoto entry={entry} />
        <Stamps statuses={statuses} />
      </div>
      <h3 className="fg-plate__title">{entry.name}</h3>
      {entry.latin && <p className="fg-latin fg-plate__latin">{entry.latin}</p>}
      {(entry.abundance || years) && (
        <div className="fg-plate__foot">
          {entry.abundance ? <Punch level={entry.abundance} /> : <span />}
          {years && <span className="fg-small">{years}</span>}
        </div>
      )}
    </Link>
  );
}
