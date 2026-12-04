import { expect, test } from './browser-test';

test('Friar Street has a thinner translucent corridor at overview scale in each interaction state', async ({ page }, info) => {
  await page.setViewportSize({ width: 1320, height: 820 });
  await page.goto('/');
  const map = page.getByLabel('Interactive map of indicative locations');
  const corridor = map.getByRole('button', { name: 'Select Friar Street enhancements on map' });
  await expect(map.locator('img.leaflet-tile-loaded').first()).toBeVisible();
  await expect(map.getByText('Indicative corridor', { exact: true })).toBeVisible();

  const checkCorridor = async (scale: string, state: string) => {
    const stroke = await corridor.evaluate(element => {
      const style = getComputedStyle(element);
      return { opacity: Number(style.strokeOpacity), width: parseFloat(style.strokeWidth), color: style.stroke, dash: style.strokeDasharray, filter: style.filter };
    });
    expect(stroke.opacity).toBeGreaterThan(.2);
    expect(stroke.opacity).toBeLessThan(.65);
    expect(stroke.width).toBeGreaterThanOrEqual(3);
    expect(stroke.width).toBeLessThanOrEqual(17);
    expect(stroke.dash).not.toBe('none');
    expect(stroke.filter).toBe('none');
    await map.screenshot({ path: info.outputPath(`corridor-${scale}-${state}.png`) });
    return stroke;
  };

  const corridorPoint = () => corridor.evaluate((path: SVGPathElement) => {
    const pixel = path.getPointAtLength(4).matrixTransform(path.getScreenCTM()!);
    return { x: pixel.x, y: pixel.y };
  });
  const moveOffMap = () => page.getByRole('heading', { name: 'Reading proposals' }).hover();
  const checkStates = async (scale: string) => {
    await moveOffMap();
    const resting = await checkCorridor(scale, 'rest');
    const point = await corridorPoint();
    await page.mouse.move(point.x, point.y);
    const hovered = await checkCorridor(scale, 'hover');
    expect(hovered.opacity).toBeGreaterThan(resting.opacity);
    expect(hovered.width).toBeGreaterThan(resting.width);

    await moveOffMap();
    await map.focus();
    for (let step = 0; step < 8; step++) {
      await page.keyboard.press('Tab');
      if (await corridor.evaluate(element => element === document.activeElement)) break;
    }
    await expect(corridor).toBeFocused();
    const focused = await checkCorridor(scale, 'focus');
    expect(focused.opacity).toBeGreaterThan(resting.opacity);
    await page.keyboard.press('Enter');
    await expect(corridor).toHaveAttribute('aria-pressed', 'true');
    await map.focus();
    const selected = await checkCorridor(scale, 'selected');
    expect(selected.width).toBeGreaterThan(hovered.width);
    expect(focused.color).not.toBe(selected.color);
    return { resting, hovered, focused, selected };
  };

  const overview = await checkStates('overview');
  await page.reload();
  const span = async () => (await corridor.boundingBox())!.width;
  const overviewSpan = await span();
  const point = await corridorPoint();
  await page.mouse.move(point.x, point.y);
  await page.mouse.wheel(0, -240);
  await expect.poll(span).toBeGreaterThan(overviewSpan * 2);
  const street = await checkStates('street');
  for (const state of ['resting', 'hovered', 'focused', 'selected'] as const) {
    expect(overview[state].width, state).toBeLessThan(street[state].width);
  }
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
