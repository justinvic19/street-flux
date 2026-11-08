import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('keyboard selection preserves focus and announces the selection; evidence and participation pass axe', async ({ page }) => {
  await page.goto('/');
  const choice = page.getByRole('button', { name: 'Hexagon Studio Theatre', exact: true });
  await choice.focus(); await page.keyboard.press('Enter');
  await expect(choice).toBeFocused();
  await expect(choice).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('status')).toContainText('Selected: Hexagon Studio Theatre');
  const mapChoice = page.getByRole('button', { name: 'Select Broad Street Mall on map' });
  await mapChoice.focus(); await page.keyboard.press('Space');
  await expect(mapChoice).toBeFocused();
  await expect(mapChoice).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('region', { name: 'Selected change' }).getByRole('heading', { name: 'Broad Street Mall', exact: true })).toBeVisible();
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);
});

test('320px reflow and 200% text leave the complete list, history and participation readable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Hexagon Studio Theatre', exact: true }).click();
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });
  await expect(page.getByRole('heading', { name: 'History and earlier versions' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'View council invitation', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/narrow-200.png', fullPage: true });
});

test('unavailable map leaves list selection, evidence and official links usable', async ({ page }) => {
  await page.route('**/MapView.tsx*', route => route.abort());
  await page.goto('/');
  await expect(page.getByText(/Map unavailable\. All changes/)).toBeVisible();
  await page.getByRole('button', { name: 'Friar Street enhancements', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Selected change' }).getByText('Timing unknown', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'View council invitation', exact: true })).toBeVisible();
});
