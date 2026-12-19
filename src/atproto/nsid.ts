// The one place the NSID root lives (PLAN.md). The generated schemas in
// src/lexicons come from lexicons/app/saddlepatch/*.json, which must agree.
export const NSID_ROOT = 'app.saddlepatch';

export const INVENTORY = `${NSID_ROOT}.inventoryItem` as const;
export const WISHLIST = `${NSID_ROOT}.wishlistItem` as const;

// Only the two Saddlepatch collections; never transition:generic.
export const OAUTH_SCOPE = `atproto repo?collection=${INVENTORY}&collection=${WISHLIST}`;
