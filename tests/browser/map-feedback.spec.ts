import { expect, osmTileUrl, test } from './browser-test';

test('wheel zooms the map in and out while the changes panel scrolls independently', async ({ page }) => {
  await page.setViewportSize({ width: 1320, height: 820 });
  await page.clock.install();
  await page.goto('/');
  const mark = page.getByRole('button', { name: 'Select Hexagon Studio Theatre on map' });
  await mark.click();
  const width = async () => (await mark.boundingBox())!.width;
  const overview = await width();

  await mark.hover();
  await page.mouse.wheel(0, -80);
  await expect.poll(width).toBeGreaterThan(overview);
  const zoomed = await width();
  await page.mouse.wheel(0, 80);
  await expect.poll(width).toBeLessThan(zoomed);
  const beforePanelScroll = await width();
  await expect(mark).toHaveAttribute('aria-pressed', 'true');

  const panel = page.locator('.panel-content');
  await panel.hover({ position: { x: 30, y: 200 } });
  await page.mouse.wheel(0, 320);
  await expect.poll(() => panel.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
  // Allow time for any map wheel zoom queued by the same input.
  await page.clock.runFor(200);
  expect(await width()).toBe(beforePanelScroll);
  await expect(page.getByRole('region', { name: 'Selected change' })).toContainText('Hexagon Studio Theatre');

  await mark.hover();
  await page.mouse.wheel(0, 320);
  await expect.poll(width).toBeLessThan(beforePanelScroll);
});

test('area marks reveal street context at rest, on hover and with keyboard focus', async ({ page }, info) => {
  await page.setViewportSize({ width: 1320, height: 820 });
  await page.goto('/');
  const map = page.getByLabel('Interactive map of indicative locations');
  const mall = page.getByRole('button', { name: 'Select Broad Street Mall on map' });
  const width = async () => (await mall.boundingBox())!.width;
  const overview = await width();
  // Enlarge the unselected area so street symbols and the fill are both visible.
  await mall.hover();
  await page.mouse.wheel(0, -240);
  await expect.poll(width).toBeGreaterThan(overview);
  await expect.poll(() => map.locator('img').evaluateAll((images, source) =>
    images.some(image => new RegExp(source).test((image as HTMLImageElement).src) &&
      (image as HTMLImageElement).naturalWidth === 256), osmTileUrl.source)).toBe(true);
  const capture = (state: string) => page.screenshot({ path: info.outputPath(`area-${state}.png`) });
  const fill = () => mall.evaluate(element => Number(getComputedStyle(element).fillOpacity));
  const restingStroke = await mall.evaluate(element => getComputedStyle(element).strokeWidth);
  await page.getByRole('heading', { name: 'Reading proposals' }).hover();
  const resting = await fill();
  expect(resting).toBeGreaterThan(0.13);
  expect(resting).toBeLessThan(0.23);
  await capture('rest');

  await mall.hover();
  const hover = await fill();
  expect(hover).toBeGreaterThan(resting + 0.1);
  expect(hover).toBeLessThan(0.45);
  await capture('hover');

  await page.getByRole('heading', { name: 'Reading proposals' }).hover();
  await map.focus();
  for (let step = 0; step < 8; step++) {
    await page.keyboard.press('Tab');
    if (await mall.evaluate(element => element === document.activeElement)) break;
  }
  await expect(mall).toBeFocused();
  expect(await fill()).toBe(hover);
  await capture('keyboard-focus');
  await page.keyboard.press('Enter');
  await expect(mall).toHaveAttribute('aria-pressed', 'true');
  expect(await fill()).toBe(hover);
  expect(await mall.evaluate(element => getComputedStyle(element).strokeWidth)).not.toBe(restingStroke);
  await capture('selected');
});

test('the desktop changes panel lets a little map context through with opaque content', async ({ page }) => {
  await page.setViewportSize({ width: 1320, height: 820 });
  await page.goto('/');
  await expect(page.getByLabel('Interactive map of indicative locations')).toBeVisible();
  const panel = page.locator('#changes-panel');
  await expect(panel).toHaveCSS('background-color', /^rgba\([^)]*, 0\.9[2-8]\)$/);
  await expect(panel).toHaveCSS('opacity', '1');
  await expect(page.getByRole('button', { name: 'Broad Street Mall', exact: true })).toHaveCSS('opacity', '1');
});

test.describe('touch selection with 200% text at 320px', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 320, height: 800 } });

  test('tapping an area emphasises it and shows readable, reachable evidence', async ({ page }, info) => {
    await page.goto('/');
    await page.addStyleTag({ content: ':root { font-size: 200%; }' });
    const mall = page.getByRole('button', { name: 'Select Broad Street Mall on map' });
    const fill = () => mall.evaluate(element => Number(getComputedStyle(element).fillOpacity));
    const beforeTap = await fill();
    await mall.tap();
    await expect(mall).toHaveAttribute('aria-pressed', 'true');
    expect(await fill()).toBeGreaterThan(beforeTap + 0.1);
    expect(await fill()).toBeLessThan(0.45);

    const sheet = page.locator('.changes-sheet');
    await expect(sheet).toHaveCSS('background-color', /^rgba\([^)]*, 0\.9[2-8]\)$/);
    await expect(sheet).toHaveCSS('opacity', '1');
    const detail = page.getByRole('region', { name: 'Selected change' });
    await expect(detail).toHaveCSS('opacity', '1');
    const heading = detail.getByRole('heading', { name: 'Broad Street Mall' });
    await heading.scrollIntoViewIfNeeded();
    await expect(heading).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    const workspace = page.locator('.workspace');
    await workspace.screenshot({ path: info.outputPath('touch-selected-320-200.png') });
    const source = detail.getByRole('link', { name: 'Broad Street Mall officer report', exact: true }).first();
    await source.scrollIntoViewIfNeeded();
    await expect(source).toBeInViewport();
    await workspace.screenshot({ path: info.outputPath('touch-evidence-320-200.png') });
  });
});
