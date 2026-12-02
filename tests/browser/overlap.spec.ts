import { expect, test } from './browser-test';

test('synthetic overlapping locations offer every candidate and emphasise the chosen area', async ({ page }) => {
  await page.goto('/tests/browser/fixtures/harness.html');
  const lower = page.getByRole('button', { name: 'Select Synthetic overlap A on map' });
  const top = page.getByRole('button', { name: 'Select Synthetic overlap B on map' });
  await top.click();
  const choices = page.getByRole('region', { name: 'Overlapping locations' });
  await expect(choices.getByRole('button', { name: 'Synthetic overlap A', exact: true })).toBeVisible();
  await expect(choices.getByRole('button', { name: 'Synthetic overlap B', exact: true })).toBeVisible();
  await choices.getByRole('button', { name: 'Synthetic overlap A', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Selected change' }).getByRole('heading', { name: 'Synthetic overlap A', exact: true })).toBeVisible();
  await expect(lower).toHaveAttribute('aria-pressed', 'true');
  await expect(top).toHaveAttribute('aria-pressed', 'false');
  const selectedFill = await lower.evaluate(element => Number(getComputedStyle(element).fillOpacity));
  const otherFill = await top.evaluate(element => Number(getComputedStyle(element).fillOpacity));
  expect(selectedFill).toBeGreaterThan(otherFill);
  expect(selectedFill).toBeLessThan(1);
});
