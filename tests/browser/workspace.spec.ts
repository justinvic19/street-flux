import { expect, test } from './browser-test';

test('the desktop map dominates the opening view and the evidence panel reopens with selection intact', async ({ page }) => {
  await page.setViewportSize({ width: 1320, height: 900 });
  await page.goto('/');
  const map = page.getByLabel('Interactive map of indicative locations');
  await expect(map).toBeVisible();
  const frame = (await map.boundingBox())!;
  expect(frame.y).toBeLessThan(180);
  expect(frame.width * frame.height).toBeGreaterThan(1320 * 900 * 0.6);
  await expect(page.getByText(/Coverage is incomplete:/)).toBeInViewport();
  await expect(page.getByRole('link', { name: 'Agenda check status' })).toBeInViewport();

  const list = page.getByRole('region', { name: 'Choose a change' });
  const detail = page.getByRole('region', { name: 'Selected change' });
  const theatre = list.getByRole('button', { name: 'Hexagon Studio Theatre', exact: true });
  const mark = page.getByRole('button', { name: 'Select Hexagon Studio Theatre on map' });
  const close = page.getByRole('button', { name: 'Close changes panel' });
  const reopen = page.getByRole('button', { name: 'Open changes panel' });
  await theatre.press('Enter');
  await expect(list).toBeHidden();
  await expect(detail).toBeFocused();
  await expect(detail.getByRole('heading', { name: 'Hexagon Studio Theatre' })).toBeInViewport();
  await close.press('Enter');
  await expect(reopen).toBeFocused();
  await expect(detail).toBeHidden();
  await expect(mark).toHaveAttribute('aria-pressed', 'true');
  await reopen.press('Enter');
  await expect(detail).toBeFocused();
  await expect(detail.getByRole('heading', { name: 'Hexagon Studio Theatre' })).toBeInViewport();
  await page.getByRole('button', { name: 'Back to all changes' }).press('Enter');
  await expect(theatre).toBeFocused();
  await expect(theatre).toHaveAttribute('aria-pressed', 'true');
  await expect(mark).toHaveAttribute('aria-pressed', 'true');
});

test('opening the panel reveals an obscured selection without changing scale', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const mark = page.getByRole('button', { name: 'Select Hexagon Studio Theatre on map' });
  const toggle = page.getByRole('button', { name: 'Close changes panel' });
  await page.getByRole('button', { name: 'Hexagon Studio Theatre', exact: true }).click();
  await page.getByRole('button', { name: 'Zoom to selected location' }).click();
  const panelLeft = (await page.getByRole('region', { name: 'Selected change' }).boundingBox())!.x;
  await toggle.click();

  const original = (await mark.boundingBox())!;
  const start = { x: 370, y: 270 };
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + panelLeft + 45 - original.x, start.y, { steps: 18 });
  await page.mouse.up();
  await expect.poll(async () => (await mark.boundingBox())!.x).toBeGreaterThan(panelLeft);
  await expect(mark).toBeInViewport();

  await page.getByRole('button', { name: 'Open changes panel' }).press('Enter');
  await expect(mark).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => {
    const box = (await mark.boundingBox())!;
    return box.x + box.width;
  }).toBeLessThan(panelLeft);
  expect(Math.abs((await mark.boundingBox())!.width - original.width)).toBeLessThan(2);
});

test('resizing the workspace preserves the explored scale and keeps map controls reachable', async ({ page }) => {
  await page.setViewportSize({ width: 1320, height: 900 });
  await page.goto('/');
  const mark = page.getByRole('button', { name: 'Select Hexagon Studio Theatre on map' });
  await page.getByRole('button', { name: 'Hexagon Studio Theatre', exact: true }).click();
  await page.getByRole('button', { name: 'Zoom to selected location' }).click();
  const initial = (await mark.boundingBox())!;
  await page.getByRole('button', { name: 'Back to all changes' }).click();
  expect((await mark.boundingBox())!.x).toBeCloseTo(initial.x, 0);
  await page.setViewportSize({ width: 930, height: 800 });
  await expect(mark).toBeInViewport();
  await expect.poll(async () => Math.abs((await mark.boundingBox())!.width - initial.width)).toBeLessThan(2);
  const attribution = page.getByRole('link', { name: 'OpenStreetMap contributors' });
  await attribution.click({ trial: true });
  await page.getByRole('button', { name: 'Show all locations' }).click();
  await expect.poll(async () => (await mark.boundingBox())!.width).toBeLessThan(initial.width);
});

test('closing the panel retains a map view panned away from the selection', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const map = page.getByLabel('Interactive map of indicative locations');
  const mark = page.getByRole('button', { name: 'Select Hexagon Studio Theatre on map' });
  await page.getByRole('button', { name: 'Hexagon Studio Theatre', exact: true }).click();
  await page.getByRole('button', { name: 'Zoom to selected location' }).click();
  const mapBox = (await map.boundingBox())!;
  const original = (await mark.boundingBox())!;
  const start = { x: 580, y: 250 };
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + mapBox.x - 40 - original.x, start.y, { steps: 12 });
  await page.mouse.up();
  await expect.poll(async () => (await mark.boundingBox())!.x).toBeLessThan(mapBox.x);
  const panned = (await mark.boundingBox())!;
  await page.getByRole('button', { name: 'Close changes panel' }).press('Enter');
  await expect(mark).toHaveAttribute('aria-pressed', 'true');
  expect((await mark.boundingBox())!.x).toBeCloseTo(panned.x, 0);
});

