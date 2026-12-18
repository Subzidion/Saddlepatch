# Fare Card Field Guide

*Working title. Rename freely; keep the idea.*

A collector's site for Puget Sound ORCA transit cards, designed as **a naturalist's field guide to transit cards.** Every card is a specimen: it gets a numbered plate, a common name, a mock-Latin name, field marks, a range and a season. The data is set like an old printed form (condensed labels over typed values), and finding a card earns a round sighting stamp, like an entry in a passport.

If a design decision is unclear, ask: *would this look right printed in a 1960s field guide?* If not, it doesn't belong.

> This is an unofficial fan site. Never use the official ORCA logo, agency logos or the agencies' brand colours as the site's own identity. The cards appear only in photos, as the specimens.

---

## 1. The idea, in three borrowed sources

| Source | What we take | What we leave |
| --- | --- | --- |
| **Bird field guide** | Numbered plates on a coloured mat; common name + italic "Latin" name; fixed entry headings (field marks, range, season, similar species); abundance ratings; families as sections; the confident teal cover ground | Painted animals (we use real photos of cards); dense small print |
| **Old tickets and passports** | Only the typography of a printed form: condensed uppercase labels over mono values; numbers like `0012 / 0140`; round entry stamps | Ticket shapes: stubs, tear lines, notches, barcodes, big airport-style codes |
| **Collectible tracker** | Status per card (collected / wanted / for trade) shown as round sighting stamps like passport entries, progress counts, the small reward of marking one found | Gamified badges, streaks, confetti, points |

## 2. Principles

