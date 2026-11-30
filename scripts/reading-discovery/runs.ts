import { createHash } from 'node:crypto';
import { readdir, readFile, realpath } from 'node:fs/promises';
import { resolve } from 'node:path';
import { z } from 'zod';
import { coordinateSchema, shapeSchema } from '../../src/catalogue/index.ts';
import type { AgendaObservations, AgendaSourceIdentity, DiscoveryCheckState, DiscoveryScope, MeetingCheck } from '../../src/exploration/agenda-observations.ts';
import { osmReferenceCrs, osmReferenceTransformation, referenceWithinReadingPilot } from './osm.ts';
import { listedAgendas, listingUrl } from './reading-v2.ts';

export const discoveryDirectory = '.local/reading-discovery';
export const listingScopeFile = 'listing-scope.json';
export const agendaLimit = 6;
export const maxHtmlBytes = 2 * 1024 * 1024;
export const selectedAgendasFile = 'selected-agendas.json';
export const agendaFolder = (url: string) => 'source-' + createHash('sha256').update(url).digest('hex');

export async function canonicalRunRoot(path: string) {
  const absolute = await realpath(path).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== 'ENOENT') throw error;
    return resolve(path);
  });
  return process.platform === 'win32' ? absolute.toLowerCase() : absolute;
}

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
export interface MeetingResult extends MeetingCheck {
  observations: AgendaObservations | null;
}

export interface DiscoveryRun {
  version: 1 | 2;
  fixture?: true;
  parser: string;
  startedAt: string;
  finishedAt: string;
  scope: DiscoveryScope;
  attribution: string;
  reuseBasis: string;
  agenda: AgendaSourceIdentity | null;
  state: DiscoveryCheckState;
  reason: string | null;
  attempts: Attempt[];
  retries: number;
  observations: AgendaObservations | null;
  results?: MeetingResult[];
  excludedMeetings?: number;
  skipped?: (AgendaSourceIdentity & { reason: string })[];
}

export function meetingResults(run: DiscoveryRun): MeetingResult[] {
  if (run.results) return run.results;
  if (!run.agenda || run.state === 'no-agenda') return [];
  const items = run.observations?.items ?? [];
  return [{ ...run.agenda, state: run.state, reason: run.reason, observations: run.observations,
    excludedItems: items.filter(item => item.disposition === 'excluded').length,
    unsupportedItems: items.filter(item => item.disposition === 'unsupported').length }];
}

interface PendingRun {
  startedAt: string;
  fixture?: true;
  advertised: AgendaSourceIdentity[];
  targets: { agenda: AgendaSourceIdentity | null; agendaHash: string | null }[];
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
  const timeline = runs.flatMap(run => meetingResults(run).flatMap(result => {
    const { url: agendaUrl, meetingDate } = result;
    const attempt = run.attempts.find(attempt => attempt.url === agendaUrl && attempt.snapshot);
    const retrievedAt = result.observations?.retrievedAt ?? attempt?.snapshot?.retrievedAt;
    const sourceHash = result.observations?.sourceHash ?? attempt?.snapshot?.sha256;
    if (!retrievedAt || !sourceHash) return [];
    const evidence: VersionEvidence = { agendaUrl, meetingDate, sourceHash };
    return [{
      finishedAt: run.finishedAt, result, evidence, retrievedAt, requestedAt: attempt?.requestedAt ?? run.startedAt,
      startedAt: run.startedAt, attribution: run.attribution, reuseBasis: run.reuseBasis,
    }];
  })).sort((a, b) => compareCaptureTime(a, b) ||
    a.finishedAt.localeCompare(b.finishedAt) ||
    a.evidence.agendaUrl.localeCompare(b.evidence.agendaUrl) ||
    a.evidence.sourceHash.localeCompare(b.evidence.sourceHash));

