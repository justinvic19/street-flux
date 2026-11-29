import type { Plugin } from 'vite';
import type { AgendaObservations, DiscoveryDisplay } from '../../src/exploration/agenda-observations.ts';
import { readSavedRuns } from './runs.ts';

export { discoveryDirectory } from './runs.ts';

async function readDisplay(directory: string, allowFixtures: boolean): Promise<DiscoveryDisplay> {
  const { completed, pending } = await readSavedRuns(directory);
  const latest = completed.find(run => !run.fixture || allowFixtures);
  const fixture = latest ? latest.fixture : pending.find(run => !run.fixture || allowFixtures)?.fixture;
  const lastCheck = latest ? { finishedAt: latest.finishedAt, state: latest.state, reason: latest.reason } : null;
  let lastStart = '';
  const versions = new Map<string, AgendaObservations>();
  for (const run of completed) {
    if (run.fixture !== fixture) continue;
    if (run.startedAt > lastStart) lastStart = run.startedAt;
    if (run.state !== 'processed' || !run.observations) continue;
    const { agendaUrl, meetingDate, sourceHash } = run.observations;
    // Keep the latest occurrence's position and the first capture's evidence dates.
    versions.set(JSON.stringify([agendaUrl, meetingDate, sourceHash]), run.observations);
  }
  const incomplete = pending.find(run => run.fixture === fixture && run.startedAt > lastStart);
  return { lastCheck, agendas: [...versions.values()], pendingSince: incomplete?.startedAt ?? null, fixture };
}

export function localDiscoveryDisplay(directory: string, allowFixtures: boolean): Plugin {
  const serve: NonNullable<Plugin['configureServer']> = server => {
    server.middlewares.use('/_streetflux/reading-discovery', (request, response) => {
      const loopback = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(request.socket.remoteAddress ?? '');
      if (request.method !== 'GET' || !loopback) {
        response.writeHead(404).end();
        return;
      }
      void readDisplay(directory, allowFixtures).then(display => {
        response.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }).end(JSON.stringify(display));
      }).catch(() => {
        response.writeHead(500, { 'cache-control': 'no-store' }).end();
      });
    });
  };
  return { name: 'streetflux-local-discovery-display', configureServer: serve, configurePreviewServer: serve as NonNullable<Plugin['configurePreviewServer']> };
}
