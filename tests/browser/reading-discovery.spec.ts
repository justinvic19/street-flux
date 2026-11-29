import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'vite';
import { createHash } from 'node:crypto';
import { readFile, rm, writeFile } from 'node:fs/promises';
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

test('an unchanged agenda has a successful check with its own timing and retains the original observations', async ({ page }) => {
  const first = await checkFixture(agenda);
  const repeat = await checkFixture(agenda);

  expect(first.state).toBe('processed');
  expect(repeat.state).toBe('unchanged');
  expect(repeat.attempts.map(attempt => [attempt.url, attempt.status])).toEqual([[listingUrl, 200], [agendaUrl, 200]]);
  expect(repeat.observations).toBeNull();
  await page.goto('/');
  await expect(page.getByText('Synthetic fixtures', { exact: false })).toBeVisible();
  await expect(page.getByText('Agenda unchanged.', { exact: false })).toBeVisible();
  await expect(page.getByText('3 application observations')).toBeVisible();
  await expect(page.locator('.agenda-check time').first()).toHaveAttribute('datetime', repeat.finishedAt);
  await page.getByRole('region', { name: 'Choose a change' }).getByRole('button', { name: 'PL/26/0041 · Twin Hall' }).click();
  await expect(page.getByRole('region', { name: 'Selected change' }).locator('time').last())
    .toHaveAttribute('datetime', first.attempts[1].snapshot!.retrievedAt);
});

test('unreadable saved reports leave usable evidence visible and future checks can succeed', async ({ page }) => {
  await checkFixture(agenda);
  const corrupt = await checkFixture(agenda);
  const unknown = await checkFixture(agenda);
  const incomplete = await checkFixture(revisedAgenda);
  await writeFile(resolve(corrupt.directory, 'run.json'), '{"version":');
  await writeFile(resolve(unknown.directory, 'run.json'), JSON.stringify({ ...unknown, version: 2 }));
  await writeFile(resolve(incomplete.directory, 'run.json'), JSON.stringify(incomplete, (key, value) => key === 'conflicts' ? undefined : value));

  await page.goto('/');
  await expect(page.getByText('3 application observations')).toBeVisible({ timeout: 2000 });
  await expect(page.getByText('3 saved check reports could not be read.', { exact: false })).toBeVisible({ timeout: 2000 });
  expect((await checkFixture(revisedAgenda)).state).toBe('processed');

  await page.reload();
  await page.getByRole('region', { name: 'Choose a change' }).getByRole('button', { name: 'PL/26/0041 · Twin Hall' }).click();
  const detail = page.getByRole('region', { name: 'Selected change' });
  await expect(detail.getByText('REFUSE due to loss of original fabric.')).toBeVisible();
  await detail.getByText('Earlier agenda version', { exact: false }).click();
  await expect(detail.getByText('GRANT subject to conditions.')).toBeVisible();
});

async function checkFixture(html: string, { date = '2026-11-28', url = agendaUrl, meetings = listing } = {}) {
  const path = resolve('tests/fixtures/reading-discovery/references.osm.pbf');
  return checkReadingAgenda({
    outputRoot: process.env.STREETFLUX_DISCOVERY_DIR!,
    date,
    osm: { path, sha256: createHash('sha256').update(await readFile(path)).digest('hex') },
    fetch: async requested => {
      if (requested !== listingUrl && requested !== url) throw new Error(`Unexpected source request ${requested}`);
      return new Response(requested === listingUrl ? meetings : html, { headers: { 'content-type': 'text/html' } });
    },
  });
}