  // An unchanged check still observed bytes. A concurrently saved revision can make that capture a transition.
  const parsed = new Map<string, { observations: AgendaObservations | null; reason: string | null; unsupported: boolean }>();
  return timeline.flatMap(({ result, ...capture }) => {
    const { agendaUrl, meetingDate, sourceHash } = capture.evidence;
    const key = JSON.stringify([agendaUrl, meetingDate, sourceHash]);
    if (result.observations || result.state === 'failed') parsed.set(key, {
      observations: result.observations, reason: result.reason, unsupported: result.state === 'failed',
    });
    const proof = parsed.get(key);
    return proof ? [{ ...capture, ...proof }] : [];
  });
}

export function sameAgendaVersion(a: VersionEvidence, b: VersionEvidence) {
  return a.agendaUrl === b.agendaUrl && a.meetingDate === b.meetingDate && a.sourceHash === b.sourceHash;
}

const httpsUrl = z.url({ protocol: /^https$/ });
const agendaSource = z.object({ url: httpsUrl, meetingDate: z.iso.date() });
const osmId = z.number().int().positive();
const osmObjectVersion = {
  version: z.number().int().positive().nullable(),
  timestamp: z.iso.datetime().nullable(),
};
const referenceFeature = z.object({
  type: z.literal('Feature'),
  geometry: z.union([
    z.object({ type: z.literal('Point'), coordinates: coordinateSchema }),
    shapeSchema,
  ]),
  properties: z.object({
    osmId,
    ...osmObjectVersion,
    objectType: z.enum(['node', 'way']),
    role: z.string().min(1),
    crs: z.literal(osmReferenceCrs),
    transformation: z.literal(osmReferenceTransformation),
    nodeIds: z.array(osmId).min(1),
    nodes: z.array(z.object({ id: osmId, ...osmObjectVersion, coordinates: coordinateSchema })).min(1),
    candidateId: z.string().optional(),
  }),
});

export function validSavedReference(feature: unknown) {
  const parsed = referenceFeature.safeParse(feature);
  if (!parsed.success) return false;

  const { geometry, properties: { osmId, objectType, nodeIds, nodes, candidateId } } = parsed.data;
  if (candidateId && candidateId !== `${objectType}/${osmId}`) return false;
  if (geometry.type === 'Point' && (objectType !== 'node' || nodeIds[0] !== osmId)) return false;
  if (geometry.type !== 'Point' && objectType !== 'way') return false;
  if (geometry.type === 'Polygon' && nodeIds[0] !== nodeIds.at(-1)) return false;
  const positions = geometry.type === 'Point' ? [geometry.coordinates] :
    geometry.type === 'Polygon' ? geometry.coordinates[0] : geometry.coordinates;
  return referenceWithinReadingPilot(positions) && positions.length === nodes.length && nodes.length === nodeIds.length &&
    nodes.every((node, index) => node.id === nodeIds[index] &&
      node.coordinates[0] === positions[index][0] && node.coordinates[1] === positions[index][1]);
}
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
    features: z.array(z.unknown()),
    candidates: z.array(z.object({ id: z.string(), name: z.string(), role: z.string(), rationale: z.string() })).optional(),
    rejected: z.array(z.object({ osmId: z.number(), objectType: z.string().optional(), reason: z.string() })),
  }),
});
const reportBase = z.object({
  attribution: z.string().min(1),
  reuseBasis: z.string().min(1),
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
  scope: z.object({
    listingUrl: httpsUrl, from: z.iso.date(), through: z.iso.date(),
    agendaLimit: z.number(), retryLimit: z.number(), timeoutMs: z.number(), maxHtmlBytes: z.number(),
  }),
  retries: z.number(),
});
const observations = z.object({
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
}).nullable();
const v1 = reportBase.extend({
  version: z.literal(1),
  observations,
}).refine(run => run.state !== 'processed' || Boolean(run.observations && run.agenda));
const v2 = reportBase.extend({
  version: z.literal(2),
  state: z.enum(['processed', 'unchanged', 'partial', 'failed', 'no-agenda']),
  excludedMeetings: z.number(),
  skipped: z.array(agendaSource.extend({ reason: z.string() })),
  results: z.array(agendaSource.extend({
    state: z.enum(['processed', 'unchanged', 'partial', 'failed']),
    reason: z.string().nullable(),
    excludedItems: z.number(),
    unsupportedItems: z.number(),
    observations,
  }).refine(result => (result.state !== 'processed' && result.state !== 'partial') || result.observations !== null)),
});
const report = z.union([v1, v2]);

