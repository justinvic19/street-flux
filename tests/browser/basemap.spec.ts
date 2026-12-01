import { expect, osmTileUrl, test } from './browser-test';
import type { Page } from '@playwright/test';

const attribution = 'OpenStreetMap contributors';

// Inspect decoded images by their public source and loaded size, independent of Leaflet markup.
const loadedStreetTiles = (page: Page) => page.locator('img').evaluateAll(
  (images, pattern) => images.filter(image => new RegExp(pattern).test((image as HTMLImageElement).src) &&
    (image as HTMLImageElement).naturalWidth === 256).length,
  osmTileUrl.source,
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
