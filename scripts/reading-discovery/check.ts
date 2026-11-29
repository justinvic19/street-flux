import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rename, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { z } from 'zod';
import type { AgendaObservations } from '../../src/exploration/agenda-observations.ts';
import { listedAgenda, meetingIdentity, parserVersion, readAgenda } from './reading-v2.ts';
import { matchReferences } from './osm.ts';
import { agendaCaptures, compareCaptureTime, discoveryDirectory, readSavedRuns, sameAgendaVersion, selectedAgendaFile } from './runs.ts';
import type { Attempt, DiscoveryRun } from './runs.ts';

export const listingUrl = 'https://democracy.reading.gov.uk/ieListMeetings.aspx?CommitteeId=143';
export { discoveryDirectory } from './runs.ts';
export type { DiscoveryRun } from './runs.ts';
export const frozenOsm = {
  path: '.local/agenda-osm-readiness/berkshire-261126.osm.pbf',
  sha256: '604db94ca3ccea9263c3206ec1126227be88c17abd881dd16f3b0b1875300eb8',
};
const osmSource = {
  url: 'https://download.geofabrik.de/europe/united-kingdom/england/berkshire-261126.osm.pbf',
  attribution: '© OpenStreetMap contributors, Berkshire extract by Geofabrik',
  licence: 'https://opendatacommons.org/licenses/odbl/1-0/',
};
const pilotBounds: [number, number, number, number] = [-1.07, 51.4, -0.89, 51.5];
const lookbackDays = 90;
const maxHtmlBytes = 2 * 1024 * 1024;
const timeoutMs = 15_000;
const attribution = 'Reading Borough Council, Planning Applications Committee';
const reuseBasis = 'Private local working basis for council-authored agenda text: Reading Borough Council published OGL statement (https://www.reading.gov.uk/about-our-site/) and OGL v3 (https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). The applicability to the democracy subdomain and the information-only/no-alteration wording remain unresolved. Submitted plans, images and PDF contents are excluded.';

const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const message = (error: unknown) => error instanceof Error ? error.message : String(error);

async function readHtmlBody(response: Response) {
  if (!response.body) throw new Error('No HTML response body');
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  while (true) {
    const result = await reader.read();
    if (result.done) return Buffer.concat(chunks, bytes);
    bytes += result.value.length;
    if (bytes > maxHtmlBytes) {
      await reader.cancel();
      throw new Error(`HTML exceeds ${maxHtmlBytes} bytes`);
    }
    chunks.push(result.value);
  }
}

