import { randomUUID } from 'node:crypto';
import { access, appendFile } from 'node:fs/promises';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { isDeepStrictEqual, promisify } from 'node:util';
import { readState, updateState, type Job, type State } from './state.mts';
import { assess, quotaDispatch, readQuota } from './quota.mts';
import { readClaudeBudget } from './claude-budget.mts';
import { runJob, repoRoot, SandboxSafetyError, RecoveryError, recoveryCheckpoint, type ReadySnapshot } from './sandbox.mts';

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
export async function quotaPreflight(directory: string, job: Job, snapshot: ReadySnapshot, quota: ReturnType<typeof assess>) {
  const provider = quotaDispatch(quota);
  if (provider === 'codex') return { eligible: true, provider, reason: quota.reason, nextCheckAt: null } as const;
  if (provider !== 'claude') return { eligible: false, reason: quota.reason, nextCheckAt: quota.nextCheckAt } as const;
  if (!snapshot.claudeReady || !snapshot.roles.claude) {
    return { eligible: false, reason: 'claude-readiness-required', nextCheckAt: quota.nextCheckAt } as const;
  }
  const budget = await readClaudeBudget(directory, job.claudeBudget);
  if (!budget.eligible) {
    const nextCheckAt = quota.nextCheckAt !== null && budget.nextCheckAt !== null
      ? Math.min(quota.nextCheckAt, budget.nextCheckAt)
      : quota.nextCheckAt ?? budget.nextCheckAt;
    return { eligible: false, reason: budget.reason, nextCheckAt } as const;
  }
  return { eligible: true, provider, reason: quota.weeklyBlocked ? 'codex-weekly-reserve' : 'codex-five-hour-reserve', nextCheckAt: null } as const;
}

