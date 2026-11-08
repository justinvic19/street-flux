import { expect, test } from '@playwright/test';

test('synthetic overlapping locations offer every candidate and keep fills opaque', async ({ page }) => {
  await page.goto('/tests/browser/fixtures/harness.html');
  const top = page.getByRole('button', { name: 'Select Synthetic overlap B on map' });
  await top.click();
  const choices = page.getByRole('region', { name: 'Overlapping locations' });
  await expect(choices.getByRole('button', { name: 'Synthetic overlap A', exact: true })).toBeVisible();
  await expect(choices.getByRole('button', { name: 'Synthetic overlap B', exact: true })).toBeVisible();
  await choices.getByRole('button', { name: 'Synthetic overlap A', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Selected change' }).getByRole('heading', { name: 'Synthetic overlap A', exact: true })).toBeVisible();
  await expect(top).toHaveAttribute('fill-opacity', '1');
});
