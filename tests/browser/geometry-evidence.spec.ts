import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('Friar Street distinguishes the corridor and the dated documentary evidence from scheme extent', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2028-01-01T12:00:00Z'));
  await page.goto('/');
  await page.getByRole('button', { name: 'Friar Street enhancements', exact: true }).click();
  const explanation = page.getByRole('region', { name: 'Why this shape?' });
  await expect(explanation).toContainText(/approximate corridor along Friar Street/i);
  await expect(explanation).toContainText(/investigating changes to Friar Street/);
  await expect(explanation).toContainText('PDF p.18 (cover counted as page 1)');
  await expect(explanation.getByRole('link', { name: 'Draft Delivery Plan', exact: true })).toHaveAttribute('href', 'https://democracy.reading.gov.uk/mgConvert2PDF.aspx?ID=39924#page=18');
  await expect(explanation).toContainText('Location evidence checked: 1 November 2026');
  await expect(explanation).toContainText(/access attempt on 26 November 2026.+HTTP 403/i);
  await expect(explanation).toContainText(/content was not freshly verified/);
  await expect(explanation).toContainText(/six selected OpenStreetMap street segments/);
  await expect(explanation).toContainText(/StreetFlux chose the endpoints/);
  await expect(explanation).toContainText(/width on screen is a map symbol.+no measurement on the ground/);
  await expect(explanation).toContainText(/road layout, closure, scheme endpoints, scheme width or which properties would be affected/);

  const listText = await explanation.innerText();
  const map = page.getByRole('region', { name: 'Where change is being considered' });
  const mapChoice = map.getByRole('button', { name: 'Select Friar Street enhancements on map' });
  const mapLabel = map.getByText('Indicative corridor', { exact: true });
  await expect(mapLabel).toBeVisible();
  await page.getByRole('button', { name: 'Broad Street Mall', exact: true }).click();
  await expect(mapChoice).toHaveAttribute('aria-pressed', 'false');
  await mapChoice.scrollIntoViewIfNeeded();
  // Click the painted line, which need not pass through the centre of its bounds.
  const point = await mapChoice.evaluate((path: SVGPathElement) => {
    const location = path.getPointAtLength(path.getTotalLength() / 2).matrixTransform(path.getScreenCTM()!);
    return { x: location.x, y: location.y };
  });
  await page.mouse.click(point.x, point.y);
  await expect(mapChoice).toHaveAttribute('aria-pressed', 'true');
  await expect(explanation).toHaveText(listText, { useInnerText: true });
  await map.getByRole('button', { name: 'Zoom to selected location' }).click();
  await expect(mapChoice).toBeInViewport();
  await expect(mapLabel).toBeVisible();
  await explanation.getByText('Technical geometry provenance', { exact: true }).click();
  await expect(explanation.getByText(/reading-reference[.]geojson/)).toBeVisible();
  await expect(explanation.getByText(/Geometry checked: 1 November 2026/)).toBeVisible();
  await expect(map.getByRole('link', { name: 'Reference GeoJSON', exact: true })).toBeVisible();
});

