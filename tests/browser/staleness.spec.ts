import { expect, test } from '@playwright/test';

test('past theatre target retains its dated report without implying current construction', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2028-01-01T12:00:00Z'));
  await page.goto('/');
  await page.getByRole('button', { name: 'Hexagon Studio Theatre', exact: true }).click();

  const detail = page.getByRole('region', { name: 'Selected change' });
  // Checked specification: S5 reported roof/walkway progress on 7 October 2026,
  // with a spring 2027 opening target. Acceptance example 4 leaves the outcome unknown.
  await expect(detail.getByRole('paragraph').filter({ hasText: 'On 7 October 2026, the council reported' })).toHaveText(
    'On 7 October 2026, the council reported the roof and connecting walkway in place for a new studio beside the existing Hexagon. That report gave an opening target of spring 2027.',
  );
  await expect(detail.getByText('Past target; outcome unverified', { exact: true })).toBeVisible();
  await expect(detail.getByText('Opening target: spring 2027', { exact: true })).toBeVisible();
  await expect(detail.getByText('Work reported · 7 October 2026', { exact: true })).toBeVisible();
});
