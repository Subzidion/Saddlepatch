import { useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { useSession } from '../atproto/session';
import { statusesFor } from '../atproto/ui';
import { DetailPlate } from '../components/fg/DetailPlate';
import { FieldNotes } from '../components/fg/FieldNotes';
import { RecordPanel } from '../components/RecordPanel';
import { usePageTitle } from '../components/usePageTitle';
import { findEntry, findSeries } from '../guide/data';

export function CardPage() {
  const { slug = '' } = useParams();
  const entry = findEntry(slug);
  usePageTitle(entry?.name ?? 'Unknown card');
  const { me } = useSession();
  // The stamp presses in once when the card is marked collected here.
  const [pressed, setPressed] = useState(false);
  // Cleared after the 260ms animation, so nothing later replays it.
  const pressOnce = () => {
    setPressed(true);
    window.setTimeout(() => setPressed(false), 400);
  };

  if (!entry) {
    return (
      <section className="prose">
        <h1 className="page-title" tabIndex={-1}>
          Unknown card
        </h1>
        <p className="body">No card in the guide is filed under “{slug}”.</p>
        <p>
          <Link className="fg-btn fg-btn--text" to="/">
            View all cards
          </Link>
        </p>
      </section>
    );
  }

  // The current schema's fields. The guide's own headings (field marks,
  // range, season, similar species) need data we don't have yet.
  const notes: [string, ReactNode][] = [];
  if (entry.artist) notes.push(['Artist', entry.artist]);
  if (entry.editionSize) {
    notes.push(['Edition', <span className="fg-value">{entry.editionSize.toLocaleString('en-US')} printed</span>]);
  }
  // Cards without their own description get a generic one from their series.
  const series = findSeries(entry.series);
  notes.push(['Description', entry.description ?? (series ? `One of the ${series.name}.` : 'An ORCA card design.')]);
  if (entry.sourceUrl) {
    notes.push([
      'Source',
      <a className="fg-btn fg-btn--text" href={entry.sourceUrl} target="_blank" rel="noopener noreferrer">
        {new URL(entry.sourceUrl).hostname.replace(/^www\./, '')}
        <span className="visually-hidden"> (opens in a new tab)</span>
      </a>,
    ]);
  }

  // An open book: the plate on the left page, the notes on the right.
  return (
    <>
      <p className="card-nav">
        <Link className="fg-btn fg-btn--text" to="/">
          View all cards
        </Link>
      </p>
      <div className="open-book">
        <div className="open-book__left">
          <DetailPlate entry={entry} statuses={statusesFor(entry.slug, me?.collection)} press={pressed} />
        </div>
        <div className="open-book__right">
          <FieldNotes rows={notes} />
          <RecordPanel key={entry.slug} slug={entry.slug} name={entry.name} onCollected={pressOnce} />
        </div>
      </div>
    </>
  );
}
