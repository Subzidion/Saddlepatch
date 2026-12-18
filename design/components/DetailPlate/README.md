# DetailPlate

The top of every card's page: the same specimen plate as the grid, opened up to full width so the card can be seen properly.

**Anatomy**
- The plate frame, as in `SpecimenPlate`: `paper-plate`, 2px ink border, 1px `rule` hairline frame 6px inside, square corners, no shadow. Up to 880px wide, `space-6` padding.
- A running head, like the top of a field-guide page: `PLATE 012` left, the family in italic (`specimen-name` at 15px) centred, the card's place in the guide (`0012 / 0140`, `data-small`) right.
- The card photo (its front) on a `sound` mat, with no caption. Photo straight, unfiltered, ID-1 ratio with real-card corners.
- The round status `Stamp` at 104px, overlapping the lower-right corner of the photo.
- The common name in `page-title` (44px slab) and the italic specimen line.
- A data row under a `rule` hairline: five `label` / `serial` pairs, always in this order: Series, Fare, Issued, Retired, Abundance (punch holes). Leave a value as "—" rather than dropping the column.

**Rules**
- One per page, always first. `FieldNotes` follows directly below, then a "Similar species" row of small `SpecimenPlate`s.
- Values are one word or a short date; anything longer goes in `FieldNotes`.
- Below 640px: the title drops to 32px and the data row wraps into two columns.
- Never show a real card's full printed serial number: crop or blur it in the photo.
- The consumer provides: plate number, family name, guide position, photo URL with alt text, names, the five data values, status.
