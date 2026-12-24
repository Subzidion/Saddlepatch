# SpecimenPlate

One card in the collection, shown the way an old catalogue shows one item: a numbered plate with the photo on a teal mat, the card's name, and how rare it is.

**Anatomy, top to bottom**
- `CARD` label + plate number (`serial`), at least three digits. Plates are numbered by launch date, starting at 001; a newly found card is slotted in and later plates renumbered.
- The card photo on a `sound` mat, at the ID-1 ratio (85.6 × 54) with real-card corners. Photo straight, never rotated or filtered.
- The card's name (`plate-title`).
- Footer, above a `rule` hairline: rarity as six punch holes, more filled = rarer (1 = abundant … 6 = unobtanium) and the years in circulation.
- Round status `Stamp`s (84px) straddling the lower-right corner of the photo and mat. Their `paper-plate` discs keep them legible over any card colour. One per record: a card both collected and wanted shows both, wanted to the left.

**States**
- Collected: ferry COLLECTED stamp with the plate number; with several copies, the count under it and up to two plain discs stacked behind.
- Wanted: harbor WANTED stamp with the plate number.
- No photo yet: `fog` empty slot with a dashed inner outline reading PHOTO TO COME. No placeholder art, no silhouette of the card.
- Duplicate: ink FOR TRADE stamp with the count.

**Rules**
- 2px ink border, inner `rule` hairline frame 6px in, no shadow. Square corners.
- Hover: the inner frame turns `ink` and the title underlines. Focus: a 3px harbor ring. Nothing moves.
- Grid: 3 columns at ≥ 1024px, 2 at ≥ 640px, 1 below; `space-5` gutters, `space-6` between rows. Never mix plate sizes in one grid.
- The consumer provides: photo URL + alt text ("The 2009 Standard Adult card, blue with a white orca"), plate number, name, rarity 1–6, years, statuses.
