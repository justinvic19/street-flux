import { expect, test } from './browser-test';

test.describe('phone workspace', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });

  test('a phone resident selects a mark and can collapse the sheet at the same zoom', async ({ page }, info) => {
    await page.goto('/');
    const map = page.getByLabel('Interactive map of indicative locations');
    const mark = page.getByRole('button', { name: 'Select Hexagon Studio Theatre on map' });
    const detail = page.getByRole('region', { name: 'Selected change' });
    const collapse = page.getByRole('button', { name: 'Hide changes' });
    const expand = page.getByRole('button', { name: 'Show details' });
    const theatre = page.getByRole('button', { name: 'Hexagon Studio Theatre', exact: true });
    const attribution = page.getByRole('link', { name: 'OpenStreetMap contributors' });

    await expect(map).toBeVisible();
    await expect(collapse).toBeVisible();
    expect((await map.boundingBox())!.height).toBeGreaterThan(844 / 2);
    const markWidth = await mark.evaluate((shape: SVGGraphicsElement) => shape.getBBox().width);
    await mark.tap();
    await expect(detail.getByRole('heading', { name: 'Hexagon Studio Theatre' })).toBeInViewport();
    await expect(detail).toBeFocused();
    await expect.poll(async () => {
      const box = (await mark.boundingBox())!;
      return box.y + box.height;
    }).toBeLessThan((await collapse.boundingBox())!.y);
    await mark.click({ trial: true, timeout: 3000 });
    await attribution.click({ trial: true });
    expect(await mark.evaluate((shape: SVGGraphicsElement) => shape.getBBox().width)).toBe(markWidth);
    await page.screenshot({ path: info.outputPath('phone-detail.png') });

    const position = await mark.boundingBox();
    await collapse.press('Enter');
    await expect(expand).toBeFocused();
    await expect(detail).toBeHidden();
    await expect(mark).toHaveAttribute('aria-pressed', 'true');
    expect((await mark.boundingBox())!.y).toBeCloseTo(position!.y, 0);
    await attribution.click({ trial: true });
    await page.screenshot({ path: info.outputPath('phone-map.png') });

    await expand.tap();
    await expect(detail).toBeFocused();
    await page.getByRole('button', { name: 'Back to all changes' }).press('Enter');
    await expect(theatre).toBeFocused();
    await expect(theatre).toHaveAttribute('aria-pressed', 'true');
    expect(await mark.evaluate((shape: SVGGraphicsElement) => shape.getBBox().width)).toBe(markWidth);
  });

  test('reopening evidence and returning to the list preserve deliberate offscreen exploration', async ({ page }) => {
    await page.goto('/');
    const map = page.getByLabel('Interactive map of indicative locations');
    const mark = page.getByRole('button', { name: 'Select Hexagon Studio Theatre on map' });
    const theatre = page.getByRole('button', { name: 'Hexagon Studio Theatre', exact: true });
    await theatre.tap();
    await page.getByRole('button', { name: 'Zoom to selected location' }).tap();
    await map.scrollIntoViewIfNeeded();
    const canvas = (await map.boundingBox())!;
    const initial = (await mark.boundingBox())!;
    const start = { x: canvas.x + canvas.width - 25, y: canvas.y + 80 };
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + canvas.x - 8 - initial.x - initial.width, start.y, { steps: 18 });
    await page.mouse.up();
    await expect(mark).not.toBeInViewport();
    const pannedX = (await mark.boundingBox())!.x;

    const collapse = page.getByRole('button', { name: 'Hide changes' });
    await collapse.press('Enter');
    await page.getByRole('button', { name: 'Show details' }).tap();
    await expect(page.getByRole('region', { name: 'Selected change' })).toBeFocused();
    await expect(mark).not.toBeInViewport();
    expect((await mark.boundingBox())!.x).toBeCloseTo(pannedX, 0);

    await collapse.press('Enter');
    await page.getByRole('button', { name: 'Show list' }).tap();
    await expect(theatre).toBeFocused();
    await expect(theatre).toHaveAttribute('aria-pressed', 'true');
    await expect(mark).toHaveAttribute('aria-pressed', 'true');
    expect((await mark.boundingBox())!.x).toBeCloseTo(pannedX, 0);

    await theatre.press('Enter');
    await expect(mark).toBeInViewport();
    await mark.click({ trial: true, timeout: 3000 });
  });

  test('expanding clears an obscured mark and rotation keeps the selected evidence and scale', async ({ page }, info) => {
    await page.goto('/');
    const map = page.getByLabel('Interactive map of indicative locations');
    const mark = page.getByRole('button', { name: 'Select Hexagon Studio Theatre on map' });
    const detail = page.getByRole('region', { name: 'Selected change' });
    const collapse = page.getByRole('button', { name: 'Hide changes' });
    const expand = page.getByRole('button', { name: 'Show details' });
    await mark.tap();
    await page.getByRole('button', { name: 'Zoom to selected location' }).tap();
    await page.getByRole('button', { name: 'Zoom out', exact: true }).tap();
    await page.evaluate(() => window.scrollTo(0, 0));
    const sheetTop = (await collapse.boundingBox())!.y;

    await collapse.tap();
    const canvas = (await map.boundingBox())!;
    const position = (await mark.boundingBox())!;
    const start = { x: canvas.x + canvas.width - 25, y: canvas.y + 130 };
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x, start.y + sheetTop + 30 - position.y, { steps: 18 });
    await page.mouse.up();
    await expect.poll(async () => (await mark.boundingBox())!.y).toBeGreaterThan(sheetTop);
    await mark.click({ trial: true, timeout: 3000 });
    const zoomedWidth = await mark.evaluate((shape: SVGGraphicsElement) => shape.getBBox().width);

    await expand.press('Enter');
    await expect(detail).toBeFocused();
    await expect.poll(async () => {
      const box = (await mark.boundingBox())!;
      return box.y + box.height;
    }).toBeLessThan((await collapse.boundingBox())!.y);
    await mark.click({ trial: true, timeout: 3000 });

    const horizontalOffset = async () => {
      const frame = (await map.boundingBox())!;
      const box = (await mark.boundingBox())!;
      return box.x + box.width / 2 - (frame.x + frame.width / 2);
    };
    const portraitOffset = await horizontalOffset();
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(collapse).toBeVisible();
    await expect(detail.getByRole('heading', { name: 'Hexagon Studio Theatre' })).toBeVisible();
    await expect(mark).toHaveAttribute('aria-pressed', 'true');
    await mark.click({ trial: true, timeout: 3000 });
    expect(await mark.evaluate((shape: SVGGraphicsElement) => shape.getBBox().width)).toBe(zoomedWidth);
    expect(Math.abs(await horizontalOffset() - portraitOffset)).toBeLessThan(2);
    await page.getByRole('link', { name: 'OpenStreetMap contributors' }).click({ trial: true });
    await page.screenshot({ path: info.outputPath('phone-landscape.png') });
    await collapse.press('Enter');
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(expand).toBeFocused();
    await expect(detail).toBeHidden();
    await expect(mark).toHaveAttribute('aria-pressed', 'true');
    await mark.click({ trial: true, timeout: 3000 });
    expect(await mark.evaluate((shape: SVGGraphicsElement) => shape.getBBox().width)).toBe(zoomedWidth);
  });

  test('320px and doubled text leave source, coverage and panel controls reachable', async ({ page }, info) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/');
    await page.addStyleTag({ content: ':root { font-size: 200%; }' });
    await page.getByRole('button', { name: 'Hexagon Studio Theatre', exact: true }).press('Enter');
    const detail = page.getByRole('region', { name: 'Selected change' });
    await expect(detail).toBeFocused();
    const sources = detail.getByRole('region', { name: 'Sources and interpretation' });
    const report = sources.getByRole('link', { name: 'Hexagon variation officer report', exact: true });
    await report.focus();
    await expect(report).toBeInViewport({ ratio: 1 });
    await report.click({ trial: true });
    await page.screenshot({ path: info.outputPath('phone-320-200-source.png') });

    const collapse = page.getByRole('button', { name: 'Hide changes' });
    await collapse.press('Enter');
    const expand = page.getByRole('button', { name: 'Show details' });
    await expect(expand).toBeFocused();
    await expand.click({ trial: true });
    const list = page.getByRole('button', { name: 'Show list' });
    await list.click({ trial: true });
    await page.screenshot({ path: info.outputPath('phone-320-200-collapsed.png') });
    await list.tap();
    await expect(page.getByRole('button', { name: 'Hexagon Studio Theatre', exact: true })).toBeFocused();
    const coverage = page.getByRole('link', { name: 'Agenda check status' });
    await coverage.press('Enter');
    await expect(page.getByText('Loading saved committee check status…')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Reading committee agenda discovery' })).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
});

