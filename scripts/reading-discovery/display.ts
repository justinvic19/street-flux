import type { Plugin } from 'vite';
import type { AgendaObservations, DiscoveryDisplay } from '../../src/exploration/agenda-observations.ts';
import { agendaCaptures, readSavedRuns, sameAgendaVersion } from './runs.ts';
import { meetingIdentity, meetingReference, readingObservationId } from './reading-v2.ts';

export { discoveryDirectory } from './runs.ts';

function displayCapture(agenda: AgendaObservations, retrievedAt: string): AgendaObservations {
  const ids = new Map<string, string>();
  const reference = meetingReference(agenda.agendaUrl);
  const captureTime = agenda.retrievedAt === retrievedAt ? {} : { retrievedAt };
  const records = agenda.records.map(record => {
    const id = readingObservationId(record.applicationKey, agenda.agendaUrl, record.itemId);
    ids.set(record.id, id);
    return { ...record, ...captureTime, id, meetingReference: reference };
  });
  const items = agenda.items.map(item => ({ ...item, observationIds: item.observationIds.map(id => ids.get(id) ?? id) }));
  return { ...agenda, ...captureTime, records, items };
}

async function readDisplay(directory: string, allowFixtures: boolean): Promise<DiscoveryDisplay> {
  const { completed, pending, unreadable } = await readSavedRuns(directory);
  const latest = completed.find(run => !run.fixture || allowFixtures);
  const fixture = latest ? latest.fixture : [...pending, ...unreadable].find(run => !run.fixture || allowFixtures)?.fixture;
  const lastCheck = latest ? { finishedAt: latest.finishedAt, state: latest.state, reason: latest.reason } : null;
  const checks = completed.filter(run => run.fixture === fixture);
  const agendas: AgendaObservations[] = [];
  const previousByMeeting = new Map<string, AgendaObservations>();
  // Older reports stored unchanged captures as processed. Keep transitions, including returns to older content.
  for (const { observations, retrievedAt } of agendaCaptures(checks)) {
    const meeting = meetingIdentity(observations.agendaUrl);
    const previous = previousByMeeting.get(meeting);
    if (previous && sameAgendaVersion(previous, observations)) continue;
    previousByMeeting.set(meeting, observations);
    agendas.push(displayCapture(observations, retrievedAt));
  }
  const incompleteChecks = pending.filter(run => run.fixture === fixture && !checks.some(check =>
    run.agenda && check.startedAt > run.startedAt && (check.state === 'processed' || check.state === 'unchanged') &&
    check.agenda?.url === run.agenda.url && check.agenda.meetingDate === run.agenda.meetingDate &&
    (!run.agendaHash || check.attempts.some(attempt => attempt.url === run.agenda?.url && attempt.snapshot?.sha256 === run.agendaHash)),
  )).map(({ startedAt, agenda }) => ({ startedAt, agenda }));
  const unreadableReports = unreadable.filter(run => run.fixture === fixture).length;
  return { lastCheck, agendas: agendas.reverse(), incompleteChecks, unreadableReports, fixture };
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
