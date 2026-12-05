import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './browser-test';

const harness = '/tests/browser/fixtures/harness.html?case=design-image';
const alt = 'A blue synthetic pavilion beside a pale path.';
const unverifiedRights = 'Embedding permission and image credit are unverified.';

test('synthetic permitted design image and its context are equivalent after list and map selection', async ({ page }) => {
  await page.goto(harness);
  await page.getByRole('button', { name: 'Synthetic proposal', exact: true }).click();
  const design = page.getByRole('region', { name: 'Design context' });
  const image = design.getByRole('img', { name: alt });
  await expect(image).toBeVisible();
  await expect(image).toHaveJSProperty('naturalWidth', 480);
  await expect(image).toHaveAttribute('src', /^data:image\/png;base64,/);
  await expect(design).toContainText('Proposal visualisation · Synthetic pavilion revision B');
  await expect(design).toContainText('Synthetic example: the proposal shows a pavilion beside a path.');
  await expect(design).toContainText('Synthetic example only. The design does not establish construction or a boundary.');
  await expect(design).toContainText('Credit: StreetFlux test fixture author');
  await expect(design).toContainText('Synthetic fixture permitted for local StreetFlux display and test redistribution.');
  await expect(design.getByRole('link', { name: 'Image reuse evidence' })).toHaveAttribute('href', 'https://example.org/evidence#reuse');
  await expect(design.getByRole('link', { name: 'Synthetic proposal design report' })).toHaveAttribute('href', 'https://example.org/evidence');
  await expect(design).toContainText('Published or updated: 8 January 2025');
  await expect(design).toContainText('Design or event date: 7 January 2025');
  await expect(design).toContainText('Source record checked: 1 November 2026 · Design evidence recorded: 2 December 2026');
  await expect(design).toContainText('Image reuse checked: 3 December 2026');
  const listText = await design.innerText();

  await page.reload();
  await expect(design).toHaveCount(0);
  const onMap = page.getByRole('button', { name: 'Select Synthetic proposal on map' });
  await expect(onMap).toHaveAttribute('aria-pressed', 'false');
  await onMap.focus();
  await page.keyboard.press('Enter');
  await expect(onMap).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('region', { name: 'Selected change' })).toBeFocused();
  await expect(design).toHaveText(listText, { useInnerText: true });
  await expect(image).toHaveJSProperty('naturalWidth', 480);
  await expect(design.getByRole('link', { name: 'Synthetic proposal design report' })).toHaveAttribute('href', 'https://example.org/evidence');
});

for (const { reason, query, rights } of [
  { reason: 'unverified reuse', query: 'permission=unverified' },
  { reason: 'conflicting candidate rights', query: 'permission=conflicting', rights: unverifiedRights },
  { reason: 'a malformed blank rights note', query: 'permission=blank', rights: unverifiedRights },
  { reason: 'a malformed null rights note', query: 'permission=null', rights: unverifiedRights },
  { reason: 'a malformed numeric rights note', query: 'permission=number', rights: unverifiedRights },
  { reason: 'a substituted local asset', query: 'asset=substituted' },
  { reason: 'matching attestations for different bytes', query: 'asset=wrong-attestation' },
  { reason: 'changed bytes at the checked path', query: 'asset=changed-bytes' },
]) {
  test(`source context stays links-only with ${reason}`, async ({ page }) => {
    const imageRequests: string[] = [];
    await page.route(/\/(?:synthetic|unchecked)-pavilion\.png$/, async route => {
      imageRequests.push(route.request().url());
      await route.abort('blockedbyclient');
    });
    await page.goto(harness + '&' + query);
    await page.getByRole('button', { name: 'Synthetic proposal', exact: true }).click();
    const design = page.getByRole('region', { name: 'Design context' });
    await expect(design.getByRole('link', { name: 'Synthetic proposal design report' })).toHaveAttribute('href', 'https://example.org/evidence');
    await expect(design).toContainText('Synthetic example: the proposal shows a pavilion beside a path.');
    await expect(design).toContainText('Synthetic pavilion revision B');
    if (rights) await expect(design).toContainText(rights);
    expect(imageRequests).toEqual([]);
    await expect(design.getByRole('img')).toHaveCount(0);
    await expect(design.getByRole('link', { name: 'Image reuse evidence' })).toHaveCount(0);
    await expect(design).not.toContainText('Synthetic fixture permitted');
  });
}