export async function checkReadingAgenda({
  outputRoot = discoveryDirectory,
  date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()),
  osm = frozenOsm,
  fetch: fixtureRequest,
}: {
  outputRoot?: string;
  date?: string;
  osm?: { path: string; sha256: string };
  fetch?: (url: string, init: RequestInit) => Promise<Response>;
} = {}): Promise<DiscoveryRun & { directory: string }> {
  if (fixtureRequest && resolve(outputRoot) === resolve(discoveryDirectory)) {
    throw new Error('Synthetic discovery requires a separate output directory.');
  }
  const fixture = Boolean(fixtureRequest);
  const request = fixtureRequest ?? globalThis.fetch;
  const through = z.iso.date().parse(date);
  const from = new Date(Date.parse(through) - (lookbackDays - 1) * 86400000).toISOString().slice(0, 10);
  const startedAt = new Date().toISOString();
  await mkdir(outputRoot, { recursive: true });
  const directory = await mkdtemp(resolve(outputRoot, `run-${startedAt.replaceAll(':', '-')}-${fixture ? 'fixture-' : ''}`));
  const attempts: Attempt[] = [];
  const scope = { listingUrl, from, through, agendaLimit: 1, retryLimit: 0, timeoutMs, maxHtmlBytes };

  async function acquire(url: string, kind: 'listing' | 'agenda') {
    const requestedAt = new Date().toISOString();
    let status: number | null = null;
    let contentType: string | null = null;
    let redirect: string | null = null;
    let snapshot: Attempt['snapshot'] = null;
    let failure: string | null = null;
    try {
      const response = await request(url, { redirect: 'manual', signal: AbortSignal.timeout(timeoutMs), headers: { accept: 'text/html' } });
      status = response.status;
      contentType = response.headers.get('content-type');
      redirect = response.headers.get('location');
      if (status !== 200 || !/^text\/html(?:\s*;|$)/i.test(contentType ?? '')) {
        await response.body?.cancel();
        throw new Error(status === 200 ? 'Non-HTML response' : `HTTP ${status}`);
      }
      const html = await readHtmlBody(response);
      const retrievedAt = new Date().toISOString();
      const hash = sha256(html);
      const file = `${kind}-${hash}.html`;
      await writeFile(resolve(directory, file), html, { flag: 'wx' });
      snapshot = { file, sha256: hash, bytes: html.length, retrievedAt };
      // Reading's checked agenda and listing pages declare UTF-8. Keep the actual bytes separately.
      return { html: html.toString('utf8'), retrievedAt, requestedAt, hash };
    } catch (error) {
      failure = message(error);
      throw new Error(`${kind === 'listing' ? 'Committee listing' : 'Agenda'} unavailable: ${failure}`, { cause: error });
    } finally {
      attempts.push({ url, requestedAt, completedAt: new Date().toISOString(), status, contentType, redirect, snapshot, failure });
    }
  }

  let state: DiscoveryRun['state'] = 'failed';
  let reason: string | null;
  let agenda: DiscoveryRun['agenda'] = null;
  let observations: AgendaObservations | null = null;
  try {
    const listing = await acquire(listingUrl, 'listing');
    agenda = listedAgenda(listing.html, listingUrl, from, through);
    if (!agenda) {
      state = 'no-agenda';
      reason = 'No agenda was advertised within the checked meeting dates.';
    } else {
      await writeFile(resolve(directory, selectedAgendaFile), JSON.stringify(agenda) + '\n', { flag: 'wx' });
      const snapshot = await acquire(agenda.url, 'agenda');
      const meeting = meetingIdentity(agenda.url);
      const evidence = { agendaUrl: agenda.url, meetingDate: agenda.meetingDate, sourceHash: snapshot.hash };
      const previous = agendaCaptures((await readSavedRuns(outputRoot)).completed.filter(run => Boolean(run.fixture) === fixture))
        .findLast(capture => meetingIdentity(capture.evidence.agendaUrl) === meeting &&
          compareCaptureTime(capture, { ...snapshot, startedAt }) <= 0);
      if (previous && sameAgendaVersion(previous.evidence, evidence)) {
        state = 'unchanged';
        reason = ['Agenda unchanged.', previous.reason].filter(Boolean).join(' ');
      } else {
        const { records, items } = readAgenda(snapshot.html, { ...agenda, retrievedAt: snapshot.retrievedAt, reuseBasis });
        const unsupported = items.filter(item => item.disposition === 'unsupported').length;
        const inconclusive = unsupported > 0 && records.length === 0;
        const notes: string[] = [];
        if (inconclusive) notes.push('No applications could be extracted.');
        if (unsupported) notes.push(`${unsupported} agenda ${unsupported === 1 ? 'item requires' : 'items require'} review.`);
        let dataDate: string | null = null;
        if (records.length) {
          try {
            if (sha256(await readFile(osm.path)) !== osm.sha256) throw new Error('Frozen reference SHA-256 mismatch');
            dataDate = await matchReferences(records, osm.path, pilotBounds);
          } catch (error) {
            notes.push(`Reference geography unavailable: ${message(error)}. Agenda observations are still available.`);
            for (const record of records) {
              record.match = { state: 'unmapped', role: 'no usable reference geography', names: [], rationale: 'Frozen reference geography was unavailable.',
                limitations: 'Extent of proposed works is unknown.', features: [], rejected: [] };
            }
          }
        }
        observations = { ...evidence, retrievedAt: snapshot.retrievedAt,
          osm: { ...osmSource, sha256: osm.sha256, dataDate }, records, items };
        state = inconclusive ? 'failed' : 'processed';
        reason = notes.join(' ') || null;
      }
    }
  } catch (error) {
    reason = message(error);
  }
  const run: DiscoveryRun = {
    version: 1, parser: parserVersion, startedAt, finishedAt: new Date().toISOString(), scope, attribution, reuseBasis,
    agenda, state, reason, attempts, retries: 0, observations, ...(fixture && { fixture: true }),
  };
  const temporary = resolve(directory, 'run.pending');
  await writeFile(temporary, JSON.stringify(run, null, 2) + '\n', { flag: 'wx' });
  await rename(temporary, resolve(directory, 'run.json'));
  return { ...run, directory };
}
