import type { GuideEntry } from '../../guide/validate';

// The card photo: a straight, unfiltered scan of the card's face (design
// README §2, §6). Cards without a scan get the empty slot: fog fill, dashed
// outline, no art.
export function CardPhoto({ entry, eager = false }: { entry: GuideEntry; eager?: boolean }) {
  if (entry.photo && entry.photoAlt) {
    return (
      <img
        className="fg-photo"
        src={import.meta.env.BASE_URL + entry.photo.slice(1)}
        alt={entry.photoAlt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
      />
    );
  }
  return (
    <div className="fg-photo fg-photo--empty" role="img" aria-label="No photo yet">
      Photo to come
    </div>
  );
}