test('the desktop overview keeps the selected corridor clear of the evidence panel', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1080 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Friar Street enhancements', exact: true }).click();
  const mark = page.getByRole('button', { name: 'Select Friar Street enhancements on map' });
  const detail = page.getByRole('region', { name: 'Selected change' });
  await expect.poll(async () => {
    const box = (await mark.boundingBox())!;
    return box.x + box.width;
  }).toBeLessThan((await detail.boundingBox())!.x);
});

test('tabbing to a map mark behind the open panel reveals its focus at the same scale', async ({ page }, info) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const mark = page.getByRole('button', { name: 'Select Hexagon Studio Theatre on map' });
  await page.getByRole('button', { name: 'Hexagon Studio Theatre', exact: true }).click();
  await page.getByRole('button', { name: 'Zoom to selected location' }).click();
  const detail = page.getByRole('region', { name: 'Selected change' });
  const panelLeft = (await detail.boundingBox())!.x;
  const original = (await mark.boundingBox())!;
  const width = await mark.evaluate((shape: SVGGraphicsElement) => shape.getBBox().width);
  const start = { x: 370, y: 270 };
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + panelLeft + 36 - original.x, start.y, { steps: 18 });
  await page.mouse.up();
  await expect.poll(async () => (await mark.boundingBox())!.x).toBeGreaterThan(panelLeft);

  await page.getByLabel('Interactive map of indicative locations').focus();
  for (let step = 0; step < 8; step++) {
    await page.keyboard.press('Tab');
    if (await mark.evaluate(element => element === document.activeElement)) break;
  }
  await expect(mark).toBeFocused();
  await expect.poll(async () => {
    const box = (await mark.boundingBox())!;
    return box.x + box.width;
  }).toBeLessThan(panelLeft);
  await mark.click({ trial: true });
  expect(await mark.evaluate((shape: SVGGraphicsElement) => shape.getBBox().width)).toBe(width);
  await page.screenshot({ path: info.outputPath('desktop-visible-map-focus.png') });
  await page.keyboard.press('Enter');
  await expect(detail).toBeFocused();
});

test('back to the narrow list keeps the map where the resident panned it', async ({ page }, info) => {
  await page.setViewportSize({ width: 640, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const map = page.getByLabel('Interactive map of indicative locations');
  const mark = page.getByRole('button', { name: 'Select Hexagon Studio Theatre on map' });
  const card = page.getByRole('button', { name: 'Hexagon Studio Theatre', exact: true });
  await card.click();
  await page.getByRole('button', { name: 'Zoom to selected location' }).click();
  await map.scrollIntoViewIfNeeded();
  const mapBox = (await map.boundingBox())!;
  const original = (await mark.boundingBox())!;
  const start = { x: mapBox.x + mapBox.width - 65, y: mapBox.y + 85 };
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + mapBox.x - 40 - original.x, start.y, { steps: 18 });
  await page.mouse.up();
  await expect.poll(async () => (await mark.boundingBox())!.x).toBeLessThan(mapBox.x);
  const pannedX = (await mark.boundingBox())!.x;

  await page.getByRole('button', { name: 'Back to all changes' }).press('Enter');
  await expect(card).toBeFocused();
  await expect(card).toHaveAttribute('aria-pressed', 'true');
  await expect(mark).toHaveAttribute('aria-pressed', 'true');
  // Wait for the layout and its resize observers to settle after the panel changes height.
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  expect((await mark.boundingBox())!.x).toBeCloseTo(pannedX, 0);
  await page.screenshot({ path: info.outputPath('narrow-list-unchanged-map.png'), fullPage: true });
});

test('enlarged desktop text leaves the map controls clear of the evidence panel', async ({ page }, info) => {
  await page.setViewportSize({ width: 840, height: 900 });
  await page.goto('/');
  await page.addStyleTag({ content: ':root { font-size: 200% }' });
  await page.getByRole('button', { name: 'Hexagon Studio Theatre', exact: true }).press('Enter');
  await expect(page.getByRole('region', { name: 'Selected change' })).toBeFocused();
  const zoom = page.getByRole('button', { name: 'Zoom to selected location' });
  const overview = page.getByRole('button', { name: 'Show all locations' });
  const obscured: string[] = [];
  for (const control of [overview, zoom]) {
    const reachable = await control.evaluate(element => {
      const rect = element.getBoundingClientRect();
      return element.contains(document.elementFromPoint(rect.right - .5, rect.top + rect.height / 2));
    });
    if (!reachable) obscured.push((await control.textContent())!);
  }
  expect(obscured).toEqual([]);

  const mark = page.getByRole('button', { name: 'Select Hexagon Studio Theatre on map' });
  await zoom.click();
  const zoomed = (await mark.boundingBox())!.width;
  await overview.click();
  await expect.poll(async () => (await mark.boundingBox())!.width).toBeLessThan(zoomed);
  await page.getByRole('link', { name: 'OpenStreetMap contributors' }).click({ trial: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(840);
  await page.screenshot({ path: info.outputPath('desktop-controls-840-200.png') });
});