// A later publication of the same fictional meeting item with conflicting evidence.
const revisedAgenda = `<meta name="DC.date.issued" content="2026-11-10"><table class="mgAgendaItems">
  <tr><td class="mgItemNumberCell"><a name="AI17"></a>17.</td><td>
    <p class="mgAiTitleTxt">PL/26/0041 &amp; PL/26/0042 (FUL) - Twin Hall</p>
    <table><tr><td>Proposal:</td><td>Replace the entire roof.</td></tr>
    <tr><td>Recommendation:</td><td>REFUSE due to loss of original fabric.</td></tr></table>
    <p class="mgSubItemTitleTxt">Minutes:</p><p>PL/26/0041 (LBC).</p>
  </td></tr>
  <tr><td class="mgItemNumberCell"><a name="AI18"></a>18.</td><td><p class="mgAiTitleTxt">PL/26/0043 - Felling of an Oak at Unknown House</p></td></tr>
</table>`;

test('changed agenda text keeps both dated source versions for the same meeting observation', async ({ page }, testInfo) => {
  const first = await checkFixture(agenda);
  const revised = await checkFixture(revisedAgenda);
  const originalSnapshot = first.attempts[1].snapshot!;
  const revisedSnapshot = revised.attempts[1].snapshot!;
  expect(revised.state).toBe('processed');
  expect(revisedSnapshot.sha256).not.toBe(originalSnapshot.sha256);
  expect(await readFile(resolve(first.directory, originalSnapshot.file), 'utf8')).toBe(agenda);
  expect(await readFile(resolve(revised.directory, revisedSnapshot.file), 'utf8')).toBe(revisedAgenda);

  await page.clock.setFixedTime(new Date('2027-01-05T12:00:00Z'));
  await page.goto('/');
  await expect(page.getByText('Viewing date: 5 January 2027', { exact: false })).toBeVisible();
  await expect(page.getByText('3 application observations')).toBeVisible();
  const button = page.getByRole('region', { name: 'Choose a change' }).getByRole('button', { name: 'PL/26/0041 · Twin Hall · 4 November 2026', exact: false });
  await expect(button).toHaveCount(1);
  await button.click();
  const detail = page.getByRole('region', { name: 'Selected change' });
  await expect(detail.getByText('Synthetic fixture observation')).toBeVisible();
  await expect(detail.getByText('REFUSE due to loss of original fabric.')).toBeVisible();
  await expect(detail.getByText('Heading type FUL differs from embedded-minutes type LBC.')).toBeVisible();
  await expect(detail.getByText('10 November 2026', { exact: true })).toBeVisible();
  await expect(detail.getByRole('complementary', { name: 'Agenda evidence' }).locator('time').last()).toHaveAttribute('datetime', revisedSnapshot.retrievedAt);
  await detail.getByText('Earlier agenda version', { exact: false }).click();
  const earlier = detail.getByRole('region', { name: 'Earlier agenda version', exact: true });
  await expect(earlier.getByText('Repair part of the roof.', { exact: true })).toBeVisible();
  await expect(earlier.getByText('GRANT subject to conditions.', { exact: true })).toBeVisible();
  await expect(earlier.locator('time').last()).toHaveAttribute('datetime', originalSnapshot.retrievedAt);
  await expect(earlier.getByText('Possible reference matches')).toBeVisible({ timeout: 2000 });
  await expect(earlier.getByText('Data date 14 November 2023.', { exact: false })).toBeVisible();
  await expect(earlier.getByRole('link', { name: 'ODbL 1.0' })).toBeVisible();
  await page.getByText('Earlier saved agenda accounting', { exact: true }).click();
  await page.getByText('Meeting 4 November 2026 · Retrieved', { exact: false }).click();
  await expect(page.getByText('Unsupported application heading; needs review')).toBeVisible();
  await detail.screenshot({ path: testInfo.outputPath('saved-source-versions.png') });
});

