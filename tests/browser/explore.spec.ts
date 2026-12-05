import { expect, osmTileUrl, test } from './browser-test';

test.beforeEach(async ({ page }) => { await page.clock.setFixedTime(new Date('2026-11-01T12:00:00Z')); });

test('every checked case is selectable from the accessible list and real map with the same evidence detail', async ({ page }) => {
  const externalRequests: string[] = [];
  page.on('request', request => {
    const url = new URL(request.url());
    if (['http:', 'https:'].includes(url.protocol) && url.hostname !== '127.0.0.1' && !osmTileUrl.test(url.href)) {
      externalRequests.push(url.href);
    }
  });
  await page.goto('/');
  await expect(page.getByText(/Coverage is incomplete:/)).toBeVisible();
  const list = page.getByRole('region', { name: 'Choose a change' });
  const detail = page.getByRole('region', { name: 'Selected change' });
  for (const name of ['Friar Street enhancements', 'Broad Street Mall', 'Hexagon Studio Theatre']) {
    await list.getByRole('button', { name, exact: true }).click();
    await expect(detail.getByRole('heading', { name, exact: true })).toBeVisible();
    const design = detail.getByRole('region', { name: 'Design context' });
    await expect(design.getByRole('link').first()).toBeVisible();
    const designLinks = await design.getByRole('link').evaluateAll(links => links.map(link => link.getAttribute('href')));
    const text = await detail.innerText();

    await page.reload();
    await expect(detail).toHaveCount(0);
    const mapControl = page.getByRole('button', { name: `Select ${name} on map`, exact: true });
    await expect(mapControl).toHaveAttribute('aria-pressed', 'false');
    if (name === 'Friar Street enhancements') {
      // The centre of a curved SVG path's bounding rectangle can miss its painted stroke.
      await mapControl.scrollIntoViewIfNeeded();
      const point = await mapControl.evaluate((path: SVGPathElement) => {
        const location = path.getPointAtLength(path.getTotalLength() / 2).matrixTransform(path.getScreenCTM()!);
        return { x: location.x, y: location.y };
      });
      await page.mouse.click(point.x, point.y);
    } else await mapControl.click();
    await expect(mapControl).toHaveAttribute('aria-pressed', 'true');
    await expect(detail).toHaveText(text, { useInnerText: true });
    expect(await design.getByRole('link').evaluateAll(links => links.map(link => link.getAttribute('href')))).toEqual(designLinks);
    await expect(design.locator('img')).toHaveCount(0);
    await expect(detail.getByRole('link', { name: 'View council invitation', exact: true })).toHaveAttribute('href', 'https://www.reading.gov.uk/news/your-vision-of-reading-town-centre-in-2040/');
    if (name !== 'Hexagon Studio Theatre') await detail.getByRole('button', { name: 'Back to all changes' }).click();
  }
  await expect(detail.getByText('Opening target: spring 2027', { exact: true })).toBeVisible();
  await expect(detail.getByText(/Issued variation notice and current conditions not checked/)).toBeVisible();
  await expect(detail.getByText('Advertised deadline: 30 November 2026', { exact: true })).toBeVisible();
  expect(externalRequests).toEqual([]);
});

test('Friar Street details identify the investigation and the unavailable design evidence', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Friar Street enhancements', exact: true }).click();
  const context = page.getByRole('region', { name: 'Design context' });
  await expect(context).toContainText('No relevant illustration for this initiative has been verified.');
  await expect(context.getByRole('link', { name: 'June 2026 Draft Delivery Plan — Friar Street investigation' }))
    .toHaveAttribute('href', 'https://democracy.reading.gov.uk/mgConvert2PDF.aspx?ID=39924#page=18');
  await expect(context).toContainText('Friar Street column, printed p.18');
  await expect(context).toContainText('Earlier graphics were not checked.');
  await expect(context).not.toContainText(/35–39 Friar Street|traffic-order drawings/);
  await expect(context).toContainText('Source record checked: 1 November 2026');
  await expect(context).toContainText(/26 November 2026.+HTTP 403/);
});

test('Broad Street Mall links to the dated proposed-scheme illustration with a current-version caveat', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Broad Street Mall', exact: true }).click();
  const context = page.getByRole('region', { name: 'Design context' });
  await expect(context.getByRole('link', { name: 'Broad Street Mall officer report PL/24/0173 — proposed-scheme illustration' }))
    .toHaveAttribute('href', 'https://democracy.reading.gov.uk/documents/s35462/ABB-24-0173-Broad%20Street%20Mall%20-%20APPENDIX%201.pdf');
  await expect(context).toContainText('Section 6.23');
  await expect(context).toContainText('Published or updated: 2 April 2025');
  await expect(context).toContainText('Design or event date: Unknown');
  await expect(context).toContainText(/current design after the October 2025 access amendment is unconfirmed/i);
  await expect(context.getByRole('link', { name: 'Broad Street Mall committee minutes' }))
    .toHaveAttribute('href', 'https://democracy.reading.gov.uk/mgAi.aspx?ID=16933');
  await expect(context).toContainText('8 October 2025 meeting, item 25, minutes/resolution');
  await expect(context).toContainText('Embedding permission and image credit are unverified.');
});

test('Hexagon details distinguish the revised design sources from the original scheme and construction photos', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Hexagon Studio Theatre', exact: true }).click();
  const context = page.getByRole('region', { name: 'Design context' });
  await expect(context.getByRole('link', { name: 'Council Hexagon project page — revised proposals' }))
    .toHaveAttribute('href', 'https://www.reading.gov.uk/leisure/revitalising-the-hexagon-and-central-library/hexagon/');
  await expect(context.getByRole('link', { name: 'Hexagon variation report PL/24/1392 — revised proposal drawings' }))
    .toHaveAttribute('href', 'https://democracy.reading.gov.uk/documents/s33887/ABB%20-%20241392%20Hexagon.pdf#page=3');
  await expect(context).toContainText('Published or updated: 27 January 2025');
  await expect(context).toContainText('Published or updated: 8 January 2025');
  await expect(context).toContainText('Printed pp.3–4, sections 3.1–3.6');
  await expect(context).toContainText(/appended original report.+earlier scheme/i);
  await expect(context).toContainText(/7 October 2026.+construction photographs/i);
  await expect(context.getByRole('link', { name: 'Theatre roof and walkway construction update' }))
    .toHaveAttribute('href', 'https://www.reading.gov.uk/news/walkway-to-studio-theatre-and-the-hexagon-in-place/');
  await expect(context).toContainText('Updated 7 October 2026; construction and closing paragraphs');
  await expect(context.getByText('Embedding permission and image credit are unverified.', { exact: true })).toHaveCount(2);
});