1. **Printed, not rendered.** Flat ink colours, square corners, ink borders and hairline rules. Everything sits flat on the page: no drop shadows of any kind, so nothing glows, blurs, floats or 'pops'.
2. **The photo is the specimen.** Real card photos are shown straight, unfiltered, at true proportions, on a teal mat. All the charm lives in the frame around them, never in effects on them.
3. **One system, everywhere.** Four inks, four typefaces with fixed jobs, one border style, one frame style. Consistency is what makes it look clean.
4. **Crisp, not distressed.** A faint paper grain is the only texture (one exception: the home cover's saddle-patch pattern, §5). No grunge, scratches, coffee stains or torn edges.
5. **Calm naturalist voice.** Observed, specific and dry. The fun comes from treating transit cards with the seriousness of ornithology.

## 3. Colour

Four inks on three paper stocks, plus two supporting colours. Proportion on a typical page: roughly 70% paper, 15% sound teal, 10% ink, 5% for ferry, gold and harbor together.

| Token | Hex | Role |
| --- | --- | --- |
| `paper` | #f3ead8 | Page background (paper stock) |
| `paper-plate` | #fbf7ee | Plates and field notes: anything that sits on the page |
| `paper-stub` | #e6d9bd | Header band, alternate rows, quiet-button hover |
| `ink` | #1e2a32 | Text, borders, every shadow |
| `ink-muted` | #5b5a52 | Captions and metadata on paper stocks or fog |
| `rule` | #b3a283 | Decorative hairlines and perforations only |
| `sound` | #8fb5b4 | The field-guide teal: hero ground, plate mats, section bands |
| `harbor` | #2c5866 | Primary buttons, links, focus rings |
| `ferry` | #b13f2c | Stamp ink, the logo's offset shadow |
| `gold` | #e2a43a | Ribbons, counts, "new" |
| `fog` | #d4d8d1 | Empty slots for cards not yet collected |

Rules: text on `sound` and `gold` is always `ink`. `ferry` as text only on `paper` or `paper-plate`. `rule` never carries meaning by itself. No gradients, no tints made with opacity, no colours outside this list. Each token's note in Colors gives its contrast ratios.

## 4. Type

Four families, each with exactly one job. Load them from Google Fonts.

- **Zilla Slab** (`display`): names and titles. The slab serif of an old field-guide cover. Weights 600–700 only.
- **Libre Caslon Text** (`serif`): running text and the italic specimen line. The book's body face.
- **Barlow Condensed** (`label`): the printed form. Every label, button, nav item and stamp. Always uppercase, tracked 0.08–0.14em.
- **DM Mono** (`mono`): anything filled in: dates, plate numbers, counts.

The typical pairing, used everywhere: a small `label` (SERIES) with a `serial` value under it (Gen 1). Size contrast does the hierarchy: the scale jumps from 13px labels to 44–72px titles with little in between. Never use the slab for body text or the condensed face for sentences.

## 5. Shape language

- **Borders:** 2px `ink` outer border on every panel; a 1px `rule` hairline frame 6px inside plates.
- **No shadows on panels or buttons.** Depth comes from the 2px ink border and the inner hairline frame. Photos get only `shadow-card`, a 2px hairline beneath like a card lying on paper. Hover states change a line or a fill, never lift.
- **Corners:** square everywhere except card photos (true card corners, `radius-card`).
- **Printed-form details:** a small uppercase `label` over a mono value, everywhere data appears; position numbers like `0012 / 0140`.
- **Field-guide devices:** plate numbers; teal mats behind photos; notched ribbons; double rules above and below entries; punch-hole abundance meters (● ○ ○ ○ common → ● ● ● ● accidental).
- **Stamps:** round sighting stamps, like a passport entry: a 2.5px ring, a hairline inner ring, status text running around the edge in the label face, the date or count in mono in the middle. Upright, on a `paper-plate` disc so they stay legible over any photo.
- **Texture:** the `fg-grain` noise over paper surfaces at about 6% strength. Nothing else, with one exception:
- **Saddle-patch pattern (home cover only):** the grey markings behind an orca's dorsal fin, as scattered flat shapes in `fog` and `paper-plate` on the `sound` ground. Generated from a fixed seed, so it is identical on every visit. Flat fills only: no gradients, outlines, opacity or animation. The crest sits on a clear `sound` panel so the pattern never runs behind text. This is geometry, not illustration (§7), and it appears nowhere else.

## 6. Photography (your real cards)

Consistency matters more than quality. Shoot every card the same way:

- Scan or photograph flat, straight on, on a plain neutral background; crop tight to the card edge and cut out (transparent PNG or WebP), so the site supplies the mat.
- Same white balance and exposure for all cards; no filters, vignettes or tilt.
- One photo per card, of its face. 1200px wide minimum, served at 2x.
- Cover or blur printed serial numbers and anything personal (names on reduced-fare cards).
- Alt text describes the card like a field mark: "The Standard Adult card: deep blue face, white orca mark at upper left."

## 7. Illustration (the bird-guide part)

The painterly natural-history style belongs to the **frame**, not the cards: a few hand-drawn regional motifs (an orca, a ferry, a gull, a Douglas fir, a light-rail train, Mount Rainier) in the style of field-guide plates, used on the home cover, section openers and empty states.

- Commission them or draw them; don't have a coding agent "make" them in SVG, and don't copy the bird book's paintings. Until you have them, leave the space as flat `sound` panels; the system works without them.
- Muted, naturalistic colour; cut-out on transparent; never cartoon, never stock clip-art, never emoji.
- At most one illustration per screen.

## 8. Pages

- **Home = the guide's cover.** A full-width `sound` ground with paper grain and the saddle-patch pattern (§5); the site name in `hero` slab with a ferry offset shadow (3px 3px, like misregistered print); one line of subtitle in italic; a gold ribbon with the progress count; one primary button ("Open the guide"). One illustration if you have it.
- **Collection index = the plates.** Families as sections (by generation, fare type or agency), each opening with a `section` heading, a `sound` ribbon and a one-line italic description, then a grid of `SpecimenPlate`s. Filters as a row of quiet buttons: All · Collected · Wanted · For trade.
- **Card page = an opened plate.** `DetailPlate` (the card photo, names, the data row, the stamp), then `FieldNotes`, then a "Similar species" row of small plates.
- **Progress = the life list.** Like the checklist at the back of a bird guide: one compact row per card in plate order (plate number, common name, a small stamp or an empty circle), under the gold ribbon count. This is the tracker's at-a-glance view.

Layout: 1200px max content width, a 12-column grid, generous `space-7`/`space-8` margins. Left-aligned text; the only centred element is the home cover crest.

## 9. Voice

Naturalist, dry, specific. Title case for names, sentence case for everything else, uppercase only for labels.

- Yes: "Not yet sighted." "Common from 2009." "Similar species: Youth (plate 031)." "112 of 140 sighted."
- No: "Oops! Nothing here yet 😢", "Start your journey!", "Unlock this card", exclamation marks.
- Mock-Latin names are an optional joke: keep one genus for the whole guide (e.g. *Orcinus transitus*) and vary only the last word by variant. Write them yourself; don't let the agent invent new ones.

## 10. Motion

Almost none. Hover changes a line or a fill instantly (plate frame turns ink and the title underlines; buttons darken). Marking a card collected presses the stamp in once (260ms). Page loads have no animation. Respect `prefers-reduced-motion`: the stamp just appears.

## 11. Never

Rounded-everything cards · drop shadows of any kind, including solid offset 'neo-brutalist' shadows and hover lifts · gradients of any kind · glassmorphism · Inter, Roboto, Poppins or system-ui as the visible face · emoji · generic icon sets (Lucide, Heroicons, Font Awesome) · centred hero with two buttons · three feature cards in a row · purple · dark mode as the default · grunge textures · rotated photos · filters on photos · the official ORCA or agency logos as branding · ticket shapes (stubs, tear lines, barcodes) · invented facts about cards.

## 12. Brief for your AI agent

Paste this at the start of any build session, with a link to or copy of this README and `tokens.json`:

```
You are building an unofficial collector's site for Puget Sound ORCA transit cards.
Follow the design system in README.md and tokens.json exactly.

Concept: a naturalist's field guide to transit cards. Each card is a specimen
(numbered plate, common name, italic mock-Latin name, field marks, range,
season, abundance). Data is set like a printed form (condensed uppercase labels
over mono values). Finding a card earns a round sighting stamp.

Hard rules:
- Use only the colour tokens. Text on sound/gold is ink. No gradients, no opacity tints.
- Fonts: Zilla Slab (titles), Libre Caslon Text (body + italic), Barlow Condensed
  (all labels/buttons, uppercase), DM Mono (values). Nothing else visible.
- Square corners everywhere except card photos (true card corners).
- 2px ink borders plus a 1px hairline frame 6px inside. No box-shadows on panels or
  buttons, not even solid offsets; hover changes a line or fill, never lifts.
- Status = round sighting stamps (passport-entry style, upright), not tilted rubber stamps.
- Card photos: straight, unfiltered, ID-1 ratio 85.6:54, on a sound-teal mat.
- Paper grain texture on paper surfaces; no other texture.
- Components: SpecimenPlate, DetailPlate, FieldNotes, Stamp, Ribbon, Button,
  built as specified in components/<Name>/README.md.
- One primary button per view. Copy is calm and specific; no exclamation marks, no emoji.
- Don't invent card facts, Latin names or illustrations; leave clearly marked placeholders.
- Check every text colour pair for 4.5:1 contrast and support prefers-reduced-motion.

Before writing code, list which components and tokens each page will use.
After building a page, screenshot it and compare it against this README's
"Never" list; fix anything that matches.
```

Tips for working with the agent: build one page at a time, starting with a single plate and the card page; show it a screenshot of what it made next to your reference images (the passport, the bird-guide cover) and ask what doesn't match; when it drifts, point it back to a specific section number of this README rather than describing the fix again.

*All card names, dates and notes in the previews are sample content, not facts.*
