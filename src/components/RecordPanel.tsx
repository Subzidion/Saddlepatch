import { useId, useState, type FormEvent } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import type { Client } from '@atproto/lex';
import type { Owned, Wanted } from '../atproto/records';
import { useSession } from '../atproto/session';
import { saveErrorMessage, useDraft } from '../atproto/ui';
import { addOwned, addWanted, gotIt, removeOwned, removeWanted, saveOwned, saveWanted } from '../atproto/writes';
import { NoteField } from './NoteField';
import { RemoveButton } from './RemoveButton';

// Nothing is written until the user presses Save: "I have this", "I want
// this" and "Got it" only open a form. After a save, a status line says what
// changed.
type Mode = 'idle' | 'have' | 'want' | 'gotIt';

const copies = (n: number) => `${n} ${n === 1 ? 'copy' : 'copies'}`;

// Runs one save at a time and keeps its error. Inputs live in the caller, so
// a failed save keeps them and the same button retries.
function useSave() {
  const { write } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  async function run(action: (client: Client) => Promise<unknown>, onDone?: () => void) {
    setBusy(true);
    setError(undefined);
    try {
      await write(async (c) => void (await action(c)));
      onDone?.();
    } catch (e) {
      setError(saveErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, run };
}

function SaveError({ error }: { error?: string }) {
  if (!error) return null;
  return (
    <p className="body-small field__error" role="alert">
      {error}
    </p>
  );
}

// A whole number within [min, max], or an error message.
function parseCount(value: string, min: number, max: number): number | string {
  const n = Number(value);
  if (value.trim() === '' || !Number.isInteger(n) || n < min || n > max) {
    return `Enter a whole number from ${min} to ${max}.`;
  }
  return n;
}

function CountField({
  label,
  value,
  onChange,
  error,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  hint?: string;
}) {
  const id = useId();
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ');
  return (
    <div className="field field--quantity">
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className="field__input serial"
        type="number"
        inputMode="numeric"
        min={1}
        max={999}
        step={1}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={described || undefined}
      />
      {hint && (
        <p className="data-small field__hint" id={`${id}-hint`} aria-live="polite">
          {hint}
        </p>
      )}
      {error && (
        <p className="body-small field__error" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

// The signed-in user's inventory and wishlist entries for one card.
export function RecordPanel({ slug, name, onCollected }: { slug: string; name: string; onCollected: () => void }) {
  const { status, me, reload } = useSession();
  const { pathname } = useLocation();
  // The collector page's "Got it" links here with ?gotit to open the form.
  const [params] = useSearchParams();
  const [mode, setMode] = useState<Mode>(params.has('gotit') ? 'gotIt' : 'idle');
  const [notice, setNotice] = useState<string>();
  if (status === 'loading') return null;

  if (status === 'signedOut' || !me) {
    return (
      <section className="record-panel" aria-label="Your collection">
        <p className="body-small">
          <Link to={`/signin?return=${encodeURIComponent(pathname)}`}>Sign in</Link> to record this card in your
          inventory or wishlist.
        </p>
      </section>
    );
  }

  if (!me.collection) {
    return (
      <section className="record-panel" aria-label="Your collection">
        {me.loadError ? (
          <p className="body-small field__error" role="alert">
            {me.loadError}{' '}
            <button type="button" className="fg-btn fg-btn--text" onClick={() => void reload()}>
              Try again
            </button>
          </p>
        ) : (
          <p className="body-small muted">Loading your lists.</p>
        )}
      </section>
    );
  }

  const owned = me.collection.inventory.get(slug);
  const wanted = me.collection.wishlist.get(slug);
  const gotItOpen = mode === 'gotIt' && !!wanted;
  // Starting an action clears the last status line.
  const open = (m: Mode) => {
    setNotice(undefined);
    setMode(m);
  };
  const done = (message: string, collected = false) => {
    setMode('idle');
    setNotice(message);
    if (collected) onCollected();
  };

  return (
    <section className="record-panel" aria-labelledby="record-panel-title">
      <h2 className="label-large" id="record-panel-title">
        Your collection
      </h2>
      <p className="body-small record-panel__notice" role="status">
        {notice}
      </p>

      {/* Inventory */}
      {owned ? (
        gotItOpen ? (
          <InventorySummary owned={owned} />
        ) : (
          <InventoryForm
            key={`inventory-${owned.cid}`}
            owned={owned}
            name={name}
            onSaved={(n) => done(`Saved. You have ${copies(n)}.`)}
            onRemoved={() => done('Removed from your inventory.')}
            onEdit={() => setNotice(undefined)}
          />
        )
      ) : mode === 'have' ? (
        <NewInventoryForm slug={slug} onSaved={() => done('Added to your inventory.', true)} onCancel={() => open('idle')} />
      ) : null}

      {/* Wishlist */}
      {wanted ? (
        gotItOpen ? (
          <GotItForm
            wanted={wanted}
            owned={owned}
            name={name}
            onSaved={(n) => done(`Moved from your wishlist. You now have ${copies(n)}.`, true)}
            onCancel={() => open('idle')}
          />
        ) : (
          <WishlistForm
            key={`wishlist-${wanted.cid}`}
            wanted={wanted}
            name={name}
            primary={!owned}
            onGotIt={() => open('gotIt')}
            onSaved={() => done('Wishlist note saved.')}
            onRemoved={() => done('Removed from your wishlist.')}
          />
        )
      ) : mode === 'want' ? (
        <NewWishlistForm slug={slug} onSaved={() => done('Added to your wishlist.')} onCancel={() => open('idle')} />
      ) : null}

      {mode === 'idle' && !owned && !wanted && (
        <div className="record-panel__part">
          <p className="body-small muted">Not in your collection.</p>
          <div className="actions">
            <button type="button" className="fg-btn" onClick={() => open('have')}>
              I have this
            </button>
            <button type="button" className="fg-btn fg-btn--quiet" onClick={() => open('want')}>
              I want this
            </button>
          </div>
        </div>
      )}
      {mode === 'idle' && owned && !wanted && (
        <div className="record-panel__part">
          <button type="button" className="fg-btn fg-btn--text" onClick={() => open('want')}>
            Add to wishlist too
          </button>
        </div>
      )}
    </section>
  );
}

function CancelButton({ onCancel, disabled }: { onCancel: () => void; disabled: boolean }) {
  return (
    <button type="button" className="fg-btn fg-btn--text" onClick={onCancel} disabled={disabled}>
      Cancel
    </button>
  );
}

// Read-only, while the Got it form below is open: the count it adds to.
function InventorySummary({ owned }: { owned: Owned }) {
  return (
    <div className="record-panel__part">
      <p className="label">In your inventory</p>
      <p className="serial record-panel__count">× {owned.quantity}</p>
      {owned.note && <p className="body-small">{owned.note}</p>}
    </div>
  );
}

function NewInventoryForm({ slug, onSaved, onCancel }: { slug: string; onSaved: () => void; onCancel: () => void }) {
  const [quantity, setQuantity, clearQuantity] = useDraft(`inventory:${slug}:quantity`, '1');
  const [note, setNote, clearNote] = useDraft(`inventory:${slug}:note`, '');
  const [quantityError, setQuantityError] = useState<string>();
  const { busy, error, run } = useSave();
  const clear = () => {
    clearQuantity();
    clearNote();
  };

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const n = parseCount(quantity, 1, 999);
    if (typeof n === 'string') return setQuantityError(n);
    setQuantityError(undefined);
    void run(
      (c) => addOwned(c, slug, n, note),
      () => {
        clear();
        onSaved();
      },
    );
  }

  return (
    <form className="record-panel__part" onSubmit={onSubmit} noValidate aria-label="Add to your inventory">
      <p className="label">Add to your inventory</p>
      <CountField label="Copies" value={quantity} onChange={setQuantity} error={quantityError} />
      <NoteField value={note} onChange={setNote} />
      <div className="actions">
        <button type="submit" className="fg-btn" disabled={busy}>
          {busy ? 'Saving' : 'Save'}
        </button>
        <CancelButton
          disabled={busy}
          onCancel={() => {
            clear();
            onCancel();
          }}
        />
      </div>
      <SaveError error={error} />
    </form>
  );
}

function InventoryForm({
  owned,
  name,
  onSaved,
  onRemoved,
  onEdit,
}: {
  owned: Owned;
  name: string;
  onSaved: (quantity: number) => void;
  onRemoved: () => void;
  onEdit: () => void;
}) {
  const [quantity, setQuantity, clearQuantity] = useDraft(`inventory:${owned.slug}:quantity`, String(owned.quantity));
  const [note, setNote, clearNote] = useDraft(`inventory:${owned.slug}:note`, owned.note ?? '');
  const [quantityError, setQuantityError] = useState<string>();
  const { busy, error, run } = useSave();
  const clear = () => {
    clearQuantity();
    clearNote();
  };

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const n = parseCount(quantity, 1, 999);
    if (typeof n === 'string') return setQuantityError(n);
    setQuantityError(undefined);
    void run(
      (c) => saveOwned(c, owned, n, note),
      () => {
        clear();
        onSaved(n);
      },
    );
  }

  return (
    <form className="record-panel__part" onSubmit={onSubmit} noValidate aria-label="Inventory">
      <p className="label">In your inventory</p>
      <CountField
        label="Copies"
        value={quantity}
        onChange={(v) => {
          onEdit();
          setQuantity(v);
        }}
        error={quantityError}
      />
      <NoteField
        value={note}
        onChange={(v) => {
          onEdit();
          setNote(v);
        }}
      />
      <div className="actions">
        <button type="submit" className="fg-btn" disabled={busy}>
          {busy ? 'Saving' : 'Save'}
        </button>
        <RemoveButton
          what={`${name} from your inventory`}
          disabled={busy}
          onRemove={() =>
            void run(
              (c) => removeOwned(c, owned.slug),
              () => {
                clear();
                onRemoved();
              },
            )
          }
        />
      </div>
      <SaveError error={error} />
    </form>
  );
}

// Got it: moves the card from the wishlist to the inventory. When the card is
// already owned, the form asks how many copies were gained and shows the new
// total; the inventory note is kept.
function GotItForm({
  wanted,
  owned,
  name,
  onSaved,
  onCancel,
}: {
  wanted: Wanted;
  owned?: Owned;
  name: string;
  onSaved: (quantity: number) => void;
  onCancel: () => void;
}) {
  const have = owned?.quantity ?? 0;
  const max = 999 - have;
  const [gained, setGained, clearGained] = useDraft(`gotit:${wanted.slug}:gained`, '1');
  const [note, setNote, clearNote] = useDraft(`gotit:${wanted.slug}:note`, '');
  const [gainedError, setGainedError] = useState<string>();
  const { busy, error, run } = useSave();
  const clear = () => {
    clearGained();
    clearNote();
  };

  const n = Number(gained);
  const total = Number.isInteger(n) && n >= 1 ? have + n : undefined;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const count = parseCount(gained, 1, Math.max(max, 1));
    if (typeof count === 'string') return setGainedError(count);
    setGainedError(undefined);
    let saved = have + count;
    void run(
      async (c) => {
        saved = await gotIt(c, wanted.slug, count, note);
      },
      () => {
        clear();
        onSaved(saved);
      },
    );
  }

  return (
    <form className="record-panel__part record-panel__part--gotit" onSubmit={onSubmit} noValidate aria-label="Move to inventory">
      <p className="label">Move to inventory</p>
      <p className="body-small">
        {owned
          ? `You have ${copies(have)}. Saving takes ${name} off your wishlist and adds the new copies to your inventory. Your inventory note is kept.`
          : `Saving takes ${name} off your wishlist and adds it to your inventory.`}
      </p>
      {owned ? (
        <CountField
          label="Copies gained"
          value={gained}
          onChange={setGained}
          error={gainedError}
          hint={total !== undefined ? `${have} + ${n} = ${copies(total)} after saving` : undefined}
        />
      ) : (
        <>
          <CountField label="Copies" value={gained} onChange={setGained} error={gainedError} />
          <NoteField value={note} onChange={setNote} />
        </>
      )}
      <div className="actions">
        <button type="submit" className="fg-btn" disabled={busy || max < 1}>
          {busy ? 'Saving' : 'Save'}
        </button>
        <CancelButton
          disabled={busy}
          onCancel={() => {
            clear();
            onCancel();
          }}
        />
      </div>
      <SaveError error={error} />
    </form>
  );
}

function NewWishlistForm({ slug, onSaved, onCancel }: { slug: string; onSaved: () => void; onCancel: () => void }) {
  const [note, setNote, clearNote] = useDraft(`wishlist:${slug}:note`, '');
  const { busy, error, run } = useSave();
  return (
    <form
      className="record-panel__part"
      aria-label="Add to your wishlist"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void run(
          (c) => addWanted(c, slug, note),
          () => {
            clearNote();
            onSaved();
          },
        );
      }}
    >
      <p className="label">Add to your wishlist</p>
      <NoteField value={note} onChange={setNote} />
      <div className="actions">
        <button type="submit" className="fg-btn" disabled={busy}>
          {busy ? 'Saving' : 'Save'}
        </button>
        <CancelButton
          disabled={busy}
          onCancel={() => {
            clearNote();
            onCancel();
          }}
        />
      </div>
      <SaveError error={error} />
    </form>
  );
}

function WishlistForm({
  wanted,
  name,
  primary,
  onGotIt,
  onSaved,
  onRemoved,
}: {
  wanted: Wanted;
  name: string;
  primary: boolean;
  onGotIt: () => void;
  onSaved: () => void;
  onRemoved: () => void;
}) {
  const [note, setNote, clearNote] = useDraft(`wishlist:${wanted.slug}:note`, wanted.note ?? '');
  const { busy, error, run } = useSave();
  const dirty = note !== (wanted.note ?? '');

  return (
    <form
      className="record-panel__part"
      aria-label="Wishlist"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void run(
          (c) => saveWanted(c, wanted, note),
          () => {
            clearNote();
            onSaved();
          },
        );
      }}
    >
      <p className="label">On your wishlist</p>
      <NoteField value={note} onChange={setNote} />
      <div className="actions">
        <button type="button" className={primary ? 'fg-btn' : 'fg-btn fg-btn--quiet'} disabled={busy} onClick={onGotIt}>
          Got it
        </button>
        {dirty && (
          <button type="submit" className="fg-btn fg-btn--quiet" disabled={busy}>
            Save note
          </button>
        )}
        <RemoveButton
          label="Remove from wishlist"
          what={`${name} from your wishlist`}
          disabled={busy}
          onRemove={() =>
            void run(
              (c) => removeWanted(c, wanted.slug),
              () => {
                clearNote();
                onRemoved();
              },
            )
          }
        />
      </div>
      <SaveError error={error} />
    </form>
  );
}
