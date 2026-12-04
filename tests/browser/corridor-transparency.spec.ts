import { expect, test } from './browser-test';

test('Friar Street keeps the street background visible through its corridor in each interaction state', async ({ page }, info) => {
  await page.setViewportSize({ width: 1320, height: 820 });
  await page.goto('/');
  const map = page.getByLabel('Interactive map of indicative locations');
  const corridor = map.getByRole('button', { name: 'Select Friar Street enhancements on map' });
  await expect(map.locator('img.leaflet-tile-loaded').first()).toBeVisible();
  await expect(map.getByText('Indicative corridor', { exact: true })).toBeVisible();

  const checkCorridor = async (state: string) => {
    const stroke = await corridor.evaluate(element => {
      const style = getComputedStyle(element);
      return { opacity: Number(style.strokeOpacity), width: parseFloat(style.strokeWidth), dash: style.strokeDasharray, filter: style.filter };
    });
    expect(stroke.opacity).toBeGreaterThan(.2);
    expect(stroke.opacity).toBeLessThan(.65);
    expect(stroke.width).toBeGreaterThanOrEqual(12);
    expect(stroke.dash).not.toBe('none');
    expect(stroke.filter).toBe('none');
    await map.screenshot({ path: info.outputPath('corridor-' + state + '.png') });
    return stroke;
  };

  const resting = await checkCorridor('rest');
  const point = await corridor.evaluate((path: SVGPathElement) => {
    const pixel = path.getPointAtLength(4).matrixTransform(path.getScreenCTM()!);
    return { x: pixel.x, y: pixel.y };
  });
  await page.mouse.move(point.x, point.y);
  const hovered = await checkCorridor('hover');
  expect(hovered.opacity).toBeGreaterThan(resting.opacity);

  await page.getByRole('heading', { name: 'Reading proposals' }).hover();
  await map.focus();
  for (let step = 0; step < 8; step++) {
    await page.keyboard.press('Tab');
    if (await corridor.evaluate(element => element === document.activeElement)) break;
  }
  await expect(corridor).toBeFocused();
  const focused = await checkCorridor('focus');
  expect(focused.opacity).toBeGreaterThan(resting.opacity);
  await page.keyboard.press('Enter');
  await expect(corridor).toHaveAttribute('aria-pressed', 'true');
  const selected = await checkCorridor('selected');
  expect(selected.width).toBeGreaterThan(hovered.width);
});

test.describe('corridor touch selection', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 320, height: 800 } });

  test('touching a gap between corridor dashes selects its evidence at 200% text', async ({ page }, info) => {
    await page.goto('/');
    await page.addStyleTag({ content: ':root { font-size: 200%; }' });
    const corridor = page.getByRole('button', { name: 'Select Friar Street enhancements on map' });
    await expect(corridor).toBeVisible();
    await corridor.scrollIntoViewIfNeeded();
    const point = await corridor.evaluate((path: SVGPathElement) => {
      const position = path.getPointAtLength(14);
      const pixel = position.matrixTransform(path.getScreenCTM()!);
      return { x: pixel.x, y: pixel.y, painted: path.isPointInStroke(position) };
    });
    expect(point.painted).toBe(false);
    await page.touchscreen.tap(point.x, point.y);
    await expect(corridor).toHaveAttribute('aria-pressed', 'true');
    expect(await corridor.evaluate(element => Number(getComputedStyle(element).strokeOpacity))).toBeLessThan(.65);
    await expect(page.getByRole('heading', { name: 'Friar Street enhancements' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await page.screenshot({ path: info.outputPath('corridor-touch-320-200.png') });
  });
});
