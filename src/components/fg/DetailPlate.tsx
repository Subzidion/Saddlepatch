import type { ReactNode } from 'react';
import { findSeries } from '../../guide/data';
import type { GuideEntry } from '../../guide/validate';
import { CardPhoto } from './CardPhoto';
import { guidePosition, plateNo } from './format';
import { Punch } from './Punch';
import type { Status } from './Stamp';
import { Stamps } from './Stamps';

// design/components/DetailPlate. Data-row columns keep their fixed order
// (Series, Fare, Issued, Retired, Abundance); empty ones are left out.
// There's no fare field: the guide only lists standard-fare cards.
export function DetailPlate({
  entry,
  statuses = [],
  press,
}: {
  entry: GuideEntry;
  statuses?: Status[];
  press?: boolean;
}) {
  const family = findSeries(entry.series);
  const data: [string, ReactNode][] = [];
  if (family) data.push(['Series', <span className="fg-value">{family.name}</span>]);
  if (entry.year) data.push(['Issued', <span className="fg-value">{entry.year}</span>]);
  if (entry.retired) data.push(['Retired', <span className="fg-value">{entry.retired}</span>]);
  if (entry.abundance) data.push(['Abundance', <Punch level={entry.abundance} />]);

  return (
    <article className="fg-plate fg-plate--large" aria-labelledby="plate-title">
      <div className="fg-plate__head">
        <span>
          <span className="fg-label">Card</span> <span className="fg-value">{plateNo(entry.plate)}</span>
        </span>
        {family && <span className="fg-plate__running">{family.name}</span>}
        <span className="fg-small">{guidePosition(entry.plate)}</span>
      </div>
      <div className="fg-plate__pair">
        <CardPhoto entry={entry} eager />
        <Stamps statuses={statuses} press={press} />
      </div>
      <h1 className="fg-plate__title" id="plate-title" tabIndex={-1}>
        {entry.name}
      </h1>
      {entry.latin && <p className="fg-latin fg-plate__latin">{entry.latin}</p>}
      {data.length > 0 && (
        <div className="fg-plate__data">
          {data.map(([label, value]) => (
            <div key={label}>
              <span className="fg-label">{label}</span>
              {value}
            </div>
          ))}
        </div>
      )}
    </article>
  );
}