test('a return to earlier agenda wording retains the new retrieval and both earlier captures', async ({ page }) => {
  const original = await checkFixture(agenda);
  const revision = await checkFixture(revisedAgenda);
  const reverted = await checkFixture(agenda);
  expect(reverted.state).toBe('processed');

  await page.goto('/');
  await page.getByRole('region', { name: 'Choose a change' }).getByRole('button', { name: 'PL/26/0041 · Twin Hall' }).click();
  const detail = page.getByRole('region', { name: 'Selected change' });
  const current = detail.getByRole('complementary', { name: 'Agenda evidence' });
  await expect(current.locator('time').last()).toHaveAttribute('datetime', reverted.attempts[1].snapshot!.retrievedAt, { timeout: 2000 });
  const versions = detail.getByText('Earlier agenda version', { exact: false });
  await expect(versions).toHaveCount(2);
  await versions.first().click();
  await versions.last().click();
  const earlier = detail.getByRole('region', { name: 'Earlier agenda version', exact: true });
  await expect(earlier.first().getByText('REFUSE due to loss of original fabric.')).toBeVisible();
  await expect(earlier.first().locator('time').last()).toHaveAttribute('datetime', revision.attempts[1].snapshot!.retrievedAt);
  await expect(earlier.last().getByText('GRANT subject to conditions.')).toBeVisible();
  await expect(earlier.last().locator('time').last()).toHaveAttribute('datetime', original.attempts[1].snapshot!.retrievedAt);
});

const laterAgendaUrl = 'https://democracy.reading.gov.uk/ieListDocuments.aspx?CId=143&MId=7502&Ver=4';
const laterAgenda = `<meta name="DC.date.issued" content="2026-11-27"><table class="mgAgendaItems">
  <tr><td class="mgItemNumberCell"><a name="AI21"></a>21.</td><td>
    <p class="mgAiTitleTxt">PL/26/0041 (FUL) - Twin Hall</p>
    <table><tr><td>Proposal:</td><td>Install a temporary roof covering.</td></tr>
    <tr><td>Recommendation:</td><td>DEFER for inspection.</td></tr></table>
  </td></tr>
  <tr><td class="mgItemNumberCell"><a name="AI22"></a>22.</td><td><p class="mgAiTitleTxt">PL/25/0041 (FUL) - Twin Hall</p></td></tr>
</table>`;

test('a later meeting has a separate observation and the full reference year separates applications', async ({ page }) => {
  await checkFixture(agenda);
  const later = await checkFixture(laterAgenda, { date: '2026-12-02', url: laterAgendaUrl });
  expect(later.state).toBe('processed');
  expect(later.agenda).toEqual({ url: laterAgendaUrl, meetingDate: '2026-12-02' });

  await page.goto('/');
  await expect(page.getByText('5 application observations')).toBeVisible();
  await expect(page.getByText('4 unique referenced applications', { exact: false })).toBeVisible();
  const list = page.getByRole('region', { name: 'Choose a change' });
  const detail = page.getByRole('region', { name: 'Selected change' });
  await expect(list.getByRole('button', { name: 'PL/26/0041 · Twin Hall', exact: false })).toHaveCount(2);
  await list.getByRole('button', { name: 'PL/26/0041 · Twin Hall · 2 December 2026' }).click();
  await expect(detail.getByText('DEFER for inspection.')).toBeVisible();
  await expect(detail.getByRole('link', { name: 'Agenda item 21.' })).toHaveAttribute('href', `${laterAgendaUrl}#AI21`);
  const earlierMeeting = detail.getByRole('button', { name: '4 November 2026' });
  await earlierMeeting.press('Enter');
  await expect(detail.getByText('GRANT subject to conditions.')).toBeVisible();
  await expect(earlierMeeting).toBeFocused();
  await expect(detail.getByRole('link', { name: 'Agenda item 17.' })).toHaveAttribute('href', `${agendaUrl}#AI17`);
  await page.getByRole('button', { name: 'Select PL/26/0041 · Twin Hall on map · 2 December 2026' }).first().press('Enter');
  await expect(detail.getByText('DEFER for inspection.')).toBeVisible();
  await list.getByRole('button', { name: 'PL/25/0041 · Twin Hall · 2 December 2026' }).click();
  await expect(detail.getByRole('heading', { name: 'Committee observation history' })).toHaveCount(0);
});

