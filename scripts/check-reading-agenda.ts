import { defaultCadenceMs, runReadingDiscovery } from './reading-discovery/schedule.ts';

const [operation, hours, ...extra] = process.argv.slice(2);
if (extra.length || (operation !== undefined && operation !== '--schedule') ||
    (hours !== undefined && (!/^[0-9]+$/.test(hours) || Number(hours) < 1 || Number(hours) > 168))) {
  console.error('Usage: npm run check:reading-agenda [-- --schedule [hours from 1 to 168]]');
  process.exit(2);
}
const stop = new AbortController();
if (operation) {
  process.once('SIGINT', () => stop.abort());
  process.once('SIGTERM', () => stop.abort());
}
const result = await runReadingDiscovery({
  schedule: operation ? { cadenceMs: hours === undefined ? defaultCadenceMs : Number(hours) * 3_600_000, signal: stop.signal } : undefined,
  onRun: run => console.log(JSON.stringify({
    state: run.state, reason: run.reason, startedAt: run.startedAt, finishedAt: run.finishedAt, scope: run.scope,
    meetings: run.results?.map(({ observations, ...meeting }) => ({ ...meeting, observations: observations?.records.length })),
    skipped: run.skipped, directory: run.directory, requests: run.attempts.length, retries: run.retries,
  }, null, 2)),
});
if (result.state === 'busy') console.log('Local discovery port is busy. This trigger did not start a duplicate check.');
if (result.state === 'failed' || result.state === 'partial') process.exitCode = 1;
