import { expect, test } from './browser-test';

test.beforeEach(async ({ page }) => { await page.clock.setFixedTime(new Date('2026-11-01T12:00:00Z')); });

test('every checked case is selectable from the accessible list and real map with the same evidence detail', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText(/Coverage is incomplete:/)).toBeVisible();
  const list = page.getByRole('region', { name: 'Choose a change' });
  const detail = page.getByRole('region', { name: 'Selected change' });
  for (const name of ['Friar Street enhancements', 'Broad Street Mall', 'Hexagon Studio Theatre']) {
    await list.getByRole('button', { name, exact: true }).click();
    await expect(detail.getByRole('heading', { name, exact: true })).toBeVisible();
    const text = await detail.innerText();
    const mapControl = page.getByRole('button', { name: `Select ${name} on map`, exact: true });
    if (name === 'Friar Street enhancements') {
      // The centre of a curved SVG path's bounding rectangle can miss its painted stroke.
      await mapControl.scrollIntoViewIfNeeded();
      const point = await mapControl.evaluate((path: SVGPathElement) => {
        const location = path.getPointAtLength(path.getTotalLength() / 2).matrixTransform(path.getScreenCTM()!);
        return { x: location.x, y: location.y };
      });
      await page.mouse.click(point.x, point.y);
    } else await mapControl.click();
    await expect(detail).toHaveText(text, { useInnerText: true });
    await expect(detail.getByRole('link', { name: 'View council invitation', exact: true })).toHaveAttribute('href', 'https://www.reading.gov.uk/news/your-vision-of-reading-town-centre-in-2040/');
    if (name !== 'Hexagon Studio Theatre') await detail.getByRole('button', { name: 'Back to all changes' }).click();
  }
  await expect(detail.getByText('Opening target: spring 2027', { exact: true })).toBeVisible();
  await expect(detail.getByText(/Issued variation notice and current conditions not checked/)).toBeVisible();
  await expect(detail.getByText('Advertised deadline: 30 November 2026', { exact: true })).toBeVisible();
});