test('the council meeting identity separates same-day observations and survives a source link version change', async ({ page }) => {
  const first = await checkFixture(agenda);
  const legacy = JSON.stringify(first).replaceAll(/reading\.gov\.uk:(PL\/\d{2}\/\d{4}):[^":]+:(AI\d+)/g, 'reading.gov.uk:$1:2026-11-04:$2');
  await writeFile(resolve(first.directory, 'run.json'), legacy);

  const otherUrl = 'https://democracy.reading.gov.uk/ieListDocuments.aspx?CId=143&MId=7601&Ver=4';
  const otherListing = '<li><a class="mgMeetingTableLnk" href="ieListDocuments.aspx?CId=143&amp;MId=7601&amp;Ver=4">4 Nov 2026 6.30 pm</a> - Agenda</li>';
  expect((await checkFixture(agenda, { url: otherUrl, meetings: otherListing })).state).toBe('processed');

  await page.goto('/');
  await expect(page.getByText('6 application observations')).toBeVisible({ timeout: 2000 });
  const list = page.getByRole('region', { name: 'Choose a change' });
  const detail = page.getByRole('region', { name: 'Selected change' });
  await list.getByRole('button', { name: /PL\/26\/0041.*Council meeting 7601/ }).click();
  await expect(detail.getByRole('link', { name: 'Agenda item 17.' })).toHaveAttribute('href', `${otherUrl}#AI17`);
  await expect(detail.getByText('Earlier agenda version', { exact: false })).toHaveCount(0);

  const updatedUrl = 'https://democracy.reading.gov.uk/ieListDocuments.aspx?CId=143&MId=7501&Ver=5';
  expect((await checkFixture(revisedAgenda, { url: updatedUrl, meetings: listing.replace('7501&amp;Ver=4', '7501&amp;Ver=5') })).state).toBe('processed');
  await page.reload();
  await expect(page.getByText('6 application observations')).toBeVisible();
  await list.getByRole('button', { name: /PL\/26\/0041.*Council meeting 7501/ }).click();
  await expect(detail.getByText('REFUSE due to loss of original fabric.')).toBeVisible();
  await detail.getByText('Earlier agenda version', { exact: false }).click();
  await expect(detail.getByRole('region', { name: 'Earlier agenda version', exact: true }).getByRole('link', { name: 'Agenda item 17.' }))
    .toHaveAttribute('href', `${agendaUrl}#AI17`);

  const reverted = await checkFixture(agenda);
  expect(reverted.state).toBe('processed');
  await page.reload();
  await list.getByRole('button', { name: /PL\/26\/0041.*Council meeting 7501/ }).click();
  await expect(detail.getByText('GRANT subject to conditions.').filter({ visible: true })).toBeVisible();
  await expect(detail.getByRole('link', { name: 'Agenda item 17.' }).first()).toHaveAttribute('href', `${agendaUrl}#AI17`);
  await expect(detail.getByText('Earlier agenda version', { exact: false })).toHaveCount(2);
});

test('map controls distinguish different same-day meetings when their item numbers differ', async ({ page }) => {
  await checkFixture(agenda);
  const otherUrl = 'https://democracy.reading.gov.uk/ieListDocuments.aspx?CId=143&MId=7601&Ver=4';
  const meetings = '<li><a class="mgMeetingTableLnk" href="ieListDocuments.aspx?CId=143&amp;MId=7601&amp;Ver=4">4 Nov 2026 6.30 pm</a> - Agenda</li>';
  const otherAgenda = revisedAgenda.replace('name="AI17"></a>17.', 'name="AI21"></a>21.');
  await checkFixture(otherAgenda, { url: otherUrl, meetings });
  await page.goto('/');
  const list = page.getByRole('region', { name: 'Choose a change' });
  const detail = page.getByRole('region', { name: 'Selected change' });
  await expect(list.getByRole('button', { name: /PL\/26\/0041.*Council meeting 7601/ })).toBeVisible({ timeout: 2000 });
  const mapControl = page.getByRole('button', { name: 'Select PL/26/0041 · Twin Hall on map · 4 November 2026 · Council meeting 7601', exact: true }).first();
  await mapControl.press('Enter');
  await expect(detail.getByRole('link', { name: 'Agenda item 21.' })).toHaveAttribute('href', `${otherUrl}#AI21`);
  await mapControl.scrollIntoViewIfNeeded();
  const bounds = (await mapControl.boundingBox())!;
  await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  const choices = page.getByRole('region', { name: 'Overlapping locations' });
  await choices.getByRole('button', { name: 'PL/26/0041 · Twin Hall · 4 November 2026 · Council meeting 7501', exact: true }).click();
  await expect(detail.getByRole('link', { name: 'Agenda item 17.' })).toHaveAttribute('href', `${agendaUrl}#AI17`);
});

// Run the same check-now entry point in a separate process. Stop at the filesystem
// boundary after the report has been written and before its final rename.
const childCheck = `
  import { syncBuiltinESMExports } from 'node:module';
  import fs from 'node:fs/promises';
  import { once } from 'node:events';
  const [fixture] = await once(process, 'message');
  if (fixture.pause === 'commit') {
    fs.rename = async () => {
      process.send('before report commit');
      await once(process, 'disconnect');
    };
    syncBuiltinESMExports();
  }
  if (fixture.pause === 'agenda') {
    const write = fs.writeFile;
    fs.writeFile = async (path, ...args) => {
      await write(path, ...args);
      if (!/agenda-[a-f0-9]+[.]html$/.test(path)) return;
      process.send('agenda retrieved');
      await once(process, 'message');
    };
    syncBuiltinESMExports();
  }
  const { checkReadingAgenda } = await import('./scripts/reading-discovery/check.ts');
  const run = await checkReadingAgenda({
    ...fixture.options,
    fetch: async url => {
      if (url !== fixture.listingUrl && url !== fixture.agendaUrl) throw new Error('Unexpected source request: ' + url);
      return new Response(url === fixture.listingUrl ? fixture.listing : fixture.agenda, { headers: { 'content-type': 'text/html' } });
    },
  });
  process.send(run);
  process.disconnect();
`;

async function startCheckProcess(html: string, pause?: 'commit' | 'agenda') {
  const path = resolve('tests/fixtures/reading-discovery/references.osm.pbf');
  const child = spawn(process.execPath, ['--input-type=module', '--eval', childCheck], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] });
  const exited = once(child, 'exit');
  const result = Promise.race([
    once(child, 'message').then(([message]) => message),
    exited.then(([code, signal]) => { throw new Error(`Fixture check exited before reporting (${code}, ${signal})`); }),
  ]);
  child.send({
    pause, listingUrl, listing, agendaUrl, agenda: html,
    options: {
      outputRoot: process.env.STREETFLUX_DISCOVERY_DIR,
      date: '2026-11-28',
      osm: { path, sha256: createHash('sha256').update(await readFile(path)).digest('hex') },
    },
  });
  return { child, result, exited };
}

