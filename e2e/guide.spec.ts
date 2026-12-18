import { expect, test, type Page } from '@playwright/test';
import data from '../src/data/field-guide.json' with { type: 'json' };

const guide = [...data.designs].sort((a, b) => a.plate - b.plate);
const TOTAL = guide.length;
const plates = (page: Page) => page.locator('.plate-grid > li');
const plateNumbers = (page: Page) =>
  page.locator('.plate-grid .fg-plate__head .fg-value').evaluateAll((els) => els.map((e) => Number(e.textContent)));

test('the index shows every design once, grouped into families', async ({ page }) => {
  await page.goto('/guide');
  await expect(plates(page)).toHaveCount(TOTAL);

  const links = await page.locator('.plate-grid a').evaluateAll((as) =>
    as.map((a) => new URL((a as HTMLAnchorElement).href).pathname),
  );
  expect(links.toSorted()).toEqual(guide.map((e) => `/guide/${e.slug}`).toSorted());

  // Each family has a heading, a sound ribbon, and its plates in ascending order.
  for (const s of data.series) {
    const section = page.getByRole('region', { name: s.name });
    await expect(section.getByRole('heading', { level: 2 })).toHaveText(s.name);
    await expect(section.locator('.fg-ribbon--sound')).toBeVisible();
    await expect(section.getByText(s.description)).toBeVisible();
  }
  await expect(page.getByRole('region', { name: 'Not yet classified' })).toHaveCount(0);

  // Card numbers run in order across sections.
  expect(await plateNumbers(page)).toEqual(guide.map((e) => e.plate));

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

test('plates show only the data they have', async ({ page }) => {
  await page.goto('/guide');
  const original = page.locator('.fg-plate', { hasText: 'Original ORCA card' });
  await expect(original.locator('.fg-plate__foot')).toContainText('2009–');
  const bare = page.locator('.fg-plate', { hasText: 'Olympic College' });
  await expect(bare.locator('.fg-plate__foot')).toHaveCount(0);
  await expect(bare.locator('.fg-latin')).toHaveCount(0);
  await expect(bare.getByText('Photo to come')).toBeVisible();
});

test('cards are labelled "Card", not "Plate"', async ({ page }) => {
  await page.goto('/guide');
  await expect(page.locator('.fg-plate__head .fg-label').first()).toHaveText('Card');
  await expect(page.getByText(/plate/i)).toHaveCount(0);
  await page.goto('/guide/u-link');
  await expect(page.getByText(/plate/i)).toHaveCount(0);
});

test('cards with scans show them; the rest show the empty slot', async ({ page }) => {
  const withPhoto = guide.filter((e) => 'photo' in e && e.photo);
  expect(withPhoto.length).toBeGreaterThan(0);

  await page.goto('/guide');
  for (const e of withPhoto) {
    const img = page.locator('.fg-plate', { hasText: e.name }).locator('img.fg-photo');
    await img.scrollIntoViewIfNeeded();
    await expect(img).toHaveAttribute('src', e.photo!);
    await expect(img).toHaveAttribute('alt', (e as { photoAlt: string }).photoAlt);
    await expect.poll(() => img.evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
  await expect(page.locator('.fg-photo--empty')).toHaveCount(TOTAL - withPhoto.length);

  await page.goto(`/guide/${withPhoto[0].slug}`);
  const detail = page.locator('.fg-plate--large img.fg-photo');
  await expect(detail).toHaveCount(1);
  await expect.poll(() => detail.evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
});

test('nothing refers to the back of a card', async ({ page }) => {
  for (const path of ['/guide', '/guide/u-link', '/guide/olympic-college']) {
    await page.goto(path);
    await expect(page.getByText(/\bback\b/i)).toHaveCount(0);
    await expect(page.locator('.fg-plate--large .fg-photo')).toHaveCount(path === '/guide' ? 0 : 1);
  }
});

test('masthead has the title, subtitle, edition line, and nav', async ({ page }) => {
  await page.goto('/guide');
  const masthead = page.getByRole('banner');
  await expect(masthead.getByRole('link', { name: 'Saddlepatch' })).toBeVisible();
  await expect(masthead.getByText('A Field Guide to the Fare Cards of Puget Sound')).toBeVisible();
  await expect(masthead.getByText(`VOL. I · 2026 · ${TOTAL} CARDS`)).toBeVisible();
  await expect(masthead.getByRole('navigation').getByRole('link', { name: 'Field Guide' })).toHaveAttribute(
    'aria-current',
    'page',
  );
});

test('card URLs open directly, and unknown slugs say so', async ({ page }) => {
  await page.goto('/guide/sea26-world-cup');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('SEA26 World Cup');
  await expect(page.getByText('0014 / 0034')).toBeVisible();
  await expect(page.getByText('27,000')).toBeVisible();
  await expect(page.getByRole('link', { name: /info\.myorca\.com/ })).toHaveAttribute(
    'href',
    'https://info.myorca.com/news/sea26-orca-card/',
  );

  await page.goto('/guide/rapidride-g-line');
  await expect(page.locator('.fg-plate__running')).toHaveText('RapidRide Limited Edition');

  await page.goto('/guide/mariners');
  await expect(page.locator('.fg-plate__running')).toHaveText('Special Events');

  await page.goto('/guide/olympic-college');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Olympic College');
  await expect(page.getByText('Field notes to come.')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Field notes' })).toHaveCount(0);
  // Empty data fields are hidden, not shown as "—".
  await expect(page.locator('.fg-plate__data .fg-label')).toHaveText(['Series']);
  await expect(page.locator('.fg-plate__running')).toHaveText('Miscellaneous Cards');
  await expect(page.getByText('—')).toHaveCount(0);

  await page.goto('/guide/not-a-real-card');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Unknown card');
});

test('home cover has one primary button that opens the guide', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Saddlepatch');
  await expect(page.locator('.fg-btn:not(.fg-btn--quiet):not(.fg-btn--text)')).toHaveCount(1);
  await page.getByRole('link', { name: 'Open the guide' }).click();
  await expect(page).toHaveURL(/\/guide$/);
});

test('home cover has the saddle-patch pattern, hidden from assistive tech, and only there', async ({ page }) => {
  await page.goto('/');
  const pattern = page.locator('.cover svg.saddle-pattern');
  await expect(pattern).toHaveAttribute('aria-hidden', 'true');
  expect(await pattern.locator('path').count()).toBeGreaterThan(0);
  await page.goto('/guide');
  await expect(page.locator('svg.saddle-pattern')).toHaveCount(0);
});

test('footer disclaimer is on every page', async ({ page }) => {
  for (const path of ['/', '/guide', '/guide/current-orca-card']) {
    await page.goto(path);
    await expect(page.getByText('Not affiliated with ORCA or any transit agency.')).toBeVisible();
  }
});

test.describe('desktop', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop checks');

  test('card page opens like a book: plate left, notes right', async ({ page }) => {
    await page.goto('/guide/sea26-world-cup');
    const left = await page.locator('.open-book__left').boundingBox();
    const right = await page.locator('.open-book__right').boundingBox();
    expect(right!.x).toBeGreaterThan(left!.x + left!.width - 1);
    expect(Math.abs(left!.y - right!.y)).toBeLessThan(2);
    const share = left!.width / (left!.width + right!.width);
    expect(share).toBeGreaterThan(0.55);
    expect(share).toBeLessThan(0.61);
  });

  test('skip link and plates work by keyboard alone', async ({ page }) => {
    await page.goto('/guide');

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
    await page.goto('/guide');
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

  for (const path of ['/', '/guide', '/guide/sea26-world-cup', '/guide/kitsap-transit-40-years']) {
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
    await page.goto('/guide/sea26-world-cup');
    const left = await page.locator('.open-book__left').boundingBox();
    const right = await page.locator('.open-book__right').boundingBox();
    expect(right!.y).toBeGreaterThanOrEqual(left!.y + left!.height);
  });

  test('tapping a plate opens it', async ({ page }) => {
    await page.goto('/guide');
    await page.getByRole('link', { name: /RapidRide G Line/ }).tap();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('RapidRide G Line limited edition');
  });
});
