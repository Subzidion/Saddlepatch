import { describe, expect, it } from 'vitest';
import inventory from '../../lexicons/app/saddlepatch/inventoryItem.json';
import wishlist from '../../lexicons/app/saddlepatch/wishlistItem.json';

describe('Lexicons', () => {
  it('inventory and wishlist share identical system, design, note and createdAt fields', () => {
    const inv = inventory.defs.main.record.properties;
    const wish = wishlist.defs.main.record.properties;
    for (const field of ['system', 'design', 'note', 'createdAt'] as const) {
      expect(wish[field], field).toEqual(inv[field]);
    }
    expect(Object.keys(wish).sort()).toEqual(Object.keys(inv).filter((k) => k !== 'quantity').sort());
    expect(wishlist.defs.main.record.required).toEqual(inventory.defs.main.record.required.filter((k) => k !== 'quantity'));
  });
});
