import { randomUUID } from 'node:crypto';
import { access, appendFile } from 'node:fs/promises';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { isDeepStrictEqual, promisify } from 'node:util';
import { readState, updateState, type State } from './state.mts';
import { assess, readQuota } from './quota.mts';
import { runJob, repoRoot, SandboxSafetyError, RecoveryError, recoveryCheckpoint, type ContextSnapshot } from './sandbox.mts';

const exec = promisify(execFile);
export async function acceptDelivery(directory: string, note: string) {
  const state = await readState(directory);
  if (!state.job || !state.delivery || state.phase !== 'awaiting-acceptance') throw new Error('Missing delivery checkpoint.');
  const results = await Promise.allSettled(state.job.tickets.map(number => exec(process.env.AFK_HOST_GH_BIN ?? process.env.STREETFLUX_HOST_GH_BIN ?? 'gh', ['issue', 'view', String(number), '--repo', state.job!.repository, '--json', 'state'], { timeout: 30000, windowsHide: true })));
  if (results.some(result => result.status !== 'fulfilled' || JSON.parse(result.value.stdout).state !== 'CLOSED')) throw new Error('Every approved ticket must be reconciled as closed before recording acceptance.');
  const head = (await exec('git', ['-C', repoRoot, 'rev-parse', state.delivery.branch], { timeout: 30000 })).stdout.trim();
  if (head !== state.delivery.commit) throw new Error('The delivery branch changed; inspect the new commit before accepting.');
  return updateState(directory, latest => {
    if (latest.control !== state.control) throw new Error('User controls changed during acceptance.');
    return { ...latest, armed: false, phase: 'completed', reason: `Human inspection of ${head}: ${note}`, control: (latest.control ?? 0) + 1 };
  });
}
async function recoveryFor(state: State, directory: string) {
  if (state.recoveryAttempt || state.phase === 'resume-pending') {
    if (!state.job || !state.recoveryAttempt || state.recoveryAttempt !== state.attempt) throw new RecoveryError('Pending recovery does not identify the stopped attempt. Inspect the controller state and checkpoint.');
    return recoveryCheckpoint(state.job, directory, state.recoveryAttempt);
  }
  try { await access(join(directory, 'checkpoint.json')); }
  catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return; throw error; }
  throw new RecoveryError('An unverified checkpoint remains. Inspect and archive it before configuring a fresh handoff.');
}
export async function dispatchDecision(directory: string) {
  const state = await readState(directory);
  if (state.paused || !state.armed) return { eligible: false, reason: state.paused ? 'user-paused' : 'not-armed', phase: state.phase, nextCheckAt: null };
  if (state.phase === 'running') return { eligible: false, reason: 'Previous controller stopped without a completed checkpoint; inspect preserved work before recovery.', phase: 'needs-human', nextCheckAt: null };
  if (state.nextCheckAt && Date.now() / 1000 < state.nextCheckAt) return { eligible: false, reason: 'waiting-reset', phase: 'quota-waiting', nextCheckAt: state.nextCheckAt };
  const decision = assess(await readQuota());
  if (!decision.eligible) return { ...decision, phase: decision.nextCheckAt ? 'quota-waiting' : 'needs-human' };
  if (!state.job) throw new Error('Missing approved job.');
  for (const number of state.job.requiredClosedIssues) {
    const prior = await exec(process.env.AFK_HOST_GH_BIN ?? process.env.STREETFLUX_HOST_GH_BIN ?? 'gh', ['issue', 'view', String(number), '--repo', state.job.repository, '--json', 'state'], { windowsHide: true, timeout: 30000 });
    if (JSON.parse(prior.stdout).state !== 'CLOSED') return { eligible: false, phase: 'needs-human', nextCheckAt: null, reason: `Existing #${number} delivery awaits human acceptance and tracker reconciliation; it will not be dispatched again.` };
  }
  try { await recoveryFor(state, directory); }
  catch (error) { return { eligible: false, phase: 'needs-human', nextCheckAt: null, reason: (error as Error).message }; }
  return { eligible: true, reason: 'available', phase: 'configured', nextCheckAt: null };
}
export async function tick(directory: string, snapshot: ContextSnapshot) {
  const decision = await dispatchDecision(directory);
  if (!decision.eligible) {
    if (['user-paused', 'not-armed'].includes(decision.reason)) return { ran: false, reason: decision.reason };
    return updateState(directory, latest => ({ ...latest, phase: decision.phase, armed: latest.armed && decision.phase === 'quota-waiting', nextCheckAt: decision.nextCheckAt, reason: decision.reason }));
  }
  const state = await readState(directory);
  if (!state.job) throw new Error('Missing approved job.');
  const recovery = await recoveryFor(state, directory);
  const selected = snapshot.roles.implementer.selected;
  const attempt = randomUUID();
  const starting = await updateState(directory, latest => latest.paused || !latest.armed ? latest : ({ ...latest, phase: 'running', attempt, model: selected.model, nextCheckAt: null, reason: undefined }));
  if (starting.paused || !starting.armed) return { ran: false, reason: 'Stopped before dispatch.' };
  const controller = new AbortController();
  let stop: 'user-paused' | 'disabled' | 'quota-waiting' | 'quota-unavailable' | 'time-limit' | 'unsafe-teardown' | undefined;
  let nextCheckAt: number | null = null;
  let polling = false;
  const started = performance.now(); let lastQuota = started;
  const timer = setInterval(async () => {
    if (polling || controller.signal.aborted) return;
    polling = true;
    try {
      const latest = await readState(directory);
      if (latest.paused) stop = 'user-paused';
      else if (!latest.armed) stop = 'disabled';
      else if (performance.now() - started >= 45 * 60000) stop = 'time-limit';
      else if (performance.now() - lastQuota >= 60000) {
        lastQuota = performance.now(); const quota = assess(await readQuota());
        if (!quota.eligible) { stop = quota.nextCheckAt ? 'quota-waiting' : 'quota-unavailable'; nextCheckAt = quota.nextCheckAt; }
      }
    } catch { stop = 'quota-unavailable'; }
    finally { polling = false; if (stop) controller.abort(new Error(stop)); }
  }, 2000);
  const interrupt = () => { stop = 'disabled'; controller.abort(); };
  process.once('SIGINT', interrupt); process.once('SIGTERM', interrupt);
  try {
    const result = await runJob(state.job, directory, controller.signal, snapshot, attempt, recovery);
    const session = result.iterations.at(-1);
    const delivery = result.deliveryCommit ? { branch: state.job.branch, commit: result.deliveryCommit, logFilePath: result.logFilePath } : undefined;
    return await updateState(directory, latest => {
      const handoffStop = latest.paused ? 'user-paused' : stop ?? (!latest.armed ? 'disabled' : controller.signal.aborted ? 'interrupted' : undefined);
      const phase = handoffStop || !delivery ? 'needs-human' : 'awaiting-acceptance';
      const reason = handoffStop
        ? `Handoff stopped (${handoffStop}). Inspect the preserved branch, checks and reviews before continuing.`
        : 'Invocation returned. Inspect its branch, actual checks and independent reviews before accepting or continuing; a completion marker alone proves no delivery.';
      return {
        ...latest, armed: false, phase, delivery, reason, recoveryAttempt: delivery ? undefined : latest.recoveryAttempt,
        sessionId: session?.sessionId, sessionFilePath: session?.sessionFilePath,
      };
    });
  } catch (error) {
    if (error instanceof SandboxSafetyError) stop = 'unsafe-teardown';
    else if (stop && error !== controller.signal.reason) stop = undefined;
    let recoveryAttempt: string | undefined;
    let recoveryFailure = error instanceof RecoveryError ? error.message : undefined;
    if (stop === 'time-limit' || stop === 'quota-waiting' || stop === 'user-paused' || stop === 'disabled') {
      try {
        const saved = await recoveryCheckpoint(state.job, directory, attempt);
        if (stop === 'time-limit' && recovery && isDeepStrictEqual(saved.work, recovery.work)) throw new RecoveryError('Time limit reached again without visible progress in the saved work. Inspect the checkpoint and private logs.');
        recoveryAttempt = attempt;
      } catch (error) { recoveryFailure = (error as Error).message; }
    }
    const retry = !!recoveryAttempt && (stop === 'quota-waiting' || stop === 'time-limit');
    await appendFile(join(directory, 'events.jsonl'), JSON.stringify({ attempt, at: new Date().toISOString(), outcome: stop ?? 'failed', error: (error as Error).message }) + '\n', { mode: 0o600 });
    return await updateState(directory, latest => ({ ...latest,
      armed: retry ? latest.armed : false,
      phase: retry ? (stop === 'time-limit' ? 'resume-pending' : 'quota-waiting') : stop === 'user-paused' ? 'paused' : stop || recoveryFailure ? 'needs-human' : 'failed',
      recoveryAttempt,
      nextCheckAt: retry ? nextCheckAt : null,
      reason: recoveryFailure ?? stop ?? 'Execution failed; inspect private logs and preserved branch before continuing.',
    }));
  } finally { clearInterval(timer); process.removeListener('SIGINT', interrupt); process.removeListener('SIGTERM', interrupt); }
}
