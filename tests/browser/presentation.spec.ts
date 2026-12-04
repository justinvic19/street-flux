import { expect, osmTileUrl, test } from './browser-test';

test.beforeEach(async ({ page }) => { await page.clock.setFixedTime(new Date('2026-11-01T12:00:00Z')); });

test('local map overview, site scale, narrow layout and colour-independent presentation', async ({ page, baseURL }) => {
  const errors: string[] = [];
  const remote: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const localOrigin = new URL(baseURL!).origin;
  page.on('request', request => {
    const url = request.url();
    if (!url.startsWith('data:') && new URL(url).origin !== localOrigin &&
        !(osmTileUrl.test(url) && request.resourceType() === 'image')) remote.push(url);
  });
  await page.setViewportSize({ width: 1440, height: 1080 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Hexagon Studio Theatre', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Select Hexagon Studio Theatre on map' })).toBeVisible();
  await page.screenshot({ path: 'test-results/desktop.png' });
  await page.getByRole('region', { name: 'Selected change' }).screenshot({ path: 'test-results/evidence-detail.png' });
  await page.getByRole('button', { name: 'Zoom to selected location', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Select Hexagon Studio Theatre on map' })).toBeInViewport();
  await expect(page.getByText(/Building references locate related changes using existing outlines/)).toBeVisible();
  await page.screenshot({ path: 'test-results/site-scale.png' });
  await page.getByRole('button', { name: 'Show all locations' }).click();
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setEmulatedVisionDeficiency', { type: 'achromatopsia' });
  await page.screenshot({ path: 'test-results/grayscale.png' });
  await session.send('Emulation.setEmulatedVisionDeficiency', { type: 'none' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: 'test-results/mobile.png', fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
  expect(remote).toEqual([]);
});
