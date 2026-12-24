import { expect, test, type Page } from '@playwright/test';
import data from '../src/data/orca.json' with { type: 'json' };

const guide = [...data.designs].sort((a, b) => a.plate - b.plate);
const TOTAL = guide.length;
const plates = (page: Page) => page.locator('.plate-grid > li');
const plateNumbers = (page: Page) =>
  page.locator('.plate-grid .fg-plate__head .fg-value').evaluateAll((els) => els.map((e) => Number(e.textContent)));

test('the index shows every design once, grouped into families', async ({ page }) => {
  await page.goto('/');
  await expect(plates(page)).toHaveCount(TOTAL);

  const links = await page.locator('.plate-grid a').evaluateAll((as) =>
    as.map((a) => new URL((a as HTMLAnchorElement).href).pathname),
  );
  expect(links.toSorted()).toEqual(guide.map((e) => `/orca/${e.slug}`).toSorted());

  // Each family has a heading, a sound ribbon, and its plates in ascending order.
  for (const s of data.series) {
    const section = page.getByRole('region', { name: s.name });
    await expect(section.getByRole('heading', { level: 2 })).toHaveText(s.name);
    await expect(section.locator('.fg-ribbon--sound')).toBeVisible();
    if ('description' in s && s.description) await expect(section.getByText(s.description)).toBeVisible();
  }
  await expect(page.getByRole('region', { name: 'Not yet classified' })).toHaveCount(0);

  // Card numbers follow launch date, so they jump between sections but rise
  // within each one.
  const sections = page.locator('section.family');
  for (let i = 0; i < (await sections.count()); i++) {
    const nums = await sections
      .nth(i)
      .locator('.fg-plate__head .fg-value')
      .evaluateAll((els) => els.map((e) => Number(e.textContent)));
    expect(nums).toEqual(nums.toSorted((a, b) => a - b));
  }
  expect((await plateNumbers(page)).toSorted((a, b) => a - b)).toEqual(guide.map((e) => e.plate));
});

test('the index can be arranged by date, and the choice stays in the address', async ({ page }) => {
  await page.goto('/');
  const arrange = page.getByRole('group', { name: 'Arrange by' });
  await expect(arrange.getByRole('button', { name: 'Series' })).toHaveAttribute('aria-pressed', 'true');

  await arrange.getByRole('button', { name: 'Date' }).click();
  await expect(page).toHaveURL(/\?by=date$/);
  await expect(arrange.getByRole('button', { name: 'Date' })).toHaveAttribute('aria-pressed', 'true');
  await expect(plates(page)).toHaveCount(TOTAL);

  // One section per release year, oldest first; all plates in ascending order.
  const years = [...new Set(guide.filter((e) => e.released).map((e) => e.released!.slice(0, 4)))].toSorted();
  const headings = await page.locator('section.family h2').allTextContents();
  expect(headings.slice(0, years.length)).toEqual(years);
  const nums = await plateNumbers(page);
  expect(nums).toEqual(nums.toSorted((a, b) => a - b));

  await page.reload();
  await expect(page.locator('section.family h2').first()).toHaveText(years[0]);

  await arrange.getByRole('button', { name: 'Series' }).click();
  await expect(page).toHaveURL(/:\d+\/$/);
  await expect(page.getByRole('region', { name: data.series[0].name })).toBeVisible();
});

test('the index can be arranged by rarity, rarest first', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('group', { name: 'Arrange by' }).getByRole('button', { name: 'Rarity' }).click();
  await expect(page).toHaveURL(/\?by=rarity$/);
  await expect(plates(page)).toHaveCount(TOTAL);
  await expect(page.locator('section.family h2')).toHaveText(['Unobtanium', 'Rare', 'Scarce', 'Uncommon', 'Common', 'Abundant']);
  const unobtanium = page.getByRole('region', { name: 'Unobtanium' });
  await expect(unobtanium.locator('.plate-grid > li')).toHaveCount(guide.filter((e) => e.abundance === 6).length);
});

