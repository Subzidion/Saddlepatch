import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { DetailPlate } from '../components/fg/DetailPlate';
import { FieldNotes } from '../components/fg/FieldNotes';
import { usePageTitle } from '../components/usePageTitle';
import { findEntry } from '../guide/data';

export function CardPage() {
  const { slug = '' } = useParams();
  const entry = findEntry(slug);
  usePageTitle(entry?.name ?? 'Unknown card');

  if (!entry) {
    return (
      <section className="prose">
        <h1 className="page-title" tabIndex={-1}>
          Unknown card
        </h1>
        <p className="body">No card in the guide is filed under “{slug}”.</p>
        <p>
          <Link className="fg-btn fg-btn--text" to="/guide">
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
  if (entry.description) notes.push(['Description', entry.description]);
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
        <Link className="fg-btn fg-btn--text" to="/guide">
          View all cards
        </Link>
      </p>
      <div className="open-book">
        <div className="open-book__left">
          <DetailPlate entry={entry} />
        </div>
        <div className="open-book__right">
          {notes.length > 0 ? (
            <FieldNotes rows={notes} />
          ) : (
            <p className="specimen-name muted">Field notes to come.</p>
          )}
        </div>
      </div>
    </>
  );
}
