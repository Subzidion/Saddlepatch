import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { Client } from '@atproto/lex';
import { IdentityError, normalizeHandle, resolveIdentity, type Identity } from '../atproto/identity';
import { loadCollection, type Collection, type Owned, type Wanted } from '../atproto/records';
import { useSession } from '../atproto/session';
import { saveErrorMessage } from '../atproto/ui';
import { removeOwned, removeWanted } from '../atproto/writes';
import { Ribbon } from '../components/fg/Ribbon';
import { plateNo } from '../components/fg/format';
import { RemoveButton } from '../components/RemoveButton';
import { usePageTitle } from '../components/usePageTitle';
import { cardPath, findEntry, guide } from '../guide/data';
import { useBackToHere } from './backTo';
import { applyFilters, filterLabel, offeredFilters, readFilters, type Filter } from './filters';

type Loaded = { identity: Identity; collection: Collection };

// Anyone's lists, read straight from their PDS. No sign-in needed. The last
// result per handle is kept for this page load, so coming back (e.g. with the
// browser's Back button) shows it at once while a fresh copy loads.
const cache = new Map<string, Loaded>();

function usePublicCollection(handle: string) {
  const [state, setState] = useState<{ loaded?: Loaded; error?: string }>(() => ({ loaded: cache.get(handle) }));
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const ctrl = new AbortController();
    setState({ loaded: cache.get(handle) });
    (async () => {
      const identity = await resolveIdentity(handle, ctrl.signal);
      const collection = await loadCollection(new Client(identity.pds), identity.did);
      if (ctrl.signal.aborted) return;
      cache.set(handle, { identity, collection });
      setState({ loaded: { identity, collection } });
    })().catch((e) => {
      if (ctrl.signal.aborted) return;
      // Keep showing the cached copy if there is one.
      if (cache.has(handle)) return;
      setState({ error: e instanceof IdentityError ? e.message : 'This collection could not be loaded.' });
    });
    return () => ctrl.abort();
  }, [handle, attempt]);
  return { ...state, retry: () => setAttempt((n) => n + 1) };
}

const byPlate = <T extends { slug: string }>(a: T, b: T) =>
  (findEntry(a.slug)?.plate ?? Infinity) - (findEntry(b.slug)?.plate ?? Infinity) || a.slug.localeCompare(b.slug);

