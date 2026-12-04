import { expect, test } from './browser-test';
import AxeBuilder from '@axe-core/playwright';

test('keyboard selection focuses the evidence and announces the selection; evidence and participation pass axe', async ({ page }) => {
  await page.goto('/');
  const choice = page.getByRole('button', { name: 'Hexagon Studio Theatre', exact: true });
  await choice.focus(); await page.keyboard.press('Enter');
  const detail = page.getByRole('region', { name: 'Selected change' });
  await expect(detail).toBeFocused();
  await expect(page.getByRole('status').filter({ hasText: 'Selected:' })).toContainText('Selected: Hexagon Studio Theatre');
  const mapChoice = page.getByRole('button', { name: 'Select Broad Street Mall on map' });
  await mapChoice.focus(); await page.keyboard.press('Space');
  await expect(detail).toBeFocused();
  await expect(mapChoice).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('region', { name: 'Selected change' }).getByRole('heading', { name: 'Broad Street Mall', exact: true })).toBeVisible();
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);
});

test('320px reflow and 200% text leave the complete list, history and participation readable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Hexagon Studio Theatre', exact: true }).click();
  await page.addStyleTag({ content: ':root { font-size: 200%; }' });
  await expect(page.locator('html')).toHaveCSS('font-size', '32px');
  await page.getByRole('button', { name: 'Back to all changes' }).click();
  for (const name of ['Friar Street enhancements', 'Broad Street Mall', 'Hexagon Studio Theatre']) {
    await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
  }
  await page.getByRole('button', { name: 'Hexagon Studio Theatre', exact: true }).click();
  await page.getByRole('button', { name: 'Zoom to selected location', exact: true }).click();
  await page.getByRole('button', { name: 'Show all locations', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'History and earlier versions' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'View council invitation', exact: true })).toBeVisible();
  await page.screenshot({ path: 'test-results/narrow-200.png', fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('unavailable map leaves list selection, evidence and official links usable', async ({ page }) => {
  await page.route('**/MapView.tsx*', route => route.abort());
  await page.goto('/');
  await expect(page.getByText(/Map unavailable\. All changes/)).toBeVisible();
  await page.getByRole('button', { name: 'Friar Street enhancements', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Selected change' }).getByText('Timing unknown', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'View council invitation', exact: true })).toBeVisible();
});

test.describe('design context on a narrow touch screen', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 800 } });

  test('design links remain readable and keyboard reachable at 200% when the map fails', async ({ page }) => {
    await page.route('**/MapView.tsx*', route => route.abort());
    await page.goto('/');
    await expect(page.getByText(/Map unavailable\. All changes/)).toBeVisible();
    await page.addStyleTag({ content: ':root { font-size: 200%; }' });
    await expect(page.locator('html')).toHaveCSS('font-size', '32px');
    await page.getByRole('button', { name: 'Hexagon Studio Theatre', exact: true }).tap();
    const detail = page.getByRole('region', { name: 'Selected change' });
    await expect(detail).toBeFocused();
    const context = detail.getByRole('region', { name: 'Design context' });
    const project = context.getByRole('link', { name: 'Council Hexagon project page — revised proposals' });
    const construction = context.getByRole('link', { name: 'Theatre roof and walkway construction update' });
    const report = context.getByRole('link', { name: 'Hexagon variation report PL/24/1392 — revised proposal drawings' });
    await project.focus();
    await page.keyboard.press('Tab');
    await expect(construction).toBeFocused();
    await expect(construction).toBeInViewport();
    await page.keyboard.press('Tab');
    await expect(report).toBeFocused();
    await expect(report).toBeInViewport();
    await expect(context.getByText('Printed pp.3–4, sections 3.1–3.6')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);
  });
});
