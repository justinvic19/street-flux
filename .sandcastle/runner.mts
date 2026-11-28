import { randomUUID } from 'node:crypto';
import { access, appendFile } from 'node:fs/promises';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readState, updateState } from './state.mts';
import { assess, readQuota } from './quota.mts';
import { runJob, implementationRole } from './sandbox.mts';

const exec = promisify(execFile);
export async function tick(directory: string) {
  const state = await readState(directory);
  if (state.paused || !state.armed) return { ran: false, reason: state.paused ? 'user-paused' : 'not-armed' };
  if (state.phase === 'running') {
    return updateState(directory, latest => ({ ...latest, armed: false, phase: 'needs-human', reason: 'Previous controller stopped without a completed checkpoint; inspect preserved work before recovery.' }));
  }
  if (state.nextCheckAt && Date.now() / 1000 < state.nextCheckAt) return { ran: false, reason: 'waiting-reset', nextCheckAt: state.nextCheckAt };
  const decision = assess(await readQuota());
  if (!decision.eligible) return updateState(directory, latest => ({ ...latest, phase: decision.nextCheckAt ? 'quota-waiting' : 'needs-human', armed: latest.armed && !!decision.nextCheckAt, nextCheckAt: decision.nextCheckAt, reason: decision.reason }));
  if (!state.job) throw new Error('Missing approved job.');
  const prior = await exec(process.env.STREETFLUX_HOST_GH_BIN ?? 'gh', ['issue', 'view', '13', '--repo', 'justinvic19/street-flux', '--json', 'state'], { windowsHide: true, timeout: 30000 });
  if (JSON.parse(prior.stdout).state !== 'CLOSED') return updateState(directory, latest => ({ ...latest, armed: false, phase: 'needs-human', reason: 'Existing #13 delivery awaits human acceptance and tracker reconciliation; it will not be dispatched again.' }));
  const selected = await implementationRole(state.job);
  const attempt = randomUUID();
  const starting = await updateState(directory, latest => latest.paused || !latest.armed ? latest : ({ ...latest, phase: 'running', attempt, model: selected.model, nextCheckAt: null, reason: undefined }));
  if (starting.paused || !starting.armed) return { ran: false, reason: 'Stopped before dispatch.' };
  const controller = new AbortController();
  let stop: 'user-paused' | 'disabled' | 'quota-waiting' | 'quota-unavailable' | 'time-limit' | undefined;
  let nextCheckAt: number | null = null;
  let polling = false;
  const started = Date.now(); let lastQuota = started;
  const timer = setInterval(async () => {
    if (polling || controller.signal.aborted) return;
    polling = true;
    try {
      const latest = await readState(directory);
      if (latest.paused) stop = 'user-paused';
      else if (!latest.armed) stop = 'disabled';
      else if (Date.now() - started >= 45 * 60000) stop = 'time-limit';
      else if (Date.now() - lastQuota >= 60000) {
        lastQuota = Date.now(); const quota = assess(await readQuota());
        if (!quota.eligible) { stop = quota.nextCheckAt ? 'quota-waiting' : 'quota-unavailable'; nextCheckAt = quota.nextCheckAt; }
      }
    } catch { stop = 'quota-unavailable'; }
    finally { polling = false; if (stop) controller.abort(new Error(stop)); }
  }, 2000);
  const interrupt = () => { stop = 'disabled'; controller.abort(); };
  process.once('SIGINT', interrupt); process.once('SIGTERM', interrupt);
  let sessionId = state.sessionId;
  if (sessionId) {
    try { if (!state.sessionFilePath) throw new Error('No transcript'); await access(state.sessionFilePath); }
    catch { sessionId = undefined; }
  }
  try {
    const result = await runJob(state.job, directory, controller.signal, sessionId);
    const session = result.iterations.at(-1);
    return await updateState(directory, latest => ({ ...latest, armed: false, phase: 'needs-human', sessionId: session?.sessionId, sessionFilePath: session?.sessionFilePath, reason: 'Invocation returned. Inspect its branch, actual checks and independent reviews before accepting or continuing.' }));
  } catch (error) {
    await appendFile(join(directory, 'events.jsonl'), JSON.stringify({ attempt, at: new Date().toISOString(), outcome: stop ?? 'failed', error: (error as Error).message }) + '\n', { mode: 0o600 });
    return await updateState(directory, latest => ({ ...latest,
      armed: stop === 'quota-waiting' ? latest.armed : false,
      phase: stop === 'quota-waiting' ? 'quota-waiting' : stop === 'user-paused' ? 'paused' : stop ? 'needs-human' : 'failed',
      nextCheckAt, reason: stop ?? 'Execution failed; inspect private logs and preserved branch before continuing.',
    }));
  } finally { clearInterval(timer); process.removeListener('SIGINT', interrupt); process.removeListener('SIGTERM', interrupt); }
}
