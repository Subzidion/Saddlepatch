import { expect, test, type Page } from '@playwright/test';

// A signed-out visitor reads someone's lists straight from their PDS. The
// handle resolver, PLC directory and PDS are stubbed here.
const DID = 'did:plc:ewvi7nxzyoun6zhxrhs64oiz';
const PDS = 'https://pds.example.test';
const CID = 'bafyreie5737gdxlw5i64vzichcalba3z2v5n6icifvx5xytvske7mr3hpm';
const createdAt = '2026-12-19T12:00:00.000Z';

const rec = (collection: string, rkey: string, value: Record<string, unknown>) => ({
  uri: `at://${DID}/${collection}/${rkey}`,
  cid: CID,
  value: { $type: collection, system: 'orca', ...value },
});

async function stubAccount(page: Page) {
  await page.route('https://public.api.bsky.app/xrpc/com.atproto.identity.resolveHandle*', (r) =>
    r.fulfill({ json: { did: DID } }),
  );
  await page.route(`https://plc.directory/${DID}`, (r) =>
    r.fulfill({
      json: {
        id: DID,
        alsoKnownAs: ['at://collector.example.test'],
        service: [{ id: '#atproto_pds', type: 'AtprotoPersonalDataServer', serviceEndpoint: PDS }],
      },
    }),
  );
  await page.route(`${PDS}/xrpc/com.atproto.repo.listRecords*`, (r) => {
    const url = new URL(r.request().url());
    const collection = url.searchParams.get('collection')!;
    const inv = 'app.saddlepatch.inventoryItem';
    if (collection === inv) {
      // Two pages, to check pagination is followed.
      if (!url.searchParams.get('cursor')) {
        return r.fulfill({
          json: {
            records: [rec(inv, 'orca:u-link', { design: 'u-link', quantity: 10, note: 'Spares to trade', createdAt })],
            cursor: 'page2',
          },
        });
      }
      return r.fulfill({
        json: {
          records: [
            rec(inv, 'orca:retired-design', { design: 'retired-design', quantity: 1, createdAt }),
            // Invalid: skipped without breaking the page.
            rec(inv, 'orca:storm', { design: 'storm', quantity: 0, createdAt }),
            rec(inv, 'orca:wrong-key', { design: 'u-link', quantity: 2, createdAt }),
          ],
        },
      });
    }
    return r.fulfill({
      json: { records: [rec(collection, 'orca:storm', { design: 'storm', createdAt })] },
    });
  });
}

test('a signed-out visitor can open a collector page by handle', async ({ page }) => {
  await stubAccount(page);
  await page.goto('/u/collector.example.test');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('@collector.example.test');
  await expect(page.locator('.collector__head .fg-ribbon')).toContainText('1 of');

  // Inventory counts copies (10 + 1); Wishlist counts cards.
  await expect(page.getByRole('tab', { name: /Inventory/ })).toHaveText('Inventory · 11');
  await expect(page.getByRole('tab', { name: /Wishlist/ })).toHaveText('Wishlist · 1');
  const rows = page.locator('.life-list__row');
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText('× 10');
  await expect(rows.first()).toContainText('Spares to trade');
  await expect(rows.nth(1)).toContainText('Unknown card');
  // Not the owner: no editing controls.
  await expect(page.getByRole('button', { name: 'Remove' })).toHaveCount(0);

  // Extras drops the cards held only once.
  await page.getByText('Filter', { exact: true }).click();
  await page.getByRole('checkbox', { name: 'Extras' }).click();
  await expect(page.getByRole('checkbox', { name: 'Extras' })).toBeChecked();
  await expect(page).toHaveURL(/show=extras/);
  await expect(page.getByText('Filter · 1')).toBeVisible();
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('× 9 spare');
  // Escape closes the menu; Clear turns the filters off.
  await page.keyboard.press('Escape');
  await expect(page.getByRole('checkbox', { name: 'Extras' })).toBeHidden();
  await page.getByText('Filter · 1').click();
  await page.getByRole('button', { name: 'Clear' }).click();
  await expect(rows).toHaveCount(2);
  await expect(page).not.toHaveURL(/show=/);
  // Signed out, the wishlist has nothing to filter by.
  await page.keyboard.press('Escape');

  await page.getByRole('tab', { name: /Wishlist/ }).click();
  await expect(page).toHaveURL(/tab=wishlist/);
  await expect(page.locator('.life-list__row')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Got it' })).toHaveCount(0);
  await expect(page.getByText('Filter', { exact: true })).toHaveCount(0);
});

test('going Back to a collector page shows the list at once', async ({ page }) => {
  await stubAccount(page);
  await page.goto('/u/collector.example.test');
  await expect(page.locator('.life-list__row')).toHaveCount(2);

  await page.locator('.life-list__row a').first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('U-Link');

  // The PDS stops answering: the list still comes back from this page load.
  await page.route(`${PDS}/**`, () => {});
  await page.goBack();
  await expect(page.locator('.life-list__row')).toHaveCount(2);
  await expect(page.getByRole('tab', { name: /Inventory/ })).toHaveText('Inventory · 11');
});

test('a card opened from a collector page links back to it', async ({ page }) => {
  await stubAccount(page);
  await page.goto('/u/collector.example.test?tab=wishlist');
  await page.locator('.life-list__row a').first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Storm');
  await page.getByRole('link', { name: 'Back to @collector.example.test' }).click();
  await expect(page).toHaveURL(/\/u\/collector\.example\.test\?tab=wishlist$/);
  await expect(page.getByRole('tab', { name: /Wishlist/ })).toHaveAttribute('aria-selected', 'true');

  // Opened directly, the card page links to all cards instead.
  await page.goto('/orca/storm');
  await expect(page.getByRole('link', { name: 'View all cards' })).toBeVisible();
});

test('an unknown handle shows a calm error', async ({ page }) => {
  await page.route('https://public.api.bsky.app/xrpc/com.atproto.identity.resolveHandle*', (r) =>
    r.fulfill({ status: 400, json: { error: 'InvalidRequest', message: 'Unable to resolve handle' } }),
  );
  await page.goto('/u/nobody.example.test');
  await expect(page.getByRole('alert')).toHaveText('No account found for @nobody.example.test.');
});

test('the sign-in page asks for a handle', async ({ page }) => {
  await page.goto('/orca/u-link');
  await page.getByRole('link', { name: 'Sign in' }).first().click();
  await expect(page).toHaveURL(/\/signin\?return=%2Forca%2Fu-link/);
  await page.getByRole('textbox', { name: 'Handle' }).fill('not a handle');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toContainText('Enter a handle');
});