export function CollectorPage() {
  const handle = normalizeHandle(useParams().handle ?? '');
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'wishlist' ? 'wishlist' : 'inventory';
  usePageTitle(`@${handle}`);

  const { me } = useSession();
  const pub = usePublicCollection(handle);
  // The owner sees their own live lists, which update after each change.
  const isOwner = !!me && !!pub.loaded && me.did === pub.loaded.identity.did;
  const collection = isOwner && me.collection ? me.collection : pub.loaded?.collection;
  // Filters. "On my wishlist" and "In my inventory" are for a signed-in
  // visitor reading someone else's lists, once their own lists have loaded.
  const mine = !isOwner && pub.loaded ? me?.collection : undefined;
  const offered = offeredFilters(tab, mine);
  const show = readFilters(params.getAll('show'), offered);
  const extras = show.has('extras');
  const setShow = (next: Set<Filter>) =>
    setParams({ ...(tab === 'wishlist' && { tab }), show: offered.filter((f) => next.has(f)) }, { replace: true });

  if (pub.error) {
    return (
      <section className="prose">
        <h1 className="page-title" tabIndex={-1}>
          @{handle}
        </h1>
        <p className="body" role="alert">
          {pub.error}
        </p>
        <p>
          <button type="button" className="fg-btn fg-btn--quiet" onClick={pub.retry}>
            Try again
          </button>
        </p>
      </section>
    );
  }

  const owned = collection ? [...collection.inventory.values()].sort(byPlate) : [];
  const wanted = collection ? [...collection.wishlist.values()].sort(byPlate) : [];
  const copies = owned.reduce((n, item) => n + item.quantity, 0);
  const collected = collection ? guide.filter((e) => collection.inventory.has(e.slug)).length : 0;

  return (
    <section aria-labelledby="collector-title">
      <header className="collector__head">
        <h1 className="page-title" id="collector-title" tabIndex={-1}>
          @{handle}
        </h1>
        {collection && (
          <Ribbon>
            {collected} of {guide.length} collected
          </Ribbon>
        )}
      </header>

      <div className="tabs" role="tablist" aria-label="Lists">
        {(['inventory', 'wishlist'] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            id={`tab-${t}`}
            aria-selected={tab === t}
            aria-controls={`panel-${t}`}
            tabIndex={tab === t ? 0 : -1}
            className={tab === t ? 'fg-btn tabs__tab' : 'fg-btn fg-btn--quiet tabs__tab'}
            onClick={() => setParams(t === 'wishlist' ? { tab: t } : {}, { replace: true })}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
              const next = t === 'inventory' ? 'wishlist' : 'inventory';
              setParams(next === 'wishlist' ? { tab: next } : {}, { replace: true });
              document.getElementById(`tab-${next}`)?.focus();
            }}
          >
            {t === 'inventory' ? 'Inventory' : 'Wishlist'}
            {collection && ` · ${t === 'inventory' ? copies : wanted.length}`}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {!collection ? (
          <p className="body muted">Loading.</p>
        ) : tab === 'inventory' ? (
          <>
            {owned.length > 0 && <FilterMenu offered={offered} show={show} onChange={setShow} />}
            <LifeList
              entries={applyFilters(owned, show, mine)}
              empty={
                owned.length > 0
                  ? show.has('wanted')
                    ? extras
                      ? 'No spare copies of cards on your wishlist.'
                      : 'None of the cards on your wishlist.'
                    : isOwner
                      ? 'You have no spare copies. Cards you own more than one of appear here.'
                      : 'No spare copies recorded.'
                  : isOwner
                    ? 'Nothing in your inventory yet. Add cards from their pages.'
                    : 'No cards recorded.'
              }
              render={(e) => <OwnedRow key={e.slug} entry={e} isOwner={isOwner} spares={extras} />}
            />
          </>
        ) : (
          <>
            {wanted.length > 0 && <FilterMenu offered={offered} show={show} onChange={setShow} />}
            <LifeList
              entries={applyFilters(wanted, show, mine)}
              empty={
                wanted.length > 0
                  ? show.has('spare')
                    ? 'You have no spare copies of these cards.'
                    : 'You have none of these cards.'
                  : isOwner
                    ? 'Your wishlist is empty.'
                    : 'No cards wanted.'
              }
              render={(e) => <WantedRow key={e.slug} entry={e} isOwner={isOwner} />}
            />
          </>
        )}
      </div>
    </section>
  );
}

// A "Filter" button that opens a list of checkboxes, one per filter; each
// narrows the list. Closes on Escape or a click elsewhere. Hidden when the
// tab offers no filters.
function FilterMenu({ offered, show, onChange }: { offered: Filter[]; show: Set<Filter>; onChange: (next: Set<Filter>) => void }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (e: Event) => {
      const menu = ref.current;
      if (!menu?.open) return;
      if (e instanceof KeyboardEvent) {
        if (e.key !== 'Escape') return;
        menu.open = false;
        menu.querySelector('summary')?.focus();
      } else if (!menu.contains(e.target as Node)) {
        menu.open = false;
      }
    };
    document.addEventListener('click', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('click', close);
      document.removeEventListener('keydown', close);
    };
  }, []);
  if (offered.length === 0) return null;
  const toggle = (f: Filter) => {
    const next = new Set(show);
    if (!next.delete(f)) next.add(f);
    onChange(next);
  };
  return (
    <details className="filter-menu" ref={ref}>
      <summary className="fg-btn fg-btn--quiet filter-menu__button">
        Filter{show.size > 0 && ` · ${show.size}`}
      </summary>
      <fieldset className="filter-menu__panel">
        <legend className="visually-hidden">Show only</legend>
        {offered.map((f) => (
          <label key={f} className="label-large filter-menu__option">
            <input type="checkbox" checked={show.has(f)} onChange={() => toggle(f)} />
            {filterLabel[f]}
          </label>
        ))}
        {show.size > 0 && (
          <button type="button" className="fg-btn fg-btn--text label" onClick={() => onChange(new Set())}>
            Clear
          </button>
        )}
      </fieldset>
    </details>
  );
}