test('failed image loading retains the description, attribution and usable selected details', async ({ page }) => {
  await page.route('**/harness.html?case=design-image', async route => {
    const response = await route.fetch({ maxRedirects: 0 });
    await route.fulfill({
      response,
      headers: { ...response.headers(), 'content-security-policy': "img-src 'self' https://tile.openstreetmap.org" },
    });
  });
  await page.goto(harness);
  await page.getByRole('button', { name: 'Synthetic proposal', exact: true }).click();

  const detail = page.getByRole('region', { name: 'Selected change' });
  const design = detail.getByRole('region', { name: 'Design context' });
  await expect(design.getByRole('img')).toHaveCount(0);
  await expect(design).toContainText('Image unavailable.');
  await expect(design).toContainText(alt);
  await expect(design).toContainText('Synthetic example: the proposal shows a pavilion beside a path.');
  await expect(design).toContainText('Proposal visualisation · Synthetic pavilion revision B');
  await expect(design).toContainText('Credit: StreetFlux test fixture author');
  await expect(design).toContainText('Image reuse checked: 3 December 2026');
  await expect(design).toContainText('Design or event date: 7 January 2025');
  await expect(design.getByRole('link', { name: 'Synthetic proposal design report' })).toHaveAttribute('href', 'https://example.org/evidence');
  await expect(design.getByRole('link', { name: 'Image reuse evidence' })).toHaveAttribute('href', 'https://example.org/evidence#reuse');
  await expect(detail.getByRole('heading', { name: 'History and earlier versions' })).toBeVisible();
  await expect(detail.getByRole('link', { name: 'View council invitation' })).toBeVisible();
  await expect(detail).toBeFocused();
  await detail.getByRole('button', { name: 'Back to all changes' }).click();
  await expect(page.getByRole('button', { name: 'Synthetic proposal', exact: true })).toBeFocused();
});

test.describe('permitted design image on a narrow touch screen', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 800 } });

  test('200% text and a failed map preserve image details and links for a place with missing geometry', async ({ page }) => {
    await page.route('**/MapView.tsx*', route => route.abort());
    await page.goto(harness + '&geometry=missing');
    await expect(page.getByText(/Map unavailable\. All changes/)).toBeVisible();
    await page.addStyleTag({ content: ':root { font-size: 200%; }' });
    await expect(page.locator('html')).toHaveCSS('font-size', '32px');
    const place = page.getByRole('button', { name: 'Synthetic proposal', exact: true });
    await expect(place).toContainText('Geometry unavailable');
    await place.tap();

    const detail = page.getByRole('region', { name: 'Selected change' });
    const design = detail.getByRole('region', { name: 'Design context' });
    const image = design.getByRole('img', { name: alt });
    const report = design.getByRole('link', { name: 'Synthetic proposal design report' });
    const reuse = design.getByRole('link', { name: 'Image reuse evidence' });
    await expect(detail).toBeFocused();
    await expect(detail).toContainText('No usable geometry is available.');
    await expect(image).toHaveJSProperty('naturalWidth', 480);
    await image.scrollIntoViewIfNeeded();
    await expect(image).toBeInViewport();
    await expect(design.getByText('Synthetic example: the proposal shows a pavilion beside a path.')).toBeVisible();
    await expect(design.getByText('Credit: StreetFlux test fixture author')).toBeVisible();
    await report.focus();
    await expect(report).toBeInViewport();
    await page.keyboard.press('Tab');
    await expect(reuse).toBeFocused();
    await expect(reuse).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    expect(await design.evaluate(element => element.scrollWidth)).toBeLessThanOrEqual(320);
    expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);
  });
});
