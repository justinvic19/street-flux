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