test('Friar Street evidence remains keyboard reachable with 200% text at 320px when the map fails', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.route('**/MapView.tsx*', route => route.abort());
  await page.goto('/');
  await expect(page.getByText(/Map unavailable[.] All changes/)).toBeVisible();
  await page.addStyleTag({ content: ':root { font-size: 200%; }' });
  await expect(page.locator('html')).toHaveCSS('font-size', '32px');
  const choice = page.getByRole('button', { name: 'Friar Street enhancements', exact: true });
  await choice.focus();
  await page.keyboard.press('Enter');
  await expect(choice).toBeFocused();
  const detail = page.getByRole('region', { name: 'Selected change' });
  await expect(detail.getByRole('heading', { name: 'Friar Street enhancements', exact: true })).toBeVisible();
  const explanation = detail.getByRole('region', { name: 'Why this shape?' });
  await expect(explanation.getByText('PDF p.18 (cover counted as page 1)', { exact: true })).toBeVisible();
  await expect(explanation.getByText(/26 November 2026.+HTTP 403/)).toBeVisible();
  const technical = explanation.getByText('Technical geometry provenance', { exact: true });
  await technical.focus();
  await page.keyboard.press('Shift+Tab');
  await expect(explanation.getByRole('link', { name: 'Draft Delivery Plan', exact: true })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(technical).toBeFocused();
  await page.keyboard.press('Space');
  await expect(explanation.getByText(/Coordinate\/reference source:/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);
});

test('mall map and list explain the approximate rectangle and link its documentary location evidence', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2028-01-01T12:00:00Z'));
  await page.goto('/');
  await page.getByRole('button', { name: 'Broad Street Mall', exact: true }).click();
  const explanation = page.getByRole('region', { name: 'Why this shape?' });
  await expect(explanation).toContainText('Approximate location of the southern part of Broad Street Mall and nearby public space.');
  await expect(explanation).toContainText('The officer report describes the southern part of the mall and nearby public realm. It does not supply this rectangle.');
  await expect(explanation).toContainText('PDF p.12, section 2.2 (cover counted as page 1)');
  await expect(explanation).toContainText('Location evidence checked: 26 November 2026');
  await expect(explanation).toContainText('We drew a simplified rectangle using OpenStreetMap reference points for the mall, Queens Walk and Düsseldorf Way. Its edges are editorial choices.');
  await expect(explanation).toContainText('The exact scheme extent is not established by this shape. It is not an official site boundary, building footprint, demolition extent or impact area, and does not mean the whole mall will be replaced.');
  const report = explanation.getByRole('link', { name: 'Broad Street Mall officer report', exact: true });
  await expect(report).toHaveAttribute('href', 'https://democracy.reading.gov.uk/documents/s35462/ABB-24-0173-Broad%20Street%20Mall%20-%20APPENDIX%201.pdf#page=12');
  const listText = await explanation.innerText();
  await page.getByRole('button', { name: 'Select Broad Street Mall on map' }).click();
  await expect(explanation).toHaveText(listText, { useInnerText: true });
  await explanation.getByText('Technical geometry provenance', { exact: true }).click();
  await expect(explanation).toContainText('reading-reference.geojson');
  await expect(explanation).toContainText('Geometry checked: 1 November 2026');
  await expect(page.getByRole('link', { name: 'Reference GeoJSON', exact: true })).toBeVisible();
  await explanation.screenshot({ path: 'test-results/mall-geometry-desktop.png' });
});

test('synthetic: removing geometry retains the location explanation and documentary source through list selection', async ({ page }) => {
  await page.goto('/tests/browser/fixtures/harness.html?case=missing-geometry');
  await page.getByRole('button', { name: 'Synthetic proposal', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Select Synthetic proposal on map' })).toHaveCount(0);
  const explanation = page.getByRole('region', { name: 'Why this shape?' });
  await expect(explanation).toContainText('Geometry unavailable. No usable shape is shown');
  await expect(explanation).toContainText('Synthetic location evidence retained after removing the shape.');
  await expect(explanation).toContainText('Synthetic extent unsupported; no shape is shown.');
  await expect(explanation.getByRole('link', { name: 'Synthetic evidence', exact: true })).toHaveAttribute('href', 'https://example.org/evidence#page=2');
  await expect(explanation).toContainText('PDF p.2, section 1');
  await expect(page.getByRole('heading', { name: 'Sources and interpretation', exact: true })).toBeVisible();
  await explanation.screenshot({ path: 'test-results/synthetic-missing-geometry.png' });
});

test('mall explanation remains keyboard accessible and readable with 200% text at 320px when the map fails', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.route('**/MapView.tsx*', route => route.abort());
  await page.goto('/');
  await expect(page.getByText(/Map unavailable\. All changes/)).toBeVisible();
  const choice = page.getByRole('button', { name: 'Broad Street Mall', exact: true });
  await choice.focus(); await page.keyboard.press('Enter');
  await expect(choice).toBeFocused();
  await page.addStyleTag({ content: ':root { font-size: 200%; }' });
  await expect(page.locator('html')).toHaveCSS('font-size', '32px');
  const explanation = page.getByRole('region', { name: 'Why this shape?' });
  await expect(explanation).toContainText('PDF p.12, section 2.2 (cover counted as page 1)');
  await expect(explanation.getByRole('link', { name: 'Broad Street Mall officer report', exact: true })).toBeVisible();
  const technical = explanation.getByText('Technical geometry provenance', { exact: true });
  await technical.focus(); await page.keyboard.press('Space');
  await expect(technical).toBeFocused();
  await expect(explanation.getByText(/Coordinate\/reference source:/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);
  await explanation.getByRole('heading', { name: 'Why this shape?', exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'test-results/mall-geometry-narrow-top.png' });
  await technical.scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'test-results/mall-geometry-narrow-provenance.png' });
});
