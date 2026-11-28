import { checkReadingAgenda } from './reading-discovery/check.ts';

const run = await checkReadingAgenda();
console.log(JSON.stringify({
  state: run.state, reason: run.reason, scope: run.scope, agenda: run.agenda, directory: run.directory,
  observations: run.observations?.records.length, requests: run.attempts.length, retries: run.retries,
}, null, 2));
if (run.state === 'failed') process.exitCode = 1;