test('the index can be arranged by availability, still distributed first', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('group', { name: 'Arrange by' }).getByRole('button', { name: 'Availability' }).click();
  await expect(page).toHaveURL(/\?by=availability$/);
  await expect(plates(page)).toHaveCount(TOTAL);
  await expect(page.locator('section.family h2').first()).toHaveText('Still distributed');
  const still = page.getByRole('region', { name: 'Still distributed' });
  await expect(still.locator('.plate-grid > li')).toHaveCount(guide.filter((e) => e.available === true).length);
  const sometimes = page.getByRole('region', { name: 'Sometimes available' });
  await expect(sometimes.locator('.plate-grid > li')).toHaveCount(guide.filter((e) => typeof e.available === 'string').length);
});

test('plates show only the data they have', async ({ page }) => {
  await page.goto('/');
  const original = page.locator('.fg-plate', { hasText: 'Original ORCA card' });
  await expect(original.locator('.fg-plate__foot')).toContainText('2009');
});

test('cards are labelled "Card", not "Plate"', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.fg-plate__head .fg-label').first()).toHaveText('Card');
  await expect(page.getByText(/plate/i)).toHaveCount(0);
  await page.goto('/orca/u-link');
  await expect(page.getByText(/plate/i)).toHaveCount(0);
});

