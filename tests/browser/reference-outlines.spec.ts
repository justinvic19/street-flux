import { readFileSync } from 'node:fs';
import type { FeatureCollection, Polygon } from 'geojson';
import { expect, test } from './browser-test';

const checkedReference = JSON.parse(readFileSync(
  new URL('../../docs/design/reading-reference.geojson', import.meta.url), 'utf8',
)) as FeatureCollection<Polygon>;

for (const { name, way } of [
  { name: 'Broad Street Mall', way: 'osm-way-41422149' },
  { name: 'Hexagon Studio Theatre', way: 'osm-way-41424282' },
]) {
  test(name + ' selection follows the checked existing building outline', async ({ page }, info) => {
    await page.setViewportSize({ width: 1320, height: 820 });
    await page.goto('/');
    const map = page.getByRole('region', { name: 'Where change is being considered' });
    const mark = map.getByRole('button', { name: 'Select ' + name + ' on map' });
    const part = checkedReference.features.find(feature => feature.id === way)!;

    await page.getByRole('button', { name, exact: true }).click();
    await expect(mark).toHaveAttribute('aria-pressed', 'true');
    await map.getByRole('button', { name: 'Zoom to selected location' }).click();
    await expect(map.locator('img.leaflet-tile-loaded').first()).toBeVisible();

    const outlineGap = await mark.evaluate((path: SVGPathElement, coordinates) => {
      // The basemap tile address gives an independent geographic anchor for the rendered SVG.
      const tile = path.closest('.leaflet-container')!.querySelector<HTMLImageElement>('img.leaflet-tile-loaded')!;
      const [z, x, y] = new URL(tile.src).pathname.slice(1).replace('.png', '').split('/').map(Number);
      const tileBox = tile.getBoundingClientRect();
      const worldSize = 2 ** z;
      const expected = coordinates.map(([lng, lat]) => {
        const mercator = Math.asinh(Math.tan(lat * Math.PI / 180));
        return {
          x: tileBox.left + tileBox.width * (worldSize * (lng + 180) / 360 - x),
          y: tileBox.top + tileBox.height * (worldSize * (1 - mercator / Math.PI) / 2 - y),
        };
      });
      const matrix = path.getScreenCTM()!;
      const length = path.getTotalLength();
      const rendered = Array.from({ length: Math.ceil(length) + 1 }, (_, index) =>
        path.getPointAtLength(Math.min(index, length)).matrixTransform(matrix));
      const gap = Math.max(...expected.map(point => Math.min(...rendered.map(pixel =>
        Math.hypot(point.x - pixel.x, point.y - pixel.y)))));
      return gap;
    }, part.geometry.coordinates[0]);
    // Leaflet rounds and simplifies at screen scale.
    expect(outlineGap).toBeLessThan(4);
    await expect(map.getByText('Existing building reference', { exact: true }).first()).toBeVisible();
    await map.screenshot({ path: info.outputPath(way + '.png') });
  });
}

test('missing or unusable building references retain the location evidence in the list', async ({ page }) => {
  const reference = {
    ...checkedReference,
    features: checkedReference.features.filter(feature => feature.id !== 'osm-way-41422149'),
  };
  const hexagon = reference.features.find(feature => feature.id === 'osm-way-41424282')!;
  const point = hexagon.geometry.coordinates[0][0];
  reference.features = reference.features.map(feature => feature === hexagon ?
    { ...feature, geometry: { ...feature.geometry, coordinates: [[point, point, point, point]] } } : feature);
  await page.route(url => url.pathname.endsWith('/reading-reference.geojson') && url.searchParams.has('raw'), route =>
    route.fulfill({ contentType: 'text/javascript', body: 'export default ' + JSON.stringify(JSON.stringify({ ...reference, features: [null, ...reference.features] })) }));
  await page.goto('/');
  const map = page.getByLabel('Interactive map of indicative locations');
  await expect(map.getByRole('button', { name: 'Select Friar Street enhancements on map' })).toBeVisible();
  for (const name of ['Broad Street Mall', 'Hexagon Studio Theatre']) {
    await expect(map.getByRole('button', { name: 'Select ' + name + ' on map' })).toHaveCount(0);
    const choice = page.getByRole('button', { name, exact: true });
    await expect(choice).toContainText('Geometry unavailable');
    await choice.click();
    const explanation = page.getByRole('region', { name: 'Why this shape?' });
    await expect(explanation).toContainText('Geometry unavailable. No usable shape is shown');
    await expect(explanation.getByRole('link', { name: /officer report/ }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Back to all changes' }).click();
  }
});

test('reference and historical geometry downloads retain their checked provenance', async ({ page }) => {
  await page.goto('/');
  for (const [label, file] of [
    ['Reference GeoJSON', 'reading-reference.geojson'],
    ['Corridor and historical rectangles GeoJSON', 'reading-indicative-geometry.geojson'],
  ]) {
    const link = page.getByRole('link', { name: label, exact: true });
    await expect(link).toHaveAttribute('download', file);
    const href = await link.evaluate((anchor: HTMLAnchorElement) => anchor.href);
    const response = await page.request.get(href);
    expect(response.ok()).toBe(true);
    expect((await response.body()).equals(readFileSync(new URL('../../docs/design/' + file, import.meta.url)))).toBe(true);
  }
});

test('a building reference with incomplete provenance leaves the proposal evidence reachable', async ({ page }) => {
  const reference = {
    ...checkedReference,
    retrieved: 'unknown',
    attribution: undefined,
  };
  await page.route(url => url.pathname.endsWith('/reading-reference.geojson') && url.searchParams.has('raw'), route =>
    route.fulfill({ contentType: 'text/javascript', body: 'export default ' + JSON.stringify(JSON.stringify(reference)) }));
  await page.goto('/');
  const map = page.getByLabel('Interactive map of indicative locations');
  await expect(map.getByRole('button', { name: 'Select Friar Street enhancements on map' })).toBeVisible();
  await expect(map.getByRole('button', { name: 'Select Broad Street Mall on map' })).toHaveCount(0);
  const choice = page.getByRole('button', { name: 'Broad Street Mall', exact: true });
  await expect(choice).toContainText('Geometry unavailable');
  await choice.click();
  await expect(page.getByRole('link', { name: 'Broad Street Mall officer report', exact: true }).first()).toBeVisible();
});

for (const { label, patch } of [
  { label: 'an absent feature collection', patch: { features: null } },
  { label: 'an unsupported CRS and coordinate order', patch: { source_crs: 'EPSG:27700', coordinate_order: 'latitude, longitude' } },
]) {
  test(label + ' leaves existing place evidence reachable without a selectable outline', async ({ page }) => {
    const reference = { ...checkedReference, ...patch };
    await page.route(url => url.pathname.endsWith('/reading-reference.geojson') && url.searchParams.has('raw'), route =>
      route.fulfill({ contentType: 'text/javascript', body: 'export default ' + JSON.stringify(JSON.stringify(reference)) }));
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Select Friar Street enhancements on map' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Select Broad Street Mall on map' })).toHaveCount(0);
    const choice = page.getByRole('button', { name: 'Broad Street Mall', exact: true });
    await expect(choice).toContainText('Geometry unavailable');
    await choice.click();
    await expect(page.getByRole('link', { name: 'Broad Street Mall officer report', exact: true }).first()).toBeVisible();
  });
}