test('overlapping checks order agenda history by retrieval and check status by completion', async ({ page }) => {
  const opening = await startCheckProcess(agenda, 'agenda');
  try {
    expect(await opening.result).toBe('agenda retrieved');
    const laterCapture = await checkFixture(revisedAgenda);
    expect(laterCapture.state).toBe('processed');
    const result = once(opening.child, 'message');
    opening.child.send('continue');
    const [lastCompleted] = await result;
    expect(await opening.exited).toEqual([0, null]);
    expect(lastCompleted.state).toBe('processed');
    expect(lastCompleted.finishedAt > laterCapture.finishedAt).toBe(true);

    await page.goto('/');
    await expect(page.locator('.agenda-check time').first()).toHaveAttribute('datetime', lastCompleted.finishedAt);
    await page.getByRole('region', { name: 'Choose a change' }).getByRole('button', { name: 'PL/26/0041 · Twin Hall' }).click();
    const detail = page.getByRole('region', { name: 'Selected change' });
    await expect(detail.getByText('REFUSE due to loss of original fabric.')).toBeVisible({ timeout: 2000 });
    await expect(detail.getByRole('complementary', { name: 'Agenda evidence' }).locator('time').last())
      .toHaveAttribute('datetime', laterCapture.attempts[1].snapshot!.retrievedAt);
    await detail.getByText('Earlier agenda version', { exact: false }).click();
    await expect(detail.getByRole('region', { name: 'Earlier agenda version', exact: true }).getByText('GRANT subject to conditions.')).toBeVisible();
    expect((await checkFixture(revisedAgenda)).state).toBe('unchanged');
  } finally {
    opening.child.kill('SIGKILL');
    await opening.exited;
  }
});