async function savedAgendaHash(directory: string) {
  const files = await readdir(directory).catch(() => []);
  return files.map(file => file.match(/^agenda-([a-f\d]{64})\.html$/)?.[1]).find(Boolean) ?? null;
}

const pendingScope = z.object({
  listingUrl: z.literal(listingUrl),
  from: z.iso.date(),
  through: z.iso.date(),
  agendaLimit: z.number().int().min(1).max(agendaLimit),
}).refine(scope => scope.from <= scope.through);

async function recoverPendingListing(directory: string) {
  const scope = pendingScope.parse(JSON.parse(await readFile(resolve(directory, listingScopeFile), 'utf8')));
  const snapshots = (await readdir(directory)).filter(file => /^listing-[a-f\d]{64}\.html$/.test(file));
  if (snapshots.length !== 1) return null;
  const [file] = snapshots;
  const html = await readFile(resolve(directory, file));
  if (html.length > maxHtmlBytes || createHash('sha256').update(html).digest('hex') !== file.slice(8, -5)) return null;
  const advertised = listedAgendas(html.toString('utf8'), scope.listingUrl, scope.from, scope.through).agendas;
  return { advertised, selected: advertised.slice(0, scope.agendaLimit) };
}

async function pendingAgendas(directory: string, selected: AgendaSourceIdentity[]) {
  return Promise.all(selected.map(async agenda => ({
    agenda, agendaHash: await savedAgendaHash(resolve(directory, agendaFolder(agenda.url))),
  })));
}

async function readPendingTargets(directory: string, recoveredSelection: AgendaSourceIdentity[]) {
  try {
    const saved = z.array(agendaSource).parse(JSON.parse(await readFile(resolve(directory, selectedAgendasFile), 'utf8')));
    if (saved.length) return pendingAgendas(directory, saved);
  } catch {
    // No complete multi-meeting selection was saved, or this run used the legacy selection file.
  }
  try {
    const agenda = agendaSource.parse(JSON.parse(await readFile(resolve(directory, 'selected-agenda.json'), 'utf8')));
    return [{ agenda, agendaHash: await savedAgendaHash(directory) }];
  } catch {
    if (recoveredSelection.length) return pendingAgendas(directory, recoveredSelection);
    return [{ agenda: null, agendaHash: null }];
  }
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
    const fixture: true | undefined = start?.[4] ? true : undefined;
    try {
      const json = await readFile(resolve(directory, entry.name, 'run.json'), 'utf8');
      const value: unknown = JSON.parse(json);
      if (!report.safeParse(value).success) throw new Error('Unrecognised saved check report');
      const run = value as DiscoveryRun;
      completed.push(fixture ? { ...run, fixture: true } : run);
    } catch (error) {
      if (start && (error as NodeJS.ErrnoException).code === 'ENOENT') {
        const runDirectory = resolve(directory, entry.name);
        const listing = await recoverPendingListing(runDirectory).catch(() => null);
        const targets = await readPendingTargets(runDirectory, listing?.selected ?? []);
        pending.push({ startedAt: `${start[1]}:${start[2]}:${start[3]}`, fixture, targets, advertised: listing?.advertised ?? [] });
      } else {
        unreadable.push({ fixture });
      }
    }
  }
  completed.sort((a, b) => b.finishedAt.localeCompare(a.finishedAt) || b.startedAt.localeCompare(a.startedAt));
  pending.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  return { completed, pending, unreadable };
}
