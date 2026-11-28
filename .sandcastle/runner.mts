import { randomUUID } from 'node:crypto';
import { access, appendFile, readFile } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readState, updateState } from './state.mts';
import { assess, readQuota } from './quota.mts';
import { runJob, implementationRole } from './sandbox.mts';

const exec = promisify(execFile);
export async function dispatchDecision(directory: string) {
  const state = await readState(directory);
  if (state.paused || !state.armed) return { eligible: false, reason: state.paused ? 'user-paused' : 'not-armed', phase: state.phase, nextCheckAt: null };
  if (state.phase === 'running') return { eligible: false, reason: 'Previous controller stopped without a completed checkpoint; inspect preserved work before recovery.', phase: 'needs-human', nextCheckAt: null };
  if (state.nextCheckAt && Date.now() / 1000 < state.nextCheckAt) return { eligible: false, reason: 'waiting-reset', phase: 'quota-waiting', nextCheckAt: state.nextCheckAt };
  const decision = assess(await readQuota());
  if (!decision.eligible) return { ...decision, phase: decision.nextCheckAt ? 'quota-waiting' : 'needs-human' };
  if (!state.job) throw new Error('Missing approved job.');
  const prior = await exec(process.env.STREETFLUX_HOST_GH_BIN ?? 'gh', ['issue', 'view', '13', '--repo', 'justinvic19/street-flux', '--json', 'state'], { windowsHide: true, timeout: 30000 });
  if (JSON.parse(prior.stdout).state !== 'CLOSED') return { eligible: false, phase: 'needs-human', nextCheckAt: null, reason: 'Existing #13 delivery awaits human acceptance and tracker reconciliation; it will not be dispatched again.' };
  return { eligible: true, reason: 'available', phase: 'configured', nextCheckAt: null };
}
export async function tick(directory: string) {
  const decision = await dispatchDecision(directory);
  if (!decision.eligible) {
    if (['user-paused', 'not-armed'].includes(decision.reason)) return { ran: false, reason: decision.reason };
    return updateState(directory, latest => ({ ...latest, phase: decision.phase, armed: latest.armed && decision.phase === 'quota-waiting', nextCheckAt: decision.nextCheckAt, reason: decision.reason }));
  }
  const state = await readState(directory);
  if (!state.job) throw new Error('Missing approved job.');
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
  let sessionId: string | undefined;
  try {
    const checkpoint = JSON.parse(await readFile(join(directory, 'checkpoint.json'), 'utf8'));
    if (JSON.stringify(checkpoint.job) !== JSON.stringify(state.job)) throw new Error('Checkpoint belongs to a different approved job.');
    if (typeof checkpoint.sessionId === 'string' && typeof checkpoint.sessionFilePath === 'string' && resolve(checkpoint.sessionFilePath).startsWith(resolve(directory, 'sessions') + sep)) {
      await access(checkpoint.sessionFilePath); sessionId = checkpoint.sessionId;
    }
  } catch (error) {
    await appendFile(join(directory, 'events.jsonl'), JSON.stringify({ attempt, outcome: 'fresh-handoff', reason: (error as Error).message }) + '\n', { mode: 0o600 });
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
