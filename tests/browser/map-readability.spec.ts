import { expect, test } from './browser-test';

test('reference labels stay visually neutral and resizing retains all three approximate locations', async ({ page }) => {
  await page.goto('/');
  const map = page.locator('.map-canvas');
  await expect(page.getByRole('button', { name: 'Select Hexagon Studio Theatre on map' })).toBeVisible();
  await expect(map).toHaveCSS('background-color', 'rgb(250, 251, 248)');
  await expect(page.locator('.reference-label').first()).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await page.setViewportSize({ width: 320, height: 800 });
  await page.getByRole('button', { name: 'Show all locations' }).click();
  await expect.poll(async () => {
    const viewport = await map.boundingBox();
    const shapes = await page.getByRole('button', { name: /^Select .* on map$/ }).all();
    for (const shape of shapes) {
      const box = await shape.boundingBox();
      if (!box || !viewport || box.x < viewport.x || box.x + box.width > viewport.x + viewport.width || box.y < viewport.y || box.y + box.height > viewport.y + viewport.height) return false;
    }
    return shapes.length === 3;
  }).toBe(true);
});
