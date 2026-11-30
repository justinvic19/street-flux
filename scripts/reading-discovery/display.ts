import type { Plugin } from 'vite';
import type { AgendaObservations, DiscoveryDisplay } from '../../src/exploration/agenda-observations.ts';
import { agendaCaptures, meetingResults, readSavedRuns, sameAgendaVersion, validSavedReference } from './runs.ts';
import { meetingIdentity, meetingReference, readingObservationId } from './reading-v2.ts';
import { defaultCadenceMs, readDiscoveryActivity } from './schedule.ts';

export { discoveryDirectory } from './runs.ts';

function displayCapture(agenda: AgendaObservations, retrievedAt: string): AgendaObservations {
  const ids = new Map<string, string>();
  const reference = meetingReference(agenda.agendaUrl);
  const captureTime = agenda.retrievedAt === retrievedAt ? {} : { retrievedAt };
  const records = agenda.records.map(record => {
    const id = readingObservationId(record.applicationKey, agenda.agendaUrl, record.itemId);
    ids.set(record.id, id);
    const match = record.match.features.every(validSavedReference) ? record.match : {
      state: 'unmapped' as const, role: 'no usable reference geography', names: [],
      rationale: 'Saved reference geometry did not pass validation.',
      limitations: record.match.limitations, features: [], rejected: record.match.rejected,
    };
    return { ...record, ...captureTime, id, meetingReference: reference, match };
  });
  const items = agenda.items.map(item => ({ ...item, observationIds: item.observationIds.map(id => ids.get(id) ?? id) }));
  return { ...agenda, ...captureTime, records, items };
}

async function readDisplay(directory: string, fixtureMode: boolean): Promise<DiscoveryDisplay> {
  const { completed, pending, unreadable } = await readSavedRuns(directory);
  const fixture = fixtureMode ? true : undefined;
  const checks = completed.filter(run => run.fixture === fixture);
  const latest = checks[0];
  const [schedule, checking] = await Promise.all([
    readDiscoveryActivity(directory, fixtureMode, 'schedule'),
    readDiscoveryActivity(directory, fixtureMode, 'check'),
  ]);
  const lastCheck = latest ? {
    finishedAt: latest.finishedAt, state: latest.state, reason: latest.reason, scope: latest.scope,
    meetings: meetingResults(latest).map(({ observations: _, ...meeting }) => meeting),
    excludedMeetings: latest.excludedMeetings, skipped: latest.skipped ?? [],
    requests: latest.attempts.length, retries: latest.retries,
  } : null;
  const successes = checks.filter(run => (run.state === 'processed' || run.state === 'unchanged' || run.state === 'no-agenda') &&
    meetingResults(run).every(result => result.unsupportedItems === 0));
  const [success] = successes;
  const lastSuccess = success ? { finishedAt: success.finishedAt, scope: success.scope } : null;
  const lastAttemptAt = [checking?.startedAt, ...checks.map(run => run.startedAt),
    ...pending.filter(run => run.fixture === fixture).map(run => run.startedAt)]
    .reduce<string | null>((last, time) => time && (!last || time > last) ? time : last, null);
  const overdue = Boolean(lastSuccess && Date.now() - Date.parse(lastSuccess.finishedAt) > (schedule?.cadenceMs ?? defaultCadenceMs));
  const agendas: DiscoveryDisplay['agendas'] = [];
  const previousByMeeting = new Map<string, DiscoveryDisplay['agendas'][number]>();
  // Keep transitions, including returns to earlier content and changes in whether it could be processed.
  const captures = agendaCaptures(checks);
  for (const { evidence, observations, retrievedAt, unsupported, reason, attribution, reuseBasis } of captures) {
    const meeting = meetingIdentity(evidence.agendaUrl);
    const previous = previousByMeeting.get(meeting);
    if (previous && sameAgendaVersion(previous, evidence) && previous.unsupported === unsupported &&
        Boolean(previous.observations) === Boolean(observations)) continue;
    const capture = { ...evidence, retrievedAt, unsupported, reason, attribution, reuseBasis,
      observations: observations ? displayCapture(observations, retrievedAt) : null };
    previousByMeeting.set(meeting, capture);
    agendas.push(capture);
  }
  const incompleteChecks: DiscoveryDisplay['incompleteChecks'] = [];
  const interruptedHistory: DiscoveryDisplay['interruptedHistory'] = [];
  for (const { fixture: runFixture, startedAt, targets } of pending) {
    if (runFixture !== fixture || (checking && startedAt >= checking.startedAt)) continue;
    for (const { agenda, agendaHash } of targets) {
      const recovered = agenda ? checks.some(check => check.startedAt > startedAt &&
        meetingResults(check).some(result => meetingIdentity(result.url) === meetingIdentity(agenda.url) &&
          (result.state === 'processed' || result.state === 'unchanged') && result.unsupportedItems === 0)) :
        successes.some(check => check.startedAt > startedAt);
      if (!recovered) {
        incompleteChecks.push({ startedAt, agenda });
        continue;
      }
      const unprocessedHash = agenda && agendaHash && !captures.some(({ evidence }) => sameAgendaVersion(evidence, {
        agendaUrl: agenda.url, meetingDate: agenda.meetingDate, sourceHash: agendaHash,
      })) ? agendaHash : null;
      interruptedHistory.push({ startedAt, agenda, unprocessedHash });
    }
  }
  const unreadableReports = unreadable.filter(run => run.fixture === fixture).length;
  return { lastCheck, lastAttemptAt, lastSuccess, activity: { checking: Boolean(checking), schedule }, overdue,
    agendas: agendas.reverse(), incompleteChecks, interruptedHistory, unreadableReports, fixture };
}

export function localDiscoveryDisplay(directory: string, fixtureMode: boolean): Plugin {
  const serve: NonNullable<Plugin['configureServer']> = server => {
    server.middlewares.use('/_streetflux/reading-discovery', (request, response) => {
      const loopback = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(request.socket.remoteAddress ?? '');
      if (request.method !== 'GET' || !loopback) {
        response.writeHead(404).end();
        return;
      }
      void readDisplay(directory, fixtureMode).then(display => {
        response.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }).end(JSON.stringify(display));
      }).catch(() => {
        response.writeHead(500, { 'cache-control': 'no-store' }).end();
      });
    });
  };
  return { name: 'streetflux-local-discovery-display', configureServer: serve, configurePreviewServer: serve as NonNullable<Plugin['configurePreviewServer']> };
}
