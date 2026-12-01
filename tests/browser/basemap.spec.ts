import { expect, osmTileUrl, test } from './browser-test';

const attribution = 'OpenStreetMap contributors';


// Inspect decoded images by their public source and loaded size, independent of Leaflet markup.
const loadedStreetTiles = (page: import('@playwright/test').Page) => page.locator('img').evaluateAll(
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