function LifeList<T>({ entries, empty, render }: { entries: T[]; empty: string; render: (e: T) => React.ReactNode }) {
  if (entries.length === 0) return <p className="body muted">{empty}</p>;
  return <ul className="life-list">{entries.map(render)}</ul>;
}

// Plate number and name, or "Unknown card" for a slug the guide doesn't have.
function CardName({ slug }: { slug: string }) {
  const back = useBackToHere();
  const entry = findEntry(slug);
  if (!entry) {
    return (
      <>
        <span className="serial life-list__plate">—</span>
        <span className="life-list__name">
          <span className="plate-title">Unknown card</span> <span className="data-small muted">{slug}</span>
        </span>
      </>
    );
  }
  return (
    <>
      <span className="serial life-list__plate">{plateNo(entry.plate)}</span>
      <span className="life-list__name">
        <Link className="plate-title" to={cardPath(slug)} state={back}>
          {entry.name}
        </Link>
      </span>
    </>
  );
}

function useRowAction() {
  const { write } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const run = async (action: Parameters<typeof write>[0]) => {
    setBusy(true);
    setError(undefined);
    try {
      await write(action);
    } catch (e) {
      setError(saveErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run };
}

// In the Extras view the count is the spares: every copy after the first.
function OwnedRow({ entry, isOwner, spares }: { entry: Owned; isOwner: boolean; spares: boolean }) {
  const back = useBackToHere();
  const { busy, error, run } = useRowAction();
  const name = findEntry(entry.slug)?.name ?? 'this unknown card';
  return (
    <li className="life-list__row">
      <CardName slug={entry.slug} />
      {spares ? (
        <span className="serial life-list__count" aria-label={`${entry.quantity - 1} spare`}>
          × {entry.quantity - 1} spare
        </span>
      ) : (
        <span className="serial life-list__count" aria-label={`${entry.quantity} ${entry.quantity === 1 ? 'copy' : 'copies'}`}>
          × {entry.quantity}
        </span>
      )}
      {entry.note && <p className="body-small life-list__note">{entry.note}</p>}
      {isOwner && (
        <div className="life-list__actions">
          {findEntry(entry.slug) && (
            <Link className="fg-btn fg-btn--text" to={cardPath(entry.slug)} state={back}>
              Edit
            </Link>
          )}
          <RemoveButton what={`${name} from your inventory`} disabled={busy} onRemove={() => run((c) => removeOwned(c, entry.slug))} />
        </div>
      )}
      {error && (
        <p className="body-small field__error life-list__note" role="alert">
          {error}
        </p>
      )}
    </li>
  );
}

function WantedRow({ entry, isOwner }: { entry: Wanted; isOwner: boolean }) {
  const back = useBackToHere();
  const { busy, error, run } = useRowAction();
  const known = findEntry(entry.slug);
  return (
    <li className="life-list__row">
      <CardName slug={entry.slug} />
      <span className="life-list__count" />
      {entry.note && <p className="body-small life-list__note">{entry.note}</p>}
      {isOwner && (
        <div className="life-list__actions">
          {known && (
            // Opens the card's Got it form; nothing is saved until Save.
            <Link className="fg-btn fg-btn--quiet" to={`${cardPath(entry.slug)}?gotit`} state={back}>
              Got it
            </Link>
          )}
          <RemoveButton
            what={`${known?.name ?? 'this unknown card'} from your wishlist`}
            disabled={busy}
            onRemove={() => run((c) => removeWanted(c, entry.slug))}
          />
        </div>
      )}
      {error && (
        <p className="body-small field__error life-list__note" role="alert">
          {error}
        </p>
      )}
    </li>
  );
}