test('an unchanged check retains its capture when an intervening revision finishes later', async ({ page }) => {
  await checkFixture(agenda);
  const intervening = await startCheckProcess(revisedAgenda, 'agenda');
  try {
    expect(await intervening.result).toBe('agenda retrieved');
    const latest = await checkFixture(agenda);
    expect(latest.state).toBe('unchanged');
    const result = once(intervening.child, 'message');
    intervening.child.send('continue');
    expect((await result)[0].state).toBe('processed');
    expect(await intervening.exited).toEqual([0, null]);

    await page.goto('/');
    await page.getByRole('region', { name: 'Choose a change' }).getByRole('button', { name: 'PL/26/0041 · Twin Hall' }).click();
    const detail = page.getByRole('region', { name: 'Selected change' });
    await expect(detail.getByRole('complementary', { name: 'Agenda evidence' }).locator('time').last())
      .toHaveAttribute('datetime', latest.attempts[1].snapshot!.retrievedAt, { timeout: 2000 });
    await expect(detail.getByText('Earlier agenda version', { exact: false })).toHaveCount(2);
  } finally {
    intervening.child.kill('SIGKILL');
    await intervening.exited;
  }
});

test('interrupted report publication preserves the last finished check and a fresh checker can process the revision', async ({ page }) => {
  const first = await checkFixture(agenda);
  const stopped = await startCheckProcess(revisedAgenda, 'commit');
  try {
    expect(await stopped.result).toBe('before report commit');
  } finally {
    stopped.child.kill('SIGKILL');
    await stopped.exited;
  }

  const server = await createServer({ server: { host: '127.0.0.1', port: 0, strictPort: true } });
  try {
    await server.listen();
    await page.goto(server.resolvedUrls!.local[0]);
    await expect(page.getByText('A newer check has no saved result yet.', { exact: false })).toBeVisible({ timeout: 2000 });
    await expect(page.locator('.agenda-check time').first()).toHaveAttribute('datetime', first.finishedAt);
    const entry = page.getByRole('region', { name: 'Choose a change' }).getByRole('button', { name: 'PL/26/0041 · Twin Hall · 4 November 2026' });
    await entry.click();
    const detail = page.getByRole('region', { name: 'Selected change' });
    await expect(detail.getByText('GRANT subject to conditions.')).toBeVisible();
    await expect(detail.getByText('REFUSE due to loss of original fabric.')).toHaveCount(0);

    const later = await checkFixture(laterAgenda, { date: '2026-12-02', url: laterAgendaUrl });
    expect(later.state).toBe('processed');
    await page.reload();
    await expect(page.getByText('5 application observations')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Incomplete agenda check for 4 November 2026' }))
      .toHaveAttribute('href', agendaUrl, { timeout: 2000 });

    const restarted = await startCheckProcess(revisedAgenda);
    expect(await restarted.result).toMatchObject({ state: 'processed', agenda: { url: agendaUrl } });
    expect(await restarted.exited).toEqual([0, null]);
    await page.reload();
    await entry.click();
    await expect(page.getByRole('link', { name: 'Incomplete agenda check for 4 November 2026' })).toHaveCount(0);
    await expect(detail.getByText('REFUSE due to loss of original fabric.')).toBeVisible();
    await detail.getByText('Earlier agenda version', { exact: false }).click();
    await expect(detail.getByText('GRANT subject to conditions.')).toBeVisible();
  } finally {
    await server.close();
  }
});