test.describe('short phone workspace', () => {
  test.use({ hasTouch: true, isMobile: true, reducedMotion: 'reduce' });

  for (const height of [480, 568]) {
    test(`a 320×${height} phone with doubled text fits the selected location above attribution`, async ({ page }, info) => {
      await page.setViewportSize({ width: 320, height });
      await page.goto('/');
      await page.addStyleTag({ content: ':root { font-size: 200%; }' });
      await page.getByRole('button', { name: 'Hexagon Studio Theatre', exact: true }).press('Enter');
      await page.getByRole('button', { name: 'Zoom to selected location' }).press('Enter');

      const map = page.getByLabel('Interactive map of indicative locations');
      const attribution = page.getByRole('link', { name: 'OpenStreetMap contributors' });
      const mark = page.getByRole('button', { name: 'Select Hexagon Studio Theatre on map' });
      await map.evaluate(canvas => canvas.scrollIntoView({ block: 'start' }));
      await expect(mark).toHaveAttribute('aria-pressed', 'true');
      // Wait for the mark to be stable and reachable before measuring its fitted position.
      await mark.click({ trial: true });

      const canvas = (await map.boundingBox())!;
      const location = (await mark.boundingBox())!;
      const credit = (await attribution.boundingBox())!;
      expect(location.x).toBeGreaterThanOrEqual(canvas.x);
      expect(location.x + location.width).toBeLessThanOrEqual(canvas.x + canvas.width);
      expect(location.y).toBeGreaterThanOrEqual(canvas.y);
      expect(location.y + location.height).toBeLessThanOrEqual(credit.y);
      await attribution.click({ trial: true });
      await page.screenshot({ path: info.outputPath(`phone-320-${height}-200-selection.png`) });

      const source = page.getByRole('link', { name: 'Hexagon variation officer report', exact: true });
      await source.focus();
      await expect(source).toBeInViewport({ ratio: 1 });
      await source.click({ trial: true });
      await expect(page.getByRole('button', { name: 'Hide changes' })).toHaveAttribute('aria-expanded', 'true');
    });
  }
});

test('widening a collapsed detail moves focus from Show list to the persistent panel toggle', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Hexagon Studio Theatre', exact: true }).press('Enter');
  await page.getByRole('button', { name: 'Hide changes' }).press('Enter');
  await expect(page.getByRole('button', { name: 'Show details' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Show list' })).toBeFocused();

  await page.setViewportSize({ width: 900, height: 600 });
  const toggle = page.getByRole('button', { name: 'Open changes panel' });
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('region', { name: 'Selected change' }).getByRole('heading', { name: 'Hexagon Studio Theatre' })).toBeInViewport();
});
