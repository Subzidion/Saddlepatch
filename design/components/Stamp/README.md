# Stamp

A round collection stamp, like an entry stamp in a passport, that records one card's status: the collection-tracker part of the site.

- **Collected** in `ferry`: "COLLECTED · PUGET SOUND" around the ring (the region comes from the card data's `system`), the plate number in the middle, and "× 3" under it when there are several copies. Several copies also stack up to two plain discs behind it, each 6px up and left. The main reward of the site: when someone marks a card collected, the stamp presses in once (`fg-stamp--press`, 260ms, scales from 1.35 to 1). With reduced motion it simply appears.
- **Wanted** in `harbor`, dashed outer ring: "WANTED" repeated around, the plate number in the middle.
- **For trade** in `ink`: "FOR TRADE · DUPLICATE" around, the count in the middle.

Construction: one inline SVG, 100×100 viewBox. A `paper-plate` disc with a 2.5px ring in the stamp colour, a 1px inner ring at r=30, ring text on a circle path of r=36 in the `label` face (uppercase, `textLength` 224 so it closes the circle evenly), centre text in `mono`. Each stamp's path needs a unique id on the page. Give the wrapper `role="img"` and an `aria-label` ("Collected, 3 copies").

Rules: upright, never rotated. Clean edges: no grunge, no distress texture, no blur. 104px by default, 84px on plates. One stamp per record: a card both collected and wanted shows both, side by side. Stamps never become buttons; the action that changes status is a `Button`.
