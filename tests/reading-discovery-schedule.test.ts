import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runReadingDiscovery } from '../scripts/reading-discovery/schedule.ts';

const listing = 'https://democracy.reading.gov.uk/ieListMeetings.aspx?CommitteeId=143';
const agenda = 'https://democracy.reading.gov.uk/ieListDocuments.aspx?CId=143&MId=8001&Ver=4';
const html = (body: string, status = 200) => new Response(body, { status, headers: { 'content-type': 'text/html' } });
const meeting = '<li><a class="mgMeetingTableLnk" href="ieListDocuments.aspx?CId=143&amp;MId=8001&amp;Ver=4">4 Nov 2026</a> - Agenda</li>';
const minutes = '<td class="mgItemNumberCell"><a name="AI1"></a>1.</td><p class="mgAiTitleTxt">Minutes</p>';

test('a scheduled check coalesces check-now during retrieval, then uses the same workflow on the next tick', async () => {
  const outputRoot = await mkdtemp(join(tmpdir(), 'streetflux-schedule-'));
  const stop = new AbortController();
  let started!: () => void;
  const starting = new Promise<void>(resolve => { started = resolve; });
  let release!: () => void;
  const blocked = new Promise<void>(resolve => { release = resolve; });
  const requests: string[] = [];
  const options = {
    outputRoot,
    date: '2026-11-28',
    fetch: async (url: string) => {
      requests.push(url);
      if (requests.length === 1) {
        started();
        await blocked;
      }
      return html(url === listing ? meeting : minutes);
    },
  };

  const states: string[] = [];
  const delays: number[] = [];
  const scheduled = runReadingDiscovery({
    check: options,
    schedule: { cadenceMs: 86_400_000, signal: stop.signal, wait: async ms => { delays.push(ms); } },
    onRun: run => {
      states.push(run.state);
      if (states.length === 2) stop.abort();
    },
  });
  try {
    await starting;
    expect(await runReadingDiscovery({ check: options })).toEqual({ state: 'busy' });
    expect(requests).toEqual([listing]);
    release();
    await scheduled;
    expect(states).toEqual(['processed', 'unchanged']);
    expect(requests).toEqual([listing, agenda, listing, agenda]);
    expect(delays).toEqual([86_400_000]);
    expect(await runReadingDiscovery({ check: options })).toMatchObject({ state: 'unchanged' });
  } finally {
    stop.abort();
    release();
    await scheduled.catch(() => {});
    await rm(outputRoot, { recursive: true, force: true });
  }
});

test('check-now retries a transient source once with backoff, and never retries a 403', async () => {
  const outputRoot = await mkdtemp(join(tmpdir(), 'streetflux-retry-'));
  const requests: string[] = [];
  const waits: number[] = [];
  try {
    const result = await runReadingDiscovery({ check: {
      outputRoot,
      date: '2026-11-28',
      retryDelay: async (ms: number) => { waits.push(ms); },
      fetch: async url => {
        requests.push(url);
        if (requests.length === 1) return html('Unavailable', 503);
        return url === listing ? html(meeting) : html('Forbidden', 403);
      },
    } });
    expect(requests).toEqual([listing, listing, agenda]);
    expect(waits).toEqual([1_000]);
    expect(result).toMatchObject({ state: 'failed', retries: 1, attempts: [{ status: 503 }, { status: 200 }, { status: 403 }] });
  } finally {
    await rm(outputRoot, { recursive: true, force: true });
  }
});

test('check-now reports omitted and capped meetings without requesting either source', async () => {
  const outputRoot = await mkdtemp(join(tmpdir(), 'streetflux-cap-'));
  const requests: string[] = [];
  const listed = Array.from({ length: 7 }, (_, i) => {
    const id = 8100 + i;
    return '<li><a class="mgMeetingTableLnk" href="ieListDocuments.aspx?CId=143&amp;MId=' + id + '&amp;Ver=4">' +
      (10 + i) + ' Nov 2026</a> - Agenda</li>';
  }).join('');
  try {
    expect(await runReadingDiscovery({ check: {
      outputRoot, date: '2026-11-28', fetch: async url => html(url === listing ? meeting : minutes),
    } })).toMatchObject({ state: 'processed' });
    const capped = await runReadingDiscovery({ check: {
      outputRoot, date: '2026-11-28',
      fetch: async url => {
        requests.push(url);
        return html(url === listing ? listed : minutes);
      },
    } });
    expect(capped).toMatchObject({ state: 'partial', skipped: [
      { meetingDate: '2026-11-10', reason: expect.stringContaining('request limit') },
      { meetingDate: '2026-11-04', reason: expect.stringContaining('no longer advertised') },
    ] });
    expect(requests).toEqual([listing, ...[8106, 8105, 8104, 8103, 8102, 8101].map(id => agenda.replace('8001', String(id)))]);
  } finally {
    await rm(outputRoot, { recursive: true, force: true });
  }
});
