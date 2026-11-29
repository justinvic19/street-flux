import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { AgendaObservations, DiscoveryDisplay } from '../../src/exploration/agenda-observations.ts';

export const discoveryDirectory = '.local/reading-discovery';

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
  agenda: { url: string; meetingDate: string } | null;
  state: NonNullable<DiscoveryDisplay['lastCheck']>['state'];
  reason: string | null;
  attempts: Attempt[];
  retries: number;
  observations: AgendaObservations | null;
}

interface PendingRun {
  startedAt: string;
  fixture?: true;
}

export async function readSavedRuns(directory: string) {
  const entries = await readdir(directory, { withFileTypes: true }).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  const completed: DiscoveryRun[] = [];
  const pending: PendingRun[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || !entry.name.startsWith('run-')) continue;
    const json = await readFile(resolve(directory, entry.name, 'run.json'), 'utf8').catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return null; // Running or interrupted before the report was committed.
      throw error;
    });
    if (!json) {
      const start = entry.name.match(/^run-(\d{4}-\d{2}-\d{2}T\d{2})-(\d{2})-(\d{2}\.\d{3}Z)-(fixture-)?[A-Za-z0-9]+$/);
      if (start) pending.push({ startedAt: `${start[1]}:${start[2]}:${start[3]}`, ...(start[4] && { fixture: true }) });
      continue;
    }
    const run = JSON.parse(json) as DiscoveryRun;
    if (run.version !== 1) throw new Error('Unrecognised saved check version');
    completed.push(run);
  }
  completed.sort((a, b) => b.finishedAt.localeCompare(a.finishedAt) || b.startedAt.localeCompare(a.startedAt));
  pending.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  return { completed, pending };
}
