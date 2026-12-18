# SpecimenPlate

One card in the collection, shown the way a field guide shows one bird: a numbered plate with the photo on a teal mat, the common name, the "Latin" line, and how rare it is.

**Anatomy, top to bottom**
- `PLATE` label + plate number (`serial`). Plate numbers are permanent: never renumber when cards are added.
- The card photo on a `sound` mat, at the ID-1 ratio (85.6 × 54) with real-card corners. Photo straight, never rotated or filtered.
- Common name (`plate-title`), then the specimen line (`specimen-name`, italic).
- Footer, above a `rule` hairline: abundance as four punch holes (1 = common … 4 = accidental) and the years in circulation.
- A round status `Stamp` (84px) straddling the lower-right corner of the photo and mat. Its `paper-plate` disc keeps it legible over any card colour. Exactly one per plate.

**States**
- Collected: real photo, ferry SIGHTED stamp with the date.
- Wanted: `fog` empty slot with a dashed inner outline reading NOT YET SIGHTED; harbor WANTED stamp with the plate number. No placeholder art, no silhouette of the card.
- Duplicate: ink FOR TRADE stamp with the count.

**Rules**
- 2px ink border, inner `rule` hairline frame 6px in, no shadow. Square corners.
- Hover: the inner frame turns `ink` and the title underlines. Focus: a 3px harbor ring. Nothing moves.
- Grid: 3 columns at ≥ 1024px, 2 at ≥ 640px, 1 below; `space-5` gutters, `space-6` between rows. Never mix plate sizes in one grid.
- The consumer provides: photo URL + alt text ("The 2009 Standard Adult card, blue with a white orca"), plate number, names, abundance 1–4, years, status.