test('cards with scans show them; the rest show the empty slot', async ({ page }) => {
  const withPhoto = guide.filter((e) => 'photo' in e && e.photo);
  expect(withPhoto.length).toBeGreaterThan(0);

  await page.goto('/');
  for (const e of withPhoto) {
    const img = page.locator(`a.fg-plate[href="/orca/${e.slug}"] img.fg-photo`);
    await img.scrollIntoViewIfNeeded();
    await expect(img).toHaveAttribute('src', e.photo!);
    await expect(img).toHaveAttribute('alt', (e as { photoAlt: string }).photoAlt);
    await expect.poll(() => img.evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
  await expect(page.locator('.fg-photo--empty')).toHaveCount(TOTAL - withPhoto.length);

  await page.goto(`/orca/${withPhoto[0].slug}`);
  const detail = page.locator('.fg-plate--large img.fg-photo');
  await expect(detail).toHaveCount(1);
  await expect.poll(() => detail.evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
});

test('nothing refers to the back of a card', async ({ page }) => {
  for (const path of ['/', '/orca/u-link', '/orca/olympic-college']) {
    await page.goto(path);
    await expect(page.getByText(/\bback\b/i)).toHaveCount(0);
    await expect(page.locator('.fg-plate--large .fg-photo')).toHaveCount(path === '/' ? 0 : 1);
  }
});

test('masthead has the title, subtitle, and edition line', async ({ page }) => {
  await page.goto('/');
  const masthead = page.getByRole('banner');
  await expect(masthead.getByRole('link', { name: 'Saddlepatch' })).toBeVisible();
  await expect(masthead.getByText('Collecting the ORCA cards of Puget Sound')).toBeVisible();
  await expect(masthead.getByText(/^34 cards tracked\. Updated [A-Z][a-z]+ \d{4}\.$/)).toBeVisible();
  await expect(masthead.getByRole('navigation')).toHaveCount(0);
});

test('card URLs open directly, and unknown slugs say so', async ({ page }) => {
  await page.goto('/orca/world-cup-2026');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('SEA26 World Cup');
  await expect(page.getByText('030 / 034')).toBeVisible();
  await expect(page.getByText('27,000')).toBeVisible();
  // Sources are kept in RESEARCH.md, not shown on card pages.
  await expect(page.getByRole('link', { name: /info\.myorca\.com/ })).toHaveCount(0);

  await page.goto('/orca/rapidride-g');
  await expect(page.locator('.fg-plate__running')).toHaveText('RapidRide Launch Cards');

  await page.goto('/orca/mariners');
  await expect(page.locator('.fg-plate__running')).toHaveText('Special Event Cards');

  await page.goto('/orca/olympic-college');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Olympic College');
  // Every card now has its own description; cards added without one fall back
  // to a generic line from their series ("One of the Miscellaneous Cards.").
  await expect(page.getByRole('region', { name: 'Card details' })).toContainText('Ride Transit Challenge at Olympic College');
  // Empty data fields are hidden, not shown as "—".
  await expect(page.locator('.fg-plate__data .fg-label')).toHaveText(['Series', 'Released', 'Rarity']);
  await expect(page.locator('.fg-plate__data')).toContainText('Sep 23, 2019');
  await expect(page.locator('.fg-plate__running')).toHaveText('Miscellaneous Cards');
  await expect(page.getByText('—')).toHaveCount(0);

  await page.goto('/orca/not-a-real-card');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Unknown card');
});

test('the guide is the home page; old /guide links redirect', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Saddlepatch');
  await expect(page).toHaveTitle('Saddlepatch');
  await expect(page.locator('svg.saddle-pattern')).toHaveCount(0);

  await page.goto('/guide');
  await expect(page).toHaveURL(/:\d+\/$/);
  await page.goto('/guide/u-link');
  await expect(page).toHaveURL(/\/orca\/u-link$/);
  await page.goto('/cards/u-link');
  await expect(page).toHaveURL(/\/orca\/u-link$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('U-Link');
});

test('footer disclaimer is on every page', async ({ page }) => {
  for (const path of ['/', '/orca/standard-black']) {
    await page.goto(path);
    await expect(page.getByText('Not affiliated with ORCA or any transit agency.')).toBeVisible();
  }
});

test.describe('desktop', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop checks');

  test('card page opens like a book: plate left, notes right', async ({ page }) => {
    await page.goto('/orca/world-cup-2026');
    const left = await page.locator('.open-book__left').boundingBox();
    const right = await page.locator('.open-book__right').boundingBox();
    expect(right!.x).toBeGreaterThan(left!.x + left!.width - 1);
    expect(Math.abs(left!.y - right!.y)).toBeLessThan(2);
    const share = left!.width / (left!.width + right!.width);
    expect(share).toBeGreaterThan(0.55);
    expect(share).toBeLessThan(0.61);
  });

  test('skip link and plates work by keyboard alone', async ({ page }) => {
    await page.goto('/');

    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page.locator('main')).toBeFocused();

    // The first Tab after skipping lands on the first plate.
    await page.keyboard.press('Tab');
    const first = page.locator('.plate-grid a').first();
    await expect(first).toBeFocused();
    const name = await first.locator('.fg-plate__title').textContent();
    await page.keyboard.press('Enter');

    // Focus moves to the new page's heading.
    const heading = page.getByRole('heading', { level: 1 });
    await expect(heading).toHaveText(name!);
    await expect(heading).toBeFocused();
  });

  test('every focusable element shows a visible focus indicator', async ({ page }) => {
    await page.goto('/');
    for (let i = 0; i < 15; i++) {
      await page.keyboard.press('Tab');
      const outline = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return null;
        const s = getComputedStyle(el);
        return { tag: el.tagName, style: s.outlineStyle, width: parseFloat(s.outlineWidth) };
      });
      if (!outline) break;
      expect(outline.style, `${outline.tag} focus outline`).not.toBe('none');
      expect(outline.width).toBeGreaterThan(0);
    }
  });
});

test.describe('phone', () => {
  test.skip(({ isMobile }) => !isMobile, 'layout checks run on the phone profile');

  for (const path of ['/', '/orca/world-cup-2026', '/orca/kitsap-40-years']) {
    test(`no sideways scrolling on ${path}`, async ({ page }) => {
      await page.goto(path);
      const { scroll, viewport } = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        viewport: window.innerWidth,
      }));
      expect(scroll).toBeLessThanOrEqual(viewport);
    });
  }

  test('card page stacks: notes below the plate', async ({ page }) => {
    await page.goto('/orca/world-cup-2026');
    const left = await page.locator('.open-book__left').boundingBox();
    const right = await page.locator('.open-book__right').boundingBox();
    expect(right!.y).toBeGreaterThanOrEqual(left!.y + left!.height);
  });

  test('tapping a plate opens it', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /RapidRide G Line/ }).tap();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('RapidRide G Line');
  });
});
