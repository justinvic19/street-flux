import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { z } from 'zod';
import type { AgendaObservations, AgendaSourceIdentity, DiscoveryDisplay } from '../../src/exploration/agenda-observations.ts';

export const discoveryDirectory = '.local/reading-discovery';
export const selectedAgendaFile = 'selected-agenda.json';

export interface Attempt {
  url: string;
  requestedAt: string;
  completedAt: string;
  status: number | null;
  contentType: string | null;
  redirect: string | null;
  failure: string | null;
  snapshot: { file: string; sha256: string; bytes: number; retrievedAt: string } | null;
}
export interface DiscoveryRun {
  version: 1;
  fixture?: true;
  parser: string;
  startedAt: string;
  finishedAt: string;
  scope: { listingUrl: string; from: string; through: string; agendaLimit: number; retryLimit: number; timeoutMs: number; maxHtmlBytes: number };
  attribution: string;
  reuseBasis: string;
  agenda: AgendaSourceIdentity | null;
  state: NonNullable<DiscoveryDisplay['lastCheck']>['state'];
  reason: string | null;
  attempts: Attempt[];
  retries: number;
  observations: AgendaObservations | null;
}

interface PendingRun {
  startedAt: string;
  fixture?: true;
  agenda: AgendaSourceIdentity | null;
  agendaHash: string | null;
}

interface CaptureTime {
  retrievedAt: string;
  requestedAt: string;
  startedAt: string;
}

export function compareCaptureTime(a: CaptureTime, b: CaptureTime) {
  return a.retrievedAt.localeCompare(b.retrievedAt) ||
    a.requestedAt.localeCompare(b.requestedAt) ||
    a.startedAt.localeCompare(b.startedAt);
}

type VersionEvidence = Pick<AgendaObservations, 'agendaUrl' | 'meetingDate' | 'sourceHash'>;

export function agendaCaptures(runs: DiscoveryRun[]) {
  const timeline = runs.flatMap(run => {
    if (!run.agenda || (run.state !== 'processed' && run.state !== 'unchanged')) return [];
    const { url: agendaUrl, meetingDate } = run.agenda;
    const attempt = run.attempts.find(attempt => attempt.url === agendaUrl);
    const retrievedAt = run.observations?.retrievedAt ?? attempt?.snapshot?.retrievedAt;
    const sourceHash = run.observations?.sourceHash ?? attempt?.snapshot?.sha256;
    if (!retrievedAt || !sourceHash) return [];
    const evidence: VersionEvidence = { agendaUrl, meetingDate, sourceHash };
    return [{ run, evidence, retrievedAt, requestedAt: attempt?.requestedAt ?? run.startedAt, startedAt: run.startedAt }];
  }).sort((a, b) => compareCaptureTime(a, b) ||
    a.run.finishedAt.localeCompare(b.run.finishedAt) ||
    a.evidence.agendaUrl.localeCompare(b.evidence.agendaUrl) ||
    a.evidence.sourceHash.localeCompare(b.evidence.sourceHash));

  // An unchanged check still observed bytes. A concurrently saved revision can make that capture a transition.
  const parsed = new Map<string, { observations: AgendaObservations; reason: string | null }>();
  return timeline.flatMap(({ run, ...capture }) => {
    const { agendaUrl, meetingDate, sourceHash } = capture.evidence;
    const key = JSON.stringify([agendaUrl, meetingDate, sourceHash]);
    if (run.observations) parsed.set(key, { observations: run.observations, reason: run.reason });
    const proof = parsed.get(key);
    return proof ? [{ ...capture, ...proof }] : [];
  });
}

export function sameAgendaVersion(a: VersionEvidence, b: VersionEvidence) {
  return a.agendaUrl === b.agendaUrl && a.meetingDate === b.meetingDate && a.sourceHash === b.sourceHash;
}

