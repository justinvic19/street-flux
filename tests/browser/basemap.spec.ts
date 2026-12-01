import { expect, osmTileUrl, test } from './browser-test';
import type { Page } from '@playwright/test';

const attribution = 'OpenStreetMap contributors';

// Inspect decoded images by their public source and loaded size, independent of Leaflet markup.
const loadedStreetTiles = (page: Page, tileUrl = osmTileUrl) => page.locator('img').evaluateAll(
  (images, pattern) => images.filter(image => new RegExp(pattern).test((image as HTMLImageElement).src) &&
    (image as HTMLImageElement).naturalWidth === 256).length,
  tileUrl.source,
);

test('street context loads behind proposal marks with linked attribution', async ({ page }) => {
  await page.goto('/');
  const map = page.locator('[aria-label="Interactive map of indicative locations"]');
  await expect.poll(() => loadedStreetTiles(page), { timeout: 3000 }).toBeGreaterThan(0);
  const credit = map.getByRole('link', { name: attribution });
  await expect(credit).toBeVisible();
  await expect(credit).toHaveAttribute('href', 'https://www.openstreetmap.org/copyright');
  await page.getByRole('button', { name: 'Select Broad Street Mall on map' }).click();
  await expect(page.getByRole('region', { name: 'Selected change' }).getByRole('heading', { name: 'Broad Street Mall' })).toBeVisible();
});

test('street context remains visible when zooming to a proposal', async ({ page }, testInfo) => {
  await page.goto('/');
  await expect.poll(() => loadedStreetTiles(page), { timeout: 3000 }).toBeGreaterThan(0);
  const theatre = page.getByRole('button', { name: 'Select Hexagon Studio Theatre on map' });
  await theatre.click();
  await page.getByRole('button', { name: 'Zoom to selected location' }).click();
  const siteScaleTileUrl = /^https:\/\/tile\.openstreetmap\.org\/19\//;
  await expect.poll(() => loadedStreetTiles(page, siteScaleTileUrl), { timeout: 3000 }).toBeGreaterThan(0);
  await expect(theatre).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.map-frame').screenshot({ path: testInfo.outputPath('site-scale-street-background.png') });
});

test.describe('partial street tile failure', () => {
  test.use({ tileMode: 'partial' });

  test('explains missing tiles and keeps the map and evidence usable by keyboard', async ({ page }, testInfo) => {
    await page.goto('/');
    await expect.poll(() => loadedStreetTiles(page)).toBeGreaterThan(0);
    await expect(page.getByRole('status', { name: 'Street background' })).toContainText('Some street background tiles are unavailable', { timeout: 3000 });
    await expect(page.getByRole('link', { name: attribution })).toBeVisible();
    const change = page.getByRole('button', { name: 'Select Hexagon Studio Theatre on map' });
    await change.focus();
    await page.keyboard.press('Space');
    await expect(change).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('region', { name: 'Selected change' }).getByText('Opening target: spring 2027', { exact: true })).toBeVisible();
    await page.locator('.map-frame').screenshot({ path: testInfo.outputPath('partial-street-background.png') });
  });
});

test.describe('unavailable street background on a touch device', () => {
  test.use({ tileMode: 'unavailable', hasTouch: true, isMobile: true, viewport: { width: 320, height: 800 } });

  test('keeps attribution, touch selection and evidence available at 320px with 200% text', async ({ page }, testInfo) => {
    await page.goto('/');
    await page.addStyleTag({ content: ':root { font-size: 200%; }' });
    const status = page.getByRole('status', { name: 'Street background' });
    await expect(status).toContainText('Street background is unavailable', { timeout: 3000 });
    expect(await loadedStreetTiles(page)).toBe(0);
    const credit = page.getByRole('link', { name: attribution });
    await credit.scrollIntoViewIfNeeded();
    await expect(credit).toBeInViewport({ ratio: 1 });
    await expect.poll(() => credit.evaluate(link => Array.from(link.getClientRects()).every(({ x, y, width, height }) =>
      link.contains(document.elementFromPoint(x + width / 2, y + height / 2)),
    ))).toBe(true);
    await page.getByRole('button', { name: 'Select Broad Street Mall on map' }).tap();
    await expect(page.getByRole('region', { name: 'Selected change' }).getByRole('heading', { name: 'Broad Street Mall' })).toBeVisible();
    await page.getByRole('button', { name: 'Zoom to selected location' }).tap();
    await page.getByRole('button', { name: 'Show all locations' }).tap();
    await expect(page.getByRole('button', { name: 'Select Broad Street Mall on map' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('link', { name: 'View council invitation', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await page.locator('.map-frame').screenshot({ path: testInfo.outputPath('unavailable-street-background-320-200.png') });
  });
});
