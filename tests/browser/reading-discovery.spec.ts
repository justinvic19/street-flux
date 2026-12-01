import { expect, test } from './browser-test';
import AxeBuilder from '@axe-core/playwright';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'vite';
import { createHash } from 'node:crypto';
import { readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { checkReadingAgenda } from '../../scripts/reading-discovery/check.ts';
import { runReadingDiscovery } from '../../scripts/reading-discovery/schedule.ts';

// Synthetic ModernGov examples. The expected applications and dates come from these authored facts.
const listingUrl = 'https://democracy.reading.gov.uk/ieListMeetings.aspx?CommitteeId=143';
const agendaUrl = 'https://democracy.reading.gov.uk/ieListDocuments.aspx?CId=143&MId=7501&Ver=4';
const listing = `<ul class="mgNonBulletTableList">
  <li><a class="mgMeetingTableLnk" href="ieListDocuments.aspx?CId=143&amp;MId=7502&amp;Ver=4">2 Dec 2026&nbsp;6.30 pm</a> - Agenda</li>
  <li><a class="mgMeetingTableLnk" href="ieListDocuments.aspx?CId=143&amp;MId=7501&amp;Ver=4">4 Nov 2026&nbsp;6.30 pm</a> - Agenda, Draft Minutes</li>
  <li><a class="mgMeetingTableLnk" href="ieListDocuments.aspx?CId=143&amp;MId=7500&amp;Ver=4">7 Jul 2026&nbsp;6.30 pm</a> - Agenda</li>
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

const supportedAgenda = agenda.replace(/<tr><td class="mgItemNumberCell"><a name="AI20".*?<\/tr>/, '');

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
  const fixtureCard = list.getByRole('button', { name: 'PL/26/0041 · Twin Hall' });
  await expect(fixtureCard.getByText('Synthetic fixture observation')).toBeVisible();
  await expect(fixtureCard).toHaveAccessibleName(/Synthetic fixture observation/);
  await fixtureCard.click();
  const detail = page.getByRole('region', { name: 'Selected change' });
  await expect(detail.getByText('Repair part of the roof.')).toBeVisible();
  await expect(detail.getByText('GRANT subject to conditions.')).toBeVisible();
  await expect(detail.getByText('4 November 2026')).toBeVisible();
  await expect(detail.getByText('Unknown', { exact: true }).first()).toBeVisible();
  await expect(detail.getByRole('link', { name: 'Agenda item 17.' })).toHaveAttribute('href', `${agendaUrl}#AI17`);
  await expect(detail.getByText('Possible reference matches')).toBeVisible();
  const fromList = await detail.innerText();

  await detail.getByRole('button', { name: 'Back to all changes' }).click();
  await list.getByRole('button', { name: 'PL/26/0043 · Felling of an Oak at Unknown House' }).click();
  await expect(detail.getByText('No usable reference geography', { exact: true })).toBeVisible();
  await expect(detail.getByRole('link', { name: 'Agenda item 18.' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Select PL\/26\/0043.* on map/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Select PL/26/0041 · Twin Hall on map' })).toHaveCount(2);
  await page.getByRole('button', { name: 'Select PL/26/0041 · Twin Hall on map' }).first().press('Enter');
  expect(await detail.innerText()).toBe(fromList);
  await expect(page.getByText('Frozen reference data date: 14 November 2023', { exact: false })).toBeVisible();
  const accountingSummary = page.getByText('Agenda item accounting', { exact: true });
  await accountingSummary.click();
  const accounting = page.locator('details').filter({ has: accountingSummary });
  await expect(accounting.getByText('Source attribution: Reading Borough Council, Planning Applications Committee.', { exact: true })).toBeVisible();
  await expect(accounting.getByText('Private local working basis for council-authored agenda text', { exact: false })).toBeVisible();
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
  await expect(page.getByText('Showing observations saved by an earlier check.')).toBeVisible();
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
  const first = await checkFixture(supportedAgenda);
  const repeat = await checkFixture(supportedAgenda);

  expect(first.state).toBe('processed');
  expect(repeat.state).toBe('unchanged');
  expect(repeat.attempts.map(attempt => [attempt.url, attempt.status])).toEqual([[listingUrl, 200], [agendaUrl, 200]]);
  expect(repeat.observations).toBeNull();
  await page.goto('/');
  await expect(page.getByText('Synthetic fixtures', { exact: false })).toBeVisible();
  await expect(page.getByText('Agenda unchanged.', { exact: false }).filter({ visible: true })).toBeVisible();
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
  await writeFile(resolve(unknown.directory, 'run.json'), JSON.stringify({ ...unknown, version: 99 }));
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
  await page.locator('summary').filter({ hasText: 'Meeting 4 November 2026 · Retrieved' }).click();
  await expect(page.getByText('Unsupported application heading; needs review')).toBeVisible();
  await detail.screenshot({ path: testInfo.outputPath('saved-source-versions.png') });
});

test('a return to earlier agenda wording retains the new retrieval and both earlier captures', async ({ page }) => {
  const original = await checkFixture(agenda);
  const revision = await checkFixture(revisedAgenda);
  const reverted = await checkFixture(agenda);
  expect(reverted.state).toBe('partial');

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

const decemberListing = '<li><a class="mgMeetingTableLnk" href="ieListDocuments.aspx?CId=143&amp;MId=7502&amp;Ver=4">2 Dec 2026 6.30 pm</a> - Agenda</li>';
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
  const later = await checkFixture(laterAgenda, { date: '2026-12-02', url: laterAgendaUrl, meetings: decemberListing });
  expect(later).toMatchObject({ state: 'partial', results: [{ state: 'processed' }], skipped: [{ url: agendaUrl }] });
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
  await detail.getByRole('button', { name: 'Back to all changes' }).click();
  await list.getByRole('button', { name: 'PL/25/0041 · Twin Hall · 2 December 2026' }).click();
  await expect(detail.getByRole('heading', { name: 'Committee observation history' })).toHaveCount(0);
});

test('the council meeting identity separates same-day observations and survives a source link version change', async ({ page }) => {
  const first = await checkFixture(agenda);
  const legacy = JSON.stringify({ ...first, version: 1, state: 'processed', results: undefined }).replaceAll(/reading\.gov\.uk:(PL\/\d{2}\/\d{4}):[^":]+:(AI\d+)/g, 'reading.gov.uk:$1:2026-11-04:$2');
  await writeFile(resolve(first.directory, 'run.json'), legacy);

  const otherUrl = 'https://democracy.reading.gov.uk/ieListDocuments.aspx?CId=143&MId=7601&Ver=4';
  const otherListing = '<li><a class="mgMeetingTableLnk" href="ieListDocuments.aspx?CId=143&amp;MId=7601&amp;Ver=4">4 Nov 2026 6.30 pm</a> - Agenda</li>';
  expect((await checkFixture(agenda, { url: otherUrl, meetings: otherListing })).state).toBe('partial');

  await page.goto('/');
  await expect(page.getByText('6 application observations')).toBeVisible({ timeout: 2000 });
  const list = page.getByRole('region', { name: 'Choose a change' });
  const detail = page.getByRole('region', { name: 'Selected change' });
  await list.getByRole('button', { name: /PL\/26\/0041.*Council meeting 7601/ }).click();
  await expect(detail.getByRole('link', { name: 'Agenda item 17.' })).toHaveAttribute('href', `${otherUrl}#AI17`);
  await expect(detail.getByText('Earlier agenda version', { exact: false })).toHaveCount(0);

  const updatedUrl = 'https://democracy.reading.gov.uk/ieListDocuments.aspx?CId=143&MId=7501&Ver=5';
  expect((await checkFixture(revisedAgenda, { url: updatedUrl, meetings: listing.replace('7501&amp;Ver=4', '7501&amp;Ver=5') })).state).toBe('partial');
  await page.reload();
  await expect(page.getByText('6 application observations')).toBeVisible();
  await list.getByRole('button', { name: /PL\/26\/0041.*Council meeting 7501/ }).click();
  await expect(detail.getByText('REFUSE due to loss of original fabric.')).toBeVisible();
  await detail.getByText('Earlier agenda version', { exact: false }).click();
  await expect(detail.getByRole('region', { name: 'Earlier agenda version', exact: true }).getByRole('link', { name: 'Agenda item 17.' }))
    .toHaveAttribute('href', `${agendaUrl}#AI17`);

  const reverted = await checkFixture(agenda);
  expect(reverted.state).toBe('partial');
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
  const mapControl = page.getByRole('button', { name: 'Select PL/26/0041 · Twin Hall on map · 4 November 2026 · Council meeting 7601 · Synthetic fixture observation', exact: true }).first();
  await mapControl.press('Enter');
  await expect(detail.getByRole('link', { name: 'Agenda item 21.' })).toHaveAttribute('href', `${otherUrl}#AI21`);
  await mapControl.scrollIntoViewIfNeeded();
  const bounds = (await mapControl.boundingBox())!;
  await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  const choices = page.getByRole('region', { name: 'Overlapping locations' });
  await choices.getByRole('button', { name: 'PL/26/0041 · Twin Hall · 4 November 2026 · Council meeting 7501 · Synthetic fixture observation', exact: true }).click();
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
  if (fixture.pause === 'agenda' || fixture.pause === 'listing') {
    const write = fs.writeFile;
    fs.writeFile = async (path, ...args) => {
      await write(path, ...args);
      const captured = /([a-z]+)-[a-f0-9]+[.]html$/.exec(path)?.[1];
      if (captured !== fixture.pause) return;
      process.send(captured + ' retrieved');
      await once(process, 'message');
    };
    syncBuiltinESMExports();
  }
  const { checkReadingAgenda } = await import('./scripts/reading-discovery/check.ts');
  const run = await checkReadingAgenda({
    ...fixture.options,
    fetch: async url => {
      if (fixture.pause === 'before-listing' && url === Object.keys(fixture.sources)[0]) {
        process.send('before listing');
        await once(process, 'message');
      }
      if (!Object.hasOwn(fixture.sources, url)) throw new Error('Unexpected source request: ' + url);
      return new Response(fixture.sources[url], { headers: { 'content-type': 'text/html' } });
    },
  });
  process.send(run);
  process.disconnect();
`;

async function startCheckProcess(html: string, pause?: 'commit' | 'agenda' | 'listing' | 'before-listing', { date = '2026-11-28', sources = {} } = {}) {
  const path = resolve('tests/fixtures/reading-discovery/references.osm.pbf');
  const child = spawn(process.execPath, ['--input-type=module', '--eval', childCheck], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] });
  const exited = once(child, 'exit');
  const result = Promise.race([
    once(child, 'message').then(([message]) => message),
    exited.then(([code, signal]) => { throw new Error(`Fixture check exited before reporting (${code}, ${signal})`); }),
  ]);
  child.send({
    pause, sources: { [listingUrl]: listing, [agendaUrl]: html, ...sources },
    options: {
      outputRoot: process.env.STREETFLUX_DISCOVERY_DIR,
      date,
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
    expect(lastCompleted.state).toBe('partial');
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
    expect(latest).toMatchObject({ state: 'partial', results: [{ state: 'unchanged' }] });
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

    const later = await checkFixture(laterAgenda, { date: '2026-12-02', url: laterAgendaUrl, meetings: decemberListing });
    expect(later).toMatchObject({ state: 'partial', results: [{ state: 'processed' }], skipped: [{ url: agendaUrl }] });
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

test('check-now rechecks a previously seen agenda when a newer meeting is advertised', async ({ page }) => {
  await checkFixture(agenda);
  const requests: string[] = [];
  const result = await checkReadingAgenda({
    outputRoot: process.env.STREETFLUX_DISCOVERY_DIR!,
    date: '2026-12-02',
    fetch: async url => {
      requests.push(url);
      const html = url === listingUrl ? listing
        : url === laterAgendaUrl ? laterAgenda
        : url === agendaUrl ? revisedAgenda : '';
      return new Response(html, { headers: { 'content-type': 'text/html' } });
    },
  });
  expect(requests).toEqual([listingUrl, laterAgendaUrl, agendaUrl]);
  expect(result.state).toBe('processed');

  await page.goto('/');
  const list = page.getByRole('region', { name: 'Choose a change' });
  await expect(list.getByRole('button', { name: 'PL/26/0041 · Twin Hall · 2 December 2026' })).toBeVisible();
  await list.getByRole('button', { name: 'PL/26/0041 · Twin Hall · 4 November 2026' }).click();
  const detail = page.getByRole('region', { name: 'Selected change' });
  await expect(detail.getByText('REFUSE due to loss of original fabric.')).toBeVisible();
  await detail.getByText('Earlier agenda version', { exact: false }).click();
  await expect(detail.getByText('GRANT subject to conditions.')).toBeVisible();
});

test('main app shows a running check, partial coverage and recovery alongside retained list evidence', async ({ page }, testInfo) => {
  const outputRoot = process.env.STREETFLUX_DISCOVERY_DIR!;
  const first = await checkFixture(supportedAgenda);
  expect(first.state).toBe('processed');
  let started!: () => void;
  const starting = new Promise<void>(resolve => { started = resolve; });
  let release!: () => void;
  const blocked = new Promise<void>(resolve => { release = resolve; });
  const options = {
    date: '2026-12-02',
    outputRoot,
    fetch: async (url: string) => {
      if (url === agendaUrl) {
        started();
        await blocked;
        return new Response('Forbidden', { status: 403 });
      }
      return new Response(url === listingUrl ? listing : laterAgenda, { headers: { 'content-type': 'text/html' } });
    },
  };
  const partial = runReadingDiscovery({ check: options });
  try {
    await starting;
    await page.goto('/');
    await expect(page.getByText('Discovery check in progress.')).toBeVisible();
    await expect(page.getByText('Last successful check', { exact: false }).locator('time')).toHaveAttribute('datetime', first.finishedAt);
  } finally {
    release();
    await partial;
  }
  expect(await partial).toMatchObject({ state: 'partial', retries: 0 });
  await page.route('**/MapView.tsx*', route => route.abort());
  await page.setViewportSize({ width: 320, height: 800 });
  await page.reload();
  await page.addStyleTag({ content: ':root { font-size: 200%; }' });
  await expect(page.getByText('Check partial.', { exact: false })).toBeVisible();
  await expect(page.getByText('Saved coverage may be stale', { exact: false })).toBeVisible();
  await expect(page.getByText('Last successful check', { exact: false }).locator('time')).toHaveAttribute('datetime', first.finishedAt);
  const coverage = page.getByText('Latest check coverage', { exact: true });
  await coverage.press('Enter');
  await expect(page.getByText('Agenda unavailable: HTTP 403', { exact: false })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Meeting 2 December 2026' })).toHaveAttribute('href', laterAgendaUrl);
  await expect(page.getByRole('link', { name: 'Meeting 4 November 2026' })).toHaveAttribute('href', agendaUrl);
  await expect(page.getByText(/Map unavailable\. All changes/)).toBeVisible();
  await expect(page.getByText('An unmarked place may still have a proposal.', { exact: false })).toBeVisible();
  await page.locator('.agenda-check').screenshot({ path: testInfo.outputPath('partial-coverage-320.png') });
  const entry = page.getByRole('button', { name: 'PL/26/0041 · Twin Hall · 4 November 2026' });
  await entry.press('Enter');
  await expect(page.getByText('GRANT subject to conditions.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Agenda item 17.' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole('region', { name: 'Selected change' }).screenshot({ path: testInfo.outputPath('retained-evidence-320.png') });

  const recovered = await runReadingDiscovery({ check: {
    ...options,
    fetch: async url => new Response(url === listingUrl ? listing : url === agendaUrl ? revisedAgenda : laterAgenda,
      { headers: { 'content-type': 'text/html' } }),
  } });
  expect(recovered).toMatchObject({ state: 'processed' });
  await page.reload();
  await expect(page.getByText('Saved coverage may be stale', { exact: false })).toHaveCount(0);
  await expect(page.getByText('Check partial.', { exact: false })).toHaveCount(0);
  await entry.click();
  await expect(page.getByText('REFUSE due to loss of original fabric.')).toBeVisible();
});

test('an interrupted multi-meeting check keeps each unfinished meeting until that source is recovered', async ({ page }) => {
  const stopped = await startCheckProcess(revisedAgenda, 'commit', {
    date: '2026-12-02', sources: { [laterAgendaUrl]: laterAgenda },
  });
  try {
    expect(await stopped.result).toBe('before report commit');
  } finally {
    stopped.child.kill('SIGKILL');
    await stopped.exited;
  }
  await page.goto('/');
  const december = page.getByRole('link', { name: 'Incomplete agenda check for 2 December 2026' });
  const november = page.getByRole('link', { name: 'Incomplete agenda check for 4 November 2026' });
  await expect(december).toHaveAttribute('href', laterAgendaUrl);
  await expect(november).toHaveAttribute('href', agendaUrl);

  await checkFixture(revisedAgenda);
  await page.reload();
  await expect(december).toBeVisible();
  await expect(november).toHaveCount(0);
  const recovered = await startCheckProcess(revisedAgenda, undefined, {
    date: '2026-12-02', sources: { [laterAgendaUrl]: laterAgenda },
  });
  expect(await recovered.result).toMatchObject({ state: 'processed' });
  await recovered.exited;
  await page.reload();
  await expect(december).toHaveCount(0);
});

test('an omitted in-scope agenda is a coverage gap even if its first check was interrupted', async ({ page }) => {
  const interrupted = await startCheckProcess(revisedAgenda, 'agenda');
  try {
    expect(await interrupted.result).toBe('agenda retrieved');
  } finally {
    interrupted.child.kill('SIGKILL');
    await interrupted.exited;
  }
  const later = await checkFixture(laterAgenda, { date: '2026-12-02', url: laterAgendaUrl, meetings: decemberListing });
  expect(later).toMatchObject({ state: 'partial', skipped: [{ url: agendaUrl, meetingDate: '2026-11-04' }] });

  await page.goto('/');
  await page.getByText('Latest check coverage', { exact: true }).click();
  await expect(page.getByText('This in-scope agenda is no longer advertised in the listing.', { exact: false })).toBeVisible();
  await expect(page.getByText('No fully successful check saved.')).toBeVisible();
});

test('recovery clears current interruption warnings while preserving unfinished check history', async ({ page }, testInfo) => {
  for (const source of ['before-listing', 'agenda'] as const) {
    const interrupted = await startCheckProcess(revisedAgenda, source);
    try {
      expect(await interrupted.result).toBe(source === 'before-listing' ? 'before listing' : 'agenda retrieved');
    } finally {
      interrupted.child.kill('SIGKILL');
      await interrupted.exited;
    }
  }

  await page.goto('/');
  await expect(page.getByText('Saved coverage may be stale or incomplete.')).toBeVisible();
  const revisedUrl = agendaUrl.replace('Ver=4', 'Ver=5');
  const recovered = await checkFixture(supportedAgenda, { url: revisedUrl, meetings: listing.replace('7501&amp;Ver=4', '7501&amp;Ver=5') });
  expect(recovered.state).toBe('processed');

  await page.reload();
  await expect(page.getByText('Last successful check', { exact: false }).locator('time')).toHaveAttribute('datetime', recovered.finishedAt);
  await expect(page.getByText('Saved coverage may be stale or incomplete.')).toHaveCount(0);
  await page.getByText('Earlier interrupted checks', { exact: true }).click();
  await expect(page.getByText('Check ended before the agenda selection was saved.', { exact: false })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Unprocessed captured agenda for 4 November 2026' })).toHaveAttribute('href', agendaUrl);
  await page.locator('.agenda-check').screenshot({ path: testInfo.outputPath('recovered-interruption-history.png') });
});

test('a fully unsupported revision retains dated item accounting after recovery', async ({ page }) => {
  const first = await checkFixture(supportedAgenda);
  const unsupported = '<table class="mgAgendaItems"><tr><td class="mgItemNumberCell"><a name="AI31"></a>31.</td><td><p class="mgAiTitleTxt">Unfamiliar replacement heading</p></td></tr></table>';
  const failed = await checkFixture(unsupported);
  expect(failed).toMatchObject({ state: 'failed', results: [{ unsupportedItems: 1 }] });
  expect((await checkFixture(unsupported)).state).toBe('failed');

  await page.goto('/');
  await expect(page.getByText('Last successful check', { exact: false }).locator('time')).toHaveAttribute('datetime', first.finishedAt);
  await expect(page.getByText('3 application observations')).toBeVisible();

  expect((await checkFixture(revisedAgenda)).state).toBe('processed');
  await page.reload();
  await expect(page.getByText('3 application observations')).toBeVisible();
  await page.getByText('Earlier saved agenda accounting', { exact: true }).click();
  const capture = page.locator('details').filter({ has: page.locator('summary').filter({ hasText: 'Unsupported capture · Meeting 4 November 2026' }) }).last();
  const summary = capture.locator('summary');
  await expect(summary.locator('time')).toHaveAttribute('datetime', failed.attempts[1].snapshot!.retrievedAt);
  await summary.click();
  await expect(capture.getByRole('link', { name: 'Agenda item 31.' })).toHaveAttribute('href', agendaUrl + '#AI31');
  await expect(capture.getByText('Unsupported application heading; needs review', { exact: false })).toBeVisible();
  await expect(page.getByText('Saved coverage may be stale or incomplete.')).toHaveCount(0);
});

test('invalid saved reference geometry leaves usable agenda evidence and the rest of the map', async ({ page }) => {
  const result = await checkFixture(supportedAgenda);
  const reportPath = resolve(result.directory, 'run.json');
  const report = JSON.parse(await readFile(reportPath, 'utf8'));
  const [first, second] = report.results[0].observations.records;
  first.match.features[0].geometry = { type: 'Point', coordinates: [190, 51.45] };
  second.match.features[0].geometry = { type: 'Polygon', coordinates: [[[-.97, 51.45], [-.96, 51.45], [-.96, 51.46], [-.97, 51.46]]] };
  await writeFile(reportPath, JSON.stringify(report));

  await page.goto('/');
  const list = page.getByRole('region', { name: 'Choose a change' });
  const detail = page.getByRole('region', { name: 'Selected change' });
  for (const ref of ['0041', '0042']) {
    await list.getByRole('button', { name: 'PL/26/' + ref + ' · Twin Hall' }).click();
    await expect(detail.getByText('Saved reference geometry did not pass validation.', { exact: false })).toBeVisible();
    await expect(detail.getByRole('link', { name: 'Agenda item 17.' })).toHaveAttribute('href', agendaUrl + '#AI17');
    await expect(page.getByRole('button', { name: 'Select PL/26/' + ref + ' · Twin Hall on map' })).toHaveCount(0);
    await detail.getByRole('button', { name: 'Back to all changes' }).click();
  }
  await expect(page.getByRole('button', { name: 'Select Friar Street enhancements on map' })).toBeVisible();
});

test('an alternate live directory displays only live status and reports', async ({ page }) => {
  await checkFixture(supportedAgenda);
  const fixtureMode = process.env.STREETFLUX_DISCOVERY_FIXTURES;
  delete process.env.STREETFLUX_DISCOVERY_FIXTURES;
  let server: Awaited<ReturnType<typeof createServer>>;
  try {
    server = await createServer({ server: { host: '127.0.0.1', port: 0, strictPort: true } });
  } finally {
    if (fixtureMode !== undefined) process.env.STREETFLUX_DISCOVERY_FIXTURES = fixtureMode;
  }
  await server.listen();
  const request = globalThis.fetch;
  let markStarted!: () => void;
  const started = new Promise<void>(resolve => { markStarted = resolve; });
  let finish!: () => void;
  const blocked = new Promise<void>(resolve => { finish = resolve; });
  globalThis.fetch = async () => {
    markStarted();
    await blocked;
    return new Response('Synthetic access refusal', { status: 403 });
  };
  const checking = runReadingDiscovery({ check: {
    outputRoot: process.env.STREETFLUX_DISCOVERY_DIR!, date: '2026-11-28',
  } });
  try {
    await started;
    await page.goto(server.resolvedUrls!.local[0]);
    await expect(page.getByText('Discovery check in progress.')).toBeVisible();
    await expect(page.getByText('No saved committee check yet.')).toBeVisible();
    await expect(page.getByText('Synthetic fixtures.')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'PL/26/0041 · Twin Hall' })).toHaveCount(0);
    finish();
    expect(await checking).toMatchObject({ state: 'failed' });
    await page.reload();
    await expect(page.getByText('Check failed. Committee listing unavailable: HTTP 403', { exact: false })).toBeVisible();
    await expect(page.getByText('No fully successful check saved.')).toBeVisible();
    await page.goto('/');
    await expect(page.getByText('Synthetic fixtures.')).toBeVisible();
    await expect(page.getByText('Check failed.', { exact: false })).toHaveCount(0);
  } finally {
    finish();
    await checking;
    globalThis.fetch = request;
    await server.close();
  }
});

test('the list, map and overlap controls distinguish repeated applications at different agenda items', async ({ page }, testInfo) => {
  const duplicateItem = '<tr><td class="mgItemNumberCell"><a name="AI21"></a>21.</td><td><p class="mgAiTitleTxt">PL/26/0041 (FUL) - Twin Hall</p></td></tr>';
  await checkFixture(revisedAgenda.replace(/<\/table>$/, duplicateItem + '</table>'));
  await page.goto('/');
  const list = page.getByRole('region', { name: 'Choose a change' });
  const item17 = list.getByRole('button', { name: /PL\/26\/0041.*Agenda item 17/ });
  const item21 = list.getByRole('button', { name: /PL\/26\/0041.*Agenda item 21/ });
  const detail = page.getByRole('region', { name: 'Selected change' });
  await expect(item17.getByText('Agenda item 17.', { exact: false })).toBeVisible();
  await expect(item21.getByText('Agenda item 21.', { exact: false })).toBeVisible();

  const mapControl = page.getByRole('button', { name: /Select PL\/26\/0041.*on map.*Agenda item 21/ }).first();
  await expect(mapControl).toHaveAccessibleName(/Synthetic fixture observation/);
  await expect(page.locator('.map-full-label').filter({ hasText: /PL\/26\/0041.*Synthetic fixture observation/ }).first()).toBeVisible();
  await mapControl.press('Enter');
  await expect(detail.getByRole('link', { name: 'Agenda item 21.' })).toHaveAttribute('href', agendaUrl + '#AI21');
  await expect(page.getByRole('status').filter({ hasText: 'Selected:' })).toContainText('Agenda item 21.');

  await mapControl.scrollIntoViewIfNeeded();
  const bounds = (await mapControl.boundingBox())!;
  await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  const choices = page.getByRole('region', { name: 'Overlapping locations' });
  await choices.screenshot({ path: testInfo.outputPath('same-meeting-items.png') });
  const choice = choices.getByRole('button', { name: /PL\/26\/0041.*Agenda item 17.*Synthetic fixture observation/ });
  await expect(choice).toContainText('Synthetic fixture observation');
  await choice.click();
  await expect(detail.getByRole('link', { name: 'Agenda item 17.' })).toHaveAttribute('href', agendaUrl + '#AI17');
  await expect(page.getByRole('status').filter({ hasText: 'Selected:' })).toContainText('Agenda item 17.');
});

test('an older check finishing late does not undo recovery of an interrupted selection', async ({ page }) => {
  const opening = await startCheckProcess(supportedAgenda, 'listing');
  try {
    expect(await opening.result).toBe('listing retrieved');
    const interrupted = await startCheckProcess(revisedAgenda, 'before-listing');
    try {
      expect(await interrupted.result).toBe('before listing');
    } finally {
      interrupted.child.kill('SIGKILL');
      await interrupted.exited;
    }
    expect((await checkFixture(revisedAgenda)).state).toBe('processed');
    const closed = once(opening.child, 'message');
    opening.child.send('continue');
    const [lastFinished] = await closed;
    expect(lastFinished.state).toBe('processed');
    expect(await opening.exited).toEqual([0, null]);

    await page.goto('/');
    await expect(page.getByText('Last successful check', { exact: false }).locator('time')).toHaveAttribute('datetime', lastFinished.finishedAt);
    await expect(page.getByText('Saved coverage may be stale or incomplete.')).toHaveCount(0);
    await expect(page.getByText('Earlier interrupted checks', { exact: true })).toBeVisible();
  } finally {
    opening.child.kill('SIGKILL');
    await opening.exited;
  }
});

test('a saved listing identifies its bounded previous targets when selection was interrupted', async ({ page }) => {
  const interrupted = await startCheckProcess(revisedAgenda, 'listing');
  try {
    expect(await interrupted.result).toBe('listing retrieved');
  } finally {
    interrupted.child.kill('SIGKILL');
    await interrupted.exited;
  }
  const later = await checkFixture(laterAgenda, { date: '2026-12-02', url: laterAgendaUrl, meetings: decemberListing });
  expect(later).toMatchObject({ state: 'partial', skipped: [{ url: agendaUrl, meetingDate: '2026-11-04' }] });

  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Incomplete agenda check for 4 November 2026' })).toHaveAttribute('href', agendaUrl);
  await expect(page.getByText('No fully successful check saved.')).toBeVisible();
});

for (const phase of ['listing', 'commit'] as const) {
  test(`an interrupted check at the ${phase} boundary retains an advertised meeting beyond its request limit`, async ({ page }, testInfo) => {
    const minutes = '<table class="mgAgendaItems"><tr><td class="mgItemNumberCell"><a name="AI1"></a>1.</td><td><p class="mgAiTitleTxt">Minutes</p></td></tr></table>';
    const meetingRow = (id: number, day: number) =>
      `<li><a class="mgMeetingTableLnk" href="ieListDocuments.aspx?CId=143&amp;MId=${id}&amp;Ver=4">${day} Nov 2026</a> - Agenda</li>`;
    const selected = [8106, 8105, 8104, 8103, 8102, 8101];
    const selectedListing = selected.map((id, index) => meetingRow(id, 16 - index)).join('');
    const selectedSources = Object.fromEntries(selected.map(id => [agendaUrl.replace('7501', String(id)), minutes]));
    const cappedUrl = agendaUrl.replace('7501', '8100');
    const interrupted = await startCheckProcess(minutes, phase, {
      sources: { [listingUrl]: selectedListing + meetingRow(8100, 10), ...selectedSources },
    });
    try {
      expect(await interrupted.result).toBe(phase === 'listing' ? 'listing retrieved' : 'before report commit');
    } finally {
      interrupted.child.kill('SIGKILL');
      await interrupted.exited;
    }

    await page.goto('/');
    await expect(page.getByRole('link', { name: /Incomplete agenda check for/ })).toHaveCount(6);
    await expect(page.getByRole('link', { name: 'Incomplete agenda check for 10 November 2026' })).toHaveCount(0);

    const followUp = await startCheckProcess(minutes, undefined, {
      sources: { [listingUrl]: selectedListing, ...selectedSources },
    });
    expect(await followUp.result).toMatchObject({ attempts: [listingUrl, ...Object.keys(selectedSources)].map(url => ({ url, status: 200 })) });
    expect(await followUp.exited).toEqual([0, null]);

    await page.reload();
    await page.getByText('Latest check coverage', { exact: true }).click();
    await expect(page.getByText('Check partial.', { exact: false })).toBeVisible({ timeout: 2000 });
    await expect(page.getByText('No fully successful check saved.')).toBeVisible();
    await expect(page.getByText('At most 6 agendas. 7 requests, including 0 retries.', { exact: false })).toBeVisible();
    const omitted = page.getByRole('link', { name: 'Meeting 10 November 2026' });
    await expect(omitted).toHaveAttribute('href', cappedUrl);
    await expect(omitted.locator('..')).toContainText('Skipped. This in-scope agenda is no longer advertised in the listing.');
    await page.locator('.agenda-check').screenshot({ path: testInfo.outputPath('interrupted-listing-coverage.png') });
  });
}

test('a parser-level unsupported capture retains dated source evidence and attribution after recovery', async ({ page }, testInfo) => {
  const supported = await checkFixture(supportedAgenda);
  const failed = await checkFixture('<main><h1>Synthetic unrecognised agenda structure</h1></main>');
  expect(failed).toMatchObject({ state: 'failed', observations: null });
  const captured = failed.attempts[1].snapshot!;
  await page.goto('/');
  await expect(page.getByText('Last successful check', { exact: false }).locator('time')).toHaveAttribute('datetime', supported.finishedAt);
  await expect(page.getByText('3 application observations')).toBeVisible();

  await page.getByText('Agenda item accounting', { exact: true }).click();
  await expect(page.getByRole('link', { name: 'Council agenda for 4 November 2026' })).toHaveAttribute('href', agendaUrl);

  await checkFixture(revisedAgenda);
  await page.reload();
  await page.getByText('Earlier saved agenda accounting', { exact: true }).click();
  const history = page.locator('details').filter({ has: page.locator('summary').filter({ hasText: 'Unsupported capture · Meeting 4 November 2026' }) }).last();
  await expect(history.locator('summary time')).toHaveAttribute('datetime', captured.retrievedAt);
  await history.locator('summary').click();
  await expect(history.getByRole('link', { name: 'Council agenda for 4 November 2026' })).toHaveAttribute('href', agendaUrl);
  await expect(history.getByText('Agenda item format or access is unrecognised', { exact: false })).toBeVisible();
  await expect(history.getByText(captured.sha256, { exact: true })).toBeVisible();
  await expect(history.getByText('Reading Borough Council, Planning Applications Committee', { exact: false })).toBeVisible();
  await expect(history.getByText('Private local working basis for council-authored agenda text', { exact: false })).toBeVisible();
  await expect(history.getByRole('link', { name: /Agenda item/ })).toHaveCount(0);
  await history.screenshot({ path: testInfo.outputPath('unsupported-capture-history.png') });
});

test('saved shapes with swapped coordinates or missing source nodes stay available through the agenda list', async ({ page }) => {
  const result = await checkFixture(supportedAgenda);
  const reportPath = resolve(result.directory, 'run.json');
  const report = JSON.parse(await readFile(reportPath, 'utf8'));
  const [first, second] = report.results[0].observations.records;
  const polygon = first.match.features.find((feature: { geometry: { type: string } }) => feature.geometry.type === 'Polygon');
  expect(polygon).toBeDefined();
  polygon.geometry.coordinates = polygon.geometry.coordinates.map((ring: [number, number][]) => ring.map(([lon, lat]) => [lat, lon]));
  second.match.features[0].properties = { crs: 'EPSG:4326; longitude, latitude' };
  await writeFile(reportPath, JSON.stringify(report));

  await page.goto('/');
  const list = page.getByRole('region', { name: 'Choose a change' });
  const detail = page.getByRole('region', { name: 'Selected change' });
  for (const ref of ['0041', '0042']) {
    await list.getByRole('button', { name: 'PL/26/' + ref + ' · Twin Hall' }).click();
    await expect(detail.getByText('Saved reference geometry did not pass validation.', { exact: false })).toBeVisible();
    await expect(detail.getByRole('link', { name: 'Agenda item 17.' })).toHaveAttribute('href', agendaUrl + '#AI17');
    await expect(page.getByRole('button', { name: 'Select PL/26/' + ref + ' · Twin Hall on map' })).toHaveCount(0);
    await detail.getByRole('button', { name: 'Back to all changes' }).click();
  }
  await expect(page.getByRole('button', { name: 'Select Friar Street enhancements on map' })).toBeVisible();
});

test('matching saved shapes and nodes outside the pilot are available only through the agenda list', async ({ page }) => {
  const result = await checkFixture(supportedAgenda);
  const reportPath = resolve(result.directory, 'run.json');
  const report = JSON.parse(await readFile(reportPath, 'utf8'));
  const [first] = report.results[0].observations.records;
  const polygon = first.match.features.find((feature: { geometry: { type: string } }) => feature.geometry.type === 'Polygon');
  expect(polygon).toBeDefined();
  const swap = ([lon, lat]: [number, number]) => [lat, lon];
  polygon.geometry.coordinates = polygon.geometry.coordinates.map((ring: [number, number][]) => ring.map(swap));
  for (const node of polygon.properties.nodes) node.coordinates = swap(node.coordinates);
  await writeFile(reportPath, JSON.stringify(report));

  await page.goto('/');
  const list = page.getByRole('region', { name: 'Choose a change' });
  await list.getByRole('button', { name: 'PL/26/0041 · Twin Hall' }).click();
  const detail = page.getByRole('region', { name: 'Selected change' });
  await expect(detail.getByText('Saved reference geometry did not pass validation.', { exact: false })).toBeVisible();
  await expect(detail.getByRole('link', { name: 'Agenda item 17.' })).toHaveAttribute('href', agendaUrl + '#AI17');
  await expect(page.getByRole('button', { name: 'Select PL/26/0041 · Twin Hall on map' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Select PL/26/0042 · Twin Hall on map' }).first()).toBeVisible();
});
