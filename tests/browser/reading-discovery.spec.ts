import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { createHash } from 'node:crypto';
import { readFile, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { checkReadingAgenda } from '../../scripts/reading-discovery/check.ts';

// Synthetic ModernGov examples. The expected applications and dates come from these authored facts.
const listingUrl = 'https://democracy.reading.gov.uk/ieListMeetings.aspx?CommitteeId=143';
const agendaUrl = 'https://democracy.reading.gov.uk/ieListDocuments.aspx?CId=143&MId=7501&Ver=4';
const listing = `<ul class="mgNonBulletTableList">
  <li><a class="mgMeetingTableLnk" href="ieListDocuments.aspx?CId=143&amp;MId=7502&amp;Ver=4">2 Dec 2026&nbsp;6.30 pm</a> - Agenda</li>
  <li><a class="mgMeetingTableLnk" href="ieListDocuments.aspx?CId=143&amp;MId=7501&amp;Ver=4">4 Nov 2026&nbsp;6.30 pm</a> - Agenda, Draft Minutes</li>
  <li><a class="mgMeetingTableLnk" href="ieListDocuments.aspx?CId=143&amp;MId=7500&amp;Ver=4">7 Oct 2026&nbsp;6.30 pm</a> - Agenda</li>
</ul>`;
const agenda = `<meta name="DC.date" content="2026-11-04"><table class="mgAgendaItems">
  <tr><td class="mgItemNumberCell"><a name="AI17"></a>17.</td><td>
    <p class="mgAiTitleTxt"><a class="mgAiTitleLnk" href="documents/s1/synthetic.pdf">PL/26/0041 &amp; PL/26/0042 (FUL) - Twin Hall</a></p>
    <table><tr><td>Proposal:</td><td>Repair part of the roof.</td></tr>
    <tr><td>Recommendation:</td><td>GRANT subject to conditions.</td></tr></table>
    <p class="mgSubItemTitleTxt">Minutes:</p><p>Earlier application PL/20/0099.</p>
  </td></tr>
  <tr><td class="mgItemNumberCell"><a name="AI18"></a>18.</td><td><p class="mgAiTitleTxt">PL/26/0043 - Felling of an Oak at Unknown House</p></td></tr>
  <tr><td class="mgItemNumberCell"><a name="AI19"></a>19.</td><td><p class="mgAiTitleTxt">Declarations of Interest</p></td></tr>
  <tr><td class="mgItemNumberCell"><a name="AI20"></a>20.</td><td><p class="mgAiTitleTxt">Unfamiliar item structure</p></td></tr>
</table>`;

test.afterEach(async () => {
  const directory = process.env.STREETFLUX_DISCOVERY_DIR;
  if (directory?.startsWith(resolve('.local', 'browser-discovery-'))) await rm(directory, { recursive: true, force: true });
});

test('check-now finds the agenda and shows its observations with the same evidence from list and map', async ({ page }) => {
  const requests: string[] = [];
  const osmPath = resolve('tests/fixtures/reading-discovery/references.osm.pbf');
  const result = await checkReadingAgenda({
    outputRoot: process.env.STREETFLUX_DISCOVERY_DIR!,
    date: '2026-11-28',
    osm: { path: osmPath, sha256: createHash('sha256').update(await readFile(osmPath)).digest('hex') },
    fetch: async url => {
      requests.push(url);
      const html = url === listingUrl ? listing : url === agendaUrl ? agenda : null;
      if (!html) throw new Error(`Unexpected source request ${url}`);
      return new Response(html, { headers: { 'content-type': 'text/html' } });
    },
  });
  expect(requests).toEqual([listingUrl, agendaUrl]);
  expect(result.attempts.map(attempt => [attempt.url, attempt.status])).toEqual([[listingUrl, 200], [agendaUrl, 200]]);
  const savedAgenda = result.attempts[1].snapshot!;
  expect(await readFile(resolve(result.directory, savedAgenda.file), 'utf8')).toBe(agenda);
  expect(savedAgenda.sha256).toBe(createHash('sha256').update(agenda).digest('hex'));

  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Friar Street enhancements' })).toBeVisible();
  await expect(page.getByText('3 application observations')).toBeVisible();
  const list = page.getByRole('region', { name: 'Choose a change' });
  await expect(list.getByRole('button', { name: 'PL/20/0099', exact: false })).toHaveCount(0);
  await list.getByRole('button', { name: 'PL/26/0041 · Twin Hall' }).click();
  const detail = page.getByRole('region', { name: 'Selected change' });
  await expect(detail.getByText('Repair part of the roof.')).toBeVisible();
  await expect(detail.getByText('GRANT subject to conditions.')).toBeVisible();
  await expect(detail.getByText('4 November 2026')).toBeVisible();
  await expect(detail.getByText('Unknown', { exact: true }).first()).toBeVisible();
  await expect(detail.getByRole('link', { name: 'Agenda item 17.' })).toHaveAttribute('href', `${agendaUrl}#AI17`);
  await expect(detail.getByText('Possible reference matches')).toBeVisible();
  const fromList = await detail.innerText();

  await list.getByRole('button', { name: 'PL/26/0043 · Felling of an Oak at Unknown House' }).click();
  await expect(detail.getByText('No usable reference geography', { exact: true })).toBeVisible();
  await expect(detail.getByRole('link', { name: 'Agenda item 18.' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Select PL\/26\/0043.* on map/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Select PL/26/0041 · Twin Hall on map' })).toHaveCount(2);
  await page.getByRole('button', { name: 'Select PL/26/0041 · Twin Hall on map' }).first().press('Enter');
  expect(await detail.innerText()).toBe(fromList);
  await expect(page.getByText('Frozen reference data date: 14 November 2023', { exact: false })).toBeVisible();
  await page.getByText('Agenda item accounting').click();
  await expect(page.getByText('Declarations of Interest', { exact: false })).toBeVisible();
  await expect(page.getByText('Unsupported application heading; needs review')).toBeVisible();
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);

  const laterRequests: string[] = [];
  const blocked = await checkReadingAgenda({
    outputRoot: process.env.STREETFLUX_DISCOVERY_DIR!, date: '2026-11-28',
    fetch: async url => {
      laterRequests.push(url);
      if (url === listingUrl) return new Response(listing, { headers: { 'content-type': 'text/html' } });
      if (url === agendaUrl) return new Response('Forbidden', { status: 403, headers: { 'content-type': 'text/html' } });
      throw new Error(`Unexpected fallback source ${url}`);
    },
  });
  expect(laterRequests).toEqual([listingUrl, agendaUrl]);
  expect(blocked.state).toBe('failed');
  expect(blocked.retries).toBe(0);
  expect(blocked.attempts[1]).toMatchObject({ status: 403, snapshot: null, failure: 'HTTP 403' });
  expect(await readFile(resolve(result.directory, savedAgenda.file), 'utf8')).toBe(agenda);

  await page.route('**/MapView.tsx*', route => route.abort());
  await page.setViewportSize({ width: 320, height: 800 });
  await page.reload();
  await page.addStyleTag({ content: ':root { font-size: 200%; }' });
  await expect(page.getByText('Check failed. Agenda unavailable: HTTP 403', { exact: false })).toBeVisible();
  await expect(page.getByText('Showing observations from an earlier successful check.')).toBeVisible();
  await expect(page.getByText(/Map unavailable\. All changes/)).toBeVisible();
  await list.getByRole('button', { name: 'PL/26/0043 · Felling of an Oak at Unknown House' }).click();
  await expect(detail.getByRole('link', { name: 'Agenda item 18.' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('an agenda with only unsupported items reports an inconclusive check', async ({ page }) => {
  const unsupported = '<table class="mgAgendaItems"><tr><td class="mgItemNumberCell"><a name="AI99"></a>1.</td><td><p class="mgAiTitleTxt">An unrecognised application format PL-123</p></td></tr></table>';
  const result = await checkReadingAgenda({
    outputRoot: process.env.STREETFLUX_DISCOVERY_DIR!, date: '2026-11-28',
    fetch: async url => new Response(url === listingUrl ? listing : unsupported, { headers: { 'content-type': 'text/html' } }),
  });
  expect(result.state).toBe('failed');
  expect(result.observations?.items[0]?.disposition).toBe('unsupported');
  await page.goto('/');
  await expect(page.getByText('Check failed. No applications could be extracted. 1 agenda item requires review.', { exact: false })).toBeVisible();
  await expect(page.getByText('0 application observations')).toHaveCount(0);
});