const httpsUrl = z.url({ protocol: /^https$/ });
const agendaSource = z.object({ url: httpsUrl, meetingDate: z.iso.date() });
const position = z.tuple([z.number(), z.number()]);
const referenceFeature = z.object({
  type: z.literal('Feature'),
  geometry: z.discriminatedUnion('type', [
    z.object({ type: z.literal('Point'), coordinates: position }),
    z.object({ type: z.literal('LineString'), coordinates: z.array(position).min(2) }),
    z.object({ type: z.literal('Polygon'), coordinates: z.array(z.array(position).min(4)).min(1) }),
  ]),
  properties: z.object({ candidateId: z.string().optional() }),
});
// Validate the saved fields used to compare runs and render evidence, retaining the complete parsed reports.
const observation = z.object({
  id: z.string(), applicationKey: z.string(), itemId: z.string(), itemNumber: z.string(),
  authority: z.string(), reference: z.string(), site: z.string(), originalHeading: z.string(),
  applicationType: z.string().nullable(), proposal: z.string().nullable(), recommendation: z.string().nullable(),
  conflicts: z.array(z.string()), sourceLinks: z.array(z.object({ label: z.string(), url: httpsUrl })),
  itemUrl: httpsUrl, agendaUrl: httpsUrl, reuseBasis: z.string(),
  meetingDate: z.iso.date(), publicationDate: z.iso.date().nullable(), retrievedAt: z.iso.datetime(),
  match: z.object({
    state: z.enum(['broad', 'specific', 'unmapped', 'possible']),
    names: z.array(z.string()), rationale: z.string(), limitations: z.string(),
    features: z.array(referenceFeature),
    candidates: z.array(z.object({ id: z.string(), name: z.string(), role: z.string(), rationale: z.string() })).optional(),
    rejected: z.array(z.object({ osmId: z.number(), objectType: z.string().optional(), reason: z.string() })),
  }),
});
const report = z.object({
  version: z.literal(1),
  fixture: z.literal(true).optional(),
  startedAt: z.iso.datetime(),
  finishedAt: z.iso.datetime(),
  state: z.enum(['processed', 'unchanged', 'failed', 'no-agenda']),
  reason: z.string().nullable(),
  agenda: agendaSource.nullable(),
  attempts: z.array(z.object({
    url: z.string(), requestedAt: z.iso.datetime(),
    snapshot: z.object({ sha256: z.string(), retrievedAt: z.iso.datetime() }).nullable(),
  })),
  observations: z.object({
    agendaUrl: httpsUrl,
    meetingDate: z.iso.date(),
    retrievedAt: z.iso.datetime(),
    sourceHash: z.string(),
    osm: z.object({ dataDate: z.iso.datetime().nullable(), attribution: z.string(), licence: httpsUrl, url: httpsUrl }),
    records: z.array(observation),
    items: z.array(z.object({
      itemId: z.string(), itemNumber: z.string(), itemUrl: httpsUrl, heading: z.string().nullable(),
      disposition: z.enum(['emitted', 'excluded', 'unsupported']), reason: z.string(), observationIds: z.array(z.string()),
    })),
  }).nullable(),
}).refine(run => run.state !== 'processed' || Boolean(run.observations && run.agenda));

async function readPendingAgenda(directory: string) {
  let agenda: AgendaSourceIdentity | null = null;
  try {
    const saved = agendaSource.safeParse(JSON.parse(await readFile(resolve(directory, selectedAgendaFile), 'utf8')));
    if (saved.success) agenda = saved.data;
  } catch {
    // The process may have stopped before selecting an agenda or completing its selection record.
  }
  const files = await readdir(directory).catch(() => []);
  const agendaHash = files.map(file => file.match(/^agenda-([a-f\d]{64})\.html$/)?.[1]).find(Boolean) ?? null;
  return { agenda, agendaHash };
}

export async function readSavedRuns(directory: string) {
  const entries = await readdir(directory, { withFileTypes: true }).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  const completed: DiscoveryRun[] = [];
  const pending: PendingRun[] = [];
  const unreadable: { fixture?: true }[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || !entry.name.startsWith('run-')) continue;
    const start = entry.name.match(/^run-(\d{4}-\d{2}-\d{2}T\d{2})-(\d{2})-(\d{2}\.\d{3}Z)-(fixture-)?[A-Za-z0-9]+$/);
    const fixture = start?.[4] ? true : undefined;
    try {
      const json = await readFile(resolve(directory, entry.name, 'run.json'), 'utf8');
      const value: unknown = JSON.parse(json);
      if (!report.safeParse(value).success) throw new Error('Unrecognised saved check report');
      completed.push(value as DiscoveryRun);
    } catch (error) {
      if (start && (error as NodeJS.ErrnoException).code === 'ENOENT') {
        pending.push({
          startedAt: `${start[1]}:${start[2]}:${start[3]}`, fixture,
          ...await readPendingAgenda(resolve(directory, entry.name)),
        });
      } else {
        unreadable.push({ fixture });
      }
    }
  }
  completed.sort((a, b) => b.finishedAt.localeCompare(a.finishedAt) || b.startedAt.localeCompare(a.startedAt));
  pending.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  return { completed, pending, unreadable };
}
