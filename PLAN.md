# Saddlepatch: build plan

Saddlepatch is a website where people keep an inventory of the ORCA cards (Puget Sound transit passes) they own and a wishlist of the ones they want. It is built on AT Protocol: users sign in with their existing account, and both lists live in their own repo.

The name comes from the gray saddle patch behind an orca's dorsal fin, which researchers use to tell individuals apart.

## How to use this plan

Instructions for Claude Code:

- Build one phase at a time. Stop at the end of each phase, show that its "Done when" list passes, and wait for review.
- AT Proto tooling changes quickly. Check the linked docs before using an API. If the docs disagree with this plan, follow the docs and say what changed.
- Keep the NSID root in one constant. The root is `app.saddlepatch`, from the registered domain `saddlepatch.app`.
- Don't add a backend, a database, or any trading features.

## Decisions

| Topic | Decision | Why |
|---|---|---|
| Architecture | Static site with no server or database | The browser can talk to each user's PDS directly |
| Visibility | Inventories and wishlists are public | Ordinary AT Proto records are public |
| List entries | One record per design, with a quantity for owned cards | Simple, and prevents duplicates |
| Field Guide | A JSON file in this repo | No site account or admin tool needed |
| Photos | No user uploads | Photos can expose card numbers |

## Safety rules

1. Never ask for, store, or log a card's serial number or security code. Reject any long digit run (8 or more digits, ignoring spaces and dashes) in notes, with a message explaining why.
2. Show "This is public" beside every note field.
3. Leave reduced-fare and personalized cards (such as ORCA LIFT and Regional Reduced Fare Permit) out of the Field Guide. Listing one publicly could reveal someone's income, age, or disability.
4. Show "Not affiliated with ORCA or any transit agency" in the footer.

## Stack

- TypeScript, React, and Vite, built to static files
- `@atproto/oauth-client-browser` for sign-in
- `@atproto/lex` for reading and writing records (the recommended replacement for `@atproto/api`). `npm run lexicons` (`lex build`) generates typed validators in `src/lexicons/` from the Lexicon JSON in `lexicons/`; the output is not committed, and dev, build and test regenerate it
- Vitest for unit tests and Playwright for end-to-end tests
- GitHub Pages at `saddlepatch.app`, deployed by `.github/workflows/pages.yml` on every push to `mainline`. Card pages get their own `index.html` at build time; `404.html` loads the app for any other address (such as collector pages).

```
Static host -> site files and Field Guide -> browser
Browser    <-> user's PDS                    (sign-in, inventory, wishlist)
```

## Pages

| Page | What it does |
|---|---|
| Home `/` | Explains the site and offers sign-in. Signed-in users go to their own page. |
| Collector `/u/[handle]` | Inventory and Wishlist tabs. Public, and editable by its owner. |
| Field Guide `/` | A gallery of every known card design. The home page for now; `/guide` redirects here |
| Card `/orca/[slug]` | Details and source, with "I have this" and "I want this" buttons |

Behavior:

- Signed-in users see "Have" and "Want" markers throughout the Field Guide, plus a count such as "4 of 12 collected".
- Wishlist entries have a "Got it" button. It removes the wishlist record and creates the inventory record in one atomic `applyWrites` call. If the card is already in the inventory, it raises the quantity instead.
- Wanting a card you already own is allowed.
- Removing an entry asks for confirmation.

## Records

Both records are keyed `<system>:<slug>`, e.g. `orca:u-link`, so each user has one inventory record per design (its `quantity` counts the copies) and at most one wishlist record per design, and designs from different fare-card systems can never collide. The system (`orca`) comes from the `system` entry in the Field Guide, which also namespaces card URLs (`/orca/<slug>`) and supplies the region printed on the collected stamp. The Lexicon definitions are in `lexicons/app/saddlepatch/`.

After publication, Lexicon changes may only add optional fields (style guide). Never add a required field, make a required field optional, or change a limit; a breaking change needs a new NSID such as `inventoryItemV2`. Descriptions can be reworded.

| Collection | Fields |
|---|---|
| `app.saddlepatch.inventoryItem` | `system` (e.g. `orca`), `design` (slug), `quantity` (1 to 999), `note?`, `createdAt` |
| `app.saddlepatch.wishlistItem` | `system`, `design` (slug), `note?`, `createdAt` |