export async function dispatchDecision(directory: string, snapshot: ReadySnapshot) {
  const state = await readState(directory);
  if (state.paused || !state.armed) return { eligible: false as const, reason: state.paused ? 'user-paused' : 'not-armed', phase: state.phase, nextCheckAt: null };
  if (state.phase === 'running') return { eligible: false as const, reason: 'Previous controller stopped without a completed checkpoint; inspect preserved work before recovery.', phase: 'needs-human', nextCheckAt: null };
  if (state.nextCheckAt && Date.now() / 1000 < state.nextCheckAt) return { eligible: false as const, reason: 'waiting-reset', phase: 'quota-waiting', nextCheckAt: state.nextCheckAt };
  if (!state.job) throw new Error('Missing approved job.');
  const decision = await quotaPreflight(directory, state.job, snapshot, assess(await readQuota()));
  if (!decision.eligible) return { ...decision, phase: decision.nextCheckAt ? 'quota-waiting' : 'needs-human' };
  for (const number of state.job.requiredClosedIssues) {
    const prior = await exec(process.env.AFK_HOST_GH_BIN ?? process.env.STREETFLUX_HOST_GH_BIN ?? 'gh', ['issue', 'view', String(number), '--repo', state.job.repository, '--json', 'state'], { windowsHide: true, timeout: 30000 });
    if (JSON.parse(prior.stdout).state !== 'CLOSED') return { eligible: false as const, phase: 'needs-human', nextCheckAt: null, reason: `Existing #${number} delivery awaits human acceptance and tracker reconciliation; it will not be dispatched again.` };
  }
  try { await recoveryFor(state, directory); }
  catch (error) { return { eligible: false as const, phase: 'needs-human', nextCheckAt: null, reason: (error as Error).message }; }
  return { ...decision, phase: 'configured' };
}
export async function tick(directory: string, snapshot: ReadySnapshot) {
  const decision = await dispatchDecision(directory, snapshot);
  if (!decision.eligible) {
    if (['user-paused', 'not-armed'].includes(decision.reason)) return { ran: false, reason: decision.reason };
    if (decision.reason === 'waiting-reset') return { ...await readState(directory), reason: decision.reason };
    return updateState(directory, latest => ({ ...latest, phase: decision.phase, armed: latest.armed && decision.phase === 'quota-waiting', nextCheckAt: decision.nextCheckAt, reason: decision.reason }));
  }
  const state = await readState(directory);
  const { job } = state;
  if (!job) throw new Error('Missing approved job.');
  const recovery = await recoveryFor(state, directory);
  const roles = decision.provider === 'codex' ? snapshot.roles : snapshot.roles.claude;
  if (!roles) throw new Error('Selected provider roles are missing.');
  const selected = roles.implementer.selected;
  const attempt = randomUUID();
  const starting = await updateState(directory, latest => latest.paused || !latest.armed ? latest : ({ ...latest, phase: 'running', attempt, provider: selected.provider, model: selected.model, sessionId: undefined, sessionFilePath: undefined, nextCheckAt: null, reason: decision.reason }));
  if (starting.paused || !starting.armed) return { ran: false, reason: 'Stopped before dispatch.' };
  const controller = new AbortController();
  let stop: 'user-paused' | 'disabled' | 'quota-waiting' | 'codex-five-hour-reserve' | 'quota-unavailable' | 'time-limit' | 'unsafe-teardown' | undefined;
  let handoffBlockReason: string | undefined;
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
        const route = quotaDispatch(quota);
        if (!quota.eligible && !(selected.provider === 'claude' && route === 'claude')) {
          stop = quota.nextCheckAt ? 'quota-waiting' : 'quota-unavailable';
          nextCheckAt = quota.nextCheckAt;
          if (selected.provider === 'codex' && route === 'claude') {
            const handoff = await quotaPreflight(directory, job, snapshot, quota);
            if (handoff.eligible) stop = 'codex-five-hour-reserve';
            else handoffBlockReason = handoff.reason;
            nextCheckAt = handoff.nextCheckAt;
          }
        }
      }
    } catch { stop = 'quota-unavailable'; }
    finally { polling = false; if (stop) controller.abort(new Error(stop)); }
  }, 2000);
  const interrupt = () => { stop = 'disabled'; controller.abort(); };
  process.once('SIGINT', interrupt); process.once('SIGTERM', interrupt);
  let claudeStarted = false;
  try {
    const result = await runJob(job, directory, controller.signal, snapshot, attempt, roles, recovery, () => { claudeStarted = true; });
    const session = result.iterations.at(-1);
    const delivery = result.deliveryCommit ? { branch: job.branch, commit: result.deliveryCommit, logFilePath: result.logFilePath } : undefined;
    return await updateState(directory, latest => {
      const handoffStop = latest.paused ? 'user-paused' : stop ?? (!latest.armed ? 'disabled' : controller.signal.aborted ? 'interrupted' : undefined);
      const phase = handoffStop || !delivery ? 'needs-human' : 'awaiting-acceptance';
      const reason = handoffStop
        ? `Handoff stopped (${handoffStop}). Inspect the preserved branch, checks and reviews before continuing.`
        : 'Invocation returned. Inspect its branch, actual checks and independent reviews before accepting or continuing; a completion marker alone proves no delivery.';
      return {
        ...latest, armed: false, phase, delivery, reason, recoveryAttempt: undefined,
        sessionId: session?.sessionId, sessionFilePath: session?.sessionFilePath,
      };
    });
  } catch (error) {
    if (error instanceof SandboxSafetyError) stop = 'unsafe-teardown';
    else if (stop && error !== controller.signal.reason) stop = undefined;
    let recoveryAttempt: string | undefined;
    let recoveryFailure = error instanceof RecoveryError ? error.message : undefined;
    const retryStop = stop === 'time-limit' || stop === 'quota-waiting' || stop === 'codex-five-hour-reserve';
    if (selected.provider === 'codex' && (retryStop || stop === 'user-paused' || stop === 'disabled')) {
      try {
        const saved = await recoveryCheckpoint(job, directory, attempt);
        if (stop === 'time-limit' && recovery && isDeepStrictEqual(saved.work, recovery.work)) throw new RecoveryError('Time limit reached again without visible progress in the saved work. Inspect the checkpoint and private logs.');
        recoveryAttempt = attempt;
      } catch (error) { recoveryFailure = (error as Error).message; }
    }
    let preservedRecovery = false;
    if (selected.provider === 'claude' && !claudeStarted && state.recoveryAttempt && !(error instanceof SandboxSafetyError)) {
      try {
        await recoveryCheckpoint(job, directory, state.recoveryAttempt);
        recoveryAttempt = state.recoveryAttempt;
        preservedRecovery = true;
      } catch (error) {
        if (!(error instanceof RecoveryError)) throw error;
        recoveryFailure = error.message;
      }
    }
    const retry = !!recoveryAttempt && retryStop && !preservedRecovery;
    const blockedHandoff = stop === 'quota-waiting' || stop === 'quota-unavailable' ? handoffBlockReason : undefined;
    const reason = recoveryFailure ?? blockedHandoff ?? stop ?? 'Execution failed; inspect private logs and preserved branch before continuing.';
    await appendFile(join(directory, 'events.jsonl'), JSON.stringify({ attempt, at: new Date().toISOString(), outcome: stop ?? 'failed', reason, error: (error as Error).message }) + '\n', { mode: 0o600 });
    return await updateState(directory, latest => ({ ...latest,
      armed: retry ? latest.armed : false,
      phase: retry ? (stop === 'quota-waiting' ? 'quota-waiting' : 'resume-pending') : stop === 'user-paused' ? 'paused' : stop || recoveryFailure ? 'needs-human' : 'failed',
      ...(preservedRecovery ? {
        attempt: state.attempt, provider: state.provider, model: state.model,
        sessionId: state.sessionId, sessionFilePath: state.sessionFilePath,
      } : {}),
      recoveryAttempt,
      nextCheckAt: retry ? nextCheckAt : null,
      reason,
    }));
  } finally { clearInterval(timer); process.removeListener('SIGINT', interrupt); process.removeListener('SIGTERM', interrupt); }
}
