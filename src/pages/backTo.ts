import { useLocation, useParams } from 'react-router';
import { useSession } from '../atproto/session';
import { normalizeHandle } from '../atproto/identity';

// Where a card page was opened from, carried in the history entry's state so
// the card page can offer a way back. Only collector pages set it.
export type BackTo = { path: string; label: string };

// State for links from a collector page to a card.
export function useBackToHere(): { backTo: BackTo } {
  const { pathname, search } = useLocation();
  const handle = normalizeHandle(useParams().handle ?? '');
  const { me } = useSession();
  const label = me?.handle === handle ? 'Back to your collection' : `Back to @${handle}`;
  return { backTo: { path: pathname + search, label } };
}

// Read on the card page. Anything that isn't a collector path is ignored.
export function backToFrom(state: unknown): BackTo | undefined {
  const b = (state as { backTo?: Partial<BackTo> } | null)?.backTo;
  if (typeof b?.path !== 'string' || typeof b.label !== 'string' || !b.path.startsWith('/u/')) return undefined;
  return { path: b.path, label: b.label };
}