- Notes are limited to 300 graphemes.
- Slugs use lowercase letters, digits, and hyphens, at most 24 characters. Never rename or reuse one after launch, because users' records depend on it.
- Slug rule: the shortest name a local would recognise for what the card commemorates (`u-link`, `rapidride-g`, `ct-50-years`). Leave out "orca" and "card" (the build rejects them). Add a sponsor or variant only when two designs share a subject (`2-line`, `2-line-amazon`). The two default designs are `standard-blue` (2009) and `standard-black` (2022).
- Validate every record on read, since other apps can write to these collections. Skip invalid records without breaking the page.
- Show an entry with an unknown slug as "Unknown card", and let its owner remove it. Skip records for systems the guide doesn't cover.
- Plate numbers are not in records. They are plain integers in the Field Guide, counted per system, printed with at least three digits (`003`, `003 / 034`; `1234` stays `1234`), and may be renumbered.

## Reading and signing in

- Browsers can't look up DNS, so handles are resolved by `public.api.bsky.app` (`com.atproto.identity.resolveHandle`). This sends the handle and the visitor's IP address to Bluesky.
- To show a collector's page, resolve the handle to a DID, find that account's PDS from its DID document, and call `com.atproto.repo.listRecords` for both collections. Follow pagination. No sign-in is needed.
- Request only `atproto` plus a `repo` scope for the two collections. Never request `transition:generic`.
- Serve the OAuth client metadata as a static JSON file on the site's domain (`public/client-metadata.json`). Use the documented localhost client for development; the dev server runs on `http://127.0.0.1:5173`, since that client only redirects to loopback IPs.
- Handle an expired session by asking the user to sign in again without losing what they typed.

Docs: [OAuth](https://atproto.com/guides/oauth), [permissions](https://atproto.com/specs/permission).

## Phases

### Phase 1: Field Guide

Project setup, the Field Guide data file with a schema check, and the two guide pages. No sign-in yet.

Done when:
- [x] The build fails if a Field Guide entry is invalid or a slug is duplicated
- [x] The gallery shows every design, and each one links to its card page
- [x] Pages work on a phone and by keyboard

### Phase 2: Inventory and wishlist

Lexicon JSON for both records, sign-in, collector pages, and adding, editing, and removing entries.

Done when:
- [x] A test account can sign in, and the consent screen asks only for the two Saddlepatch collections
- [x] Changes appear in the user's repo and survive a page reload
- [x] A signed-out visitor can open someone's page by handle
- [x] "Got it" works whether or not the card is already owned

### Phase 3: Launch

Launch on `saddlepatch.app`. Private alpha (v0.1.0) launched 2026-12-19. No privacy page (decided 2026-12-19).

Done when:
- [x] Sign-in works in production with accounts on at least two different PDS hosts
- [x] Opening a collector or card URL directly works
- [x] Every NSID uses the `app.saddlepatch` root

### Field Guide content (owner: Carl)

Filled in by hand, alongside the other phases. See "Field Guide data" below for the fields.

- Scan the face of each card and add it with `npm run photos` (below), then set `photo` and `photoAlt`.
- What to ask the scanner for: the front only, flat and straight, cropped tight to the card edge, no card numbers or security codes; 600 dpi (about 2000px wide; at least 1200px); PNG, TIFF or high-quality JPEG; each file named by its slug, e.g. `water-taxi.png`.
- `npm run photos` converts every scan in `photos/` (not committed; keep the originals somewhere safe) to `public/<slug>.webp`, 1100px wide (sharp at 2x on a card page), and lists the cards whose `photo`/`photoAlt` still need setting. `npm run photos -- <slug>` converts just one. Needs `cwebp` (`brew install webp`). The 23 photos added before 2026-12-19 are 480px wide and look soft on card pages; replace them as better scans arrive.
- Fill in what's known for each card: `released`, `retired`, `artist`, `editionSize`, `abundance`, `description`, `sourceUrl`.
- Rewrite the one-line series descriptions in your own voice.

Done when:
- [ ] Every card has a scan
- [x] Slugs are final (aligned 2026-12-19; they can't change after launch)

### Later

- Nothing yet.

### Not planned

"Who else has or wants this card?" needs an index across all users, which means running a small server or relying on someone else's index. The records above would support adding it later without changing users' data.

## Field Guide data

The card data lives in `src/data/orca.json`. Each entry has `slug`, `plate` and `name`, and optional `series`, `abundance` (1 = abundant … 6 = unobtanium), `released` (YYYY, YYYY-MM or YYYY-MM-DD: the public launch date; line-expansion cards use the line opening date), `retired`, `artist`, `editionSize`, `description`, `sourceUrl`, `photo` and `photoAlt`. Series (families) are defined in the same file. Slugs are permanent once launched. Plates follow release dates (the build rejects a card released before the one plated ahead of it; undated cards go last) and can change, since no record stores them; every other field can be filled in or corrected later. Leave unknown fields empty. The build checks every entry, including that each `photo` exists in `public/`.

## Owner to-do

- [x] Register a domain: `saddlepatch.app`
