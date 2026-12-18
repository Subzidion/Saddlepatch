# Stamp

A round sighting stamp, like an entry stamp in a passport, that records one card's status: the collection-tracker part of the guide.

- **Sighted** (collected) in `ferry`: "SIGHTED · PUGET SOUND" around the ring, the date it was added in the middle. The main reward of the site: when someone marks a card collected, the stamp presses in once (`fg-stamp--press`, 260ms, scales from 1.35 to 1). With reduced motion it simply appears.
- **Wanted** in `harbor`, dashed outer ring: "WANTED · NOT YET SIGHTED" around, the plate number in the middle.
- **For trade** in `ink`: "FOR TRADE · DUPLICATE" around, the count in the middle.

Construction: one inline SVG, 100×100 viewBox. A `paper-plate` disc with a 2.5px ring in the stamp colour, a 1px inner ring at r=30, ring text on a circle path of r=36 in the `label` face (uppercase, `textLength` 224 so it closes the circle evenly), centre text in `mono`. Each stamp's path needs a unique id on the page. Give the wrapper `role="img"` and an `aria-label` ("Collected 14 March 2024").

Rules: upright, never rotated. Clean edges: no grunge, no distress texture, no blur. 104px by default, 84px on plates. One stamp per plate or record. Stamps never become buttons; the action that changes status is a `Button`.
