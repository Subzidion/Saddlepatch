import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useNavigationType, useParams } from 'react-router';
import { useSession } from '../atproto/session';
import { statusesFor } from '../atproto/ui';
import { DetailPlate } from '../components/fg/DetailPlate';
import { FieldNotes } from '../components/fg/FieldNotes';
import { RecordPanel } from '../components/RecordPanel';
import { usePageTitle } from '../components/usePageTitle';
import { findEntry, findSeries } from '../guide/data';
import { backToFrom } from './backTo';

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
        <p className="body">There’s no card called “{slug}”.</p>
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
  if (entry.agency) notes.push(['Agency', entry.agency]);
  if (entry.artist) notes.push(['Artist', entry.artist]);
  if (entry.editionSize) {
    const printed = `${entry.editionSize.toLocaleString('en-US')} printed`;
    const handedOut = entry.distributed ? `, ${entry.distributed.toLocaleString('en-US')} handed out` : '';
    notes.push(['Population', <span className="fg-value">{printed + handedOut}</span>]);
  } else if (entry.distributed) {
    notes.push(['Population', <span className="fg-value">{entry.distributed.toLocaleString('en-US')} handed out</span>]);
  }
  if (entry.generation) notes.push(['Generation', `Gen ${entry.generation}`]);
  if (entry.available !== undefined) {
    notes.push(['Availability', entry.available ? 'Still distributed' : 'No longer distributed']);
  }
  if (entry.distribution) notes.push(['Distribution', entry.distribution]);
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
        <BackLink />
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

// Back to the collector page this card was opened from, or to all cards.
// Straight from that page, it steps back in history, so the list comes back
// at the same tab and scroll position.
function BackLink() {
  const location = useLocation();
  const navigate = useNavigate();
  const pushedHere = useNavigationType() === 'PUSH';
  const back = backToFrom(location.state);
  if (!back) {
    return (
      <Link className="fg-btn fg-btn--text" to="/">
        View all cards
      </Link>
    );
  }
  return (
    <Link
      className="fg-btn fg-btn--text"
      to={back.path}
      onClick={(e) => {
        if (!pushedHere || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        navigate(-1);
      }}
    >
      {back.label}
    </Link>
  );
}
