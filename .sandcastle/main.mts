import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { assess, readQuota, type Snapshot } from './quota.mts';
import { readState, updateState, workerLock, type State } from './state.mts';
import { loadProject, defaultProjectFile, assertCurrentProject } from './project.mts';

const { values, positionals } = parseArgs({ allowPositionals: true, options: {
  'state-dir': { type: 'string', default: fileURLToPath(new URL('./runtime/', import.meta.url)) },
  input: { type: 'string' },
  note: { type: 'string' },
  'spend-reserve': { type: 'boolean', default: false },
  'with-claude': { type: 'boolean', default: false },
  project: { type: 'string' },
  'expected-project-id': { type: 'string' }, 'expected-repository': { type: 'string' },
  'expected-task-prefix': { type: 'string' },
  spec: { type: 'string' }, base: { type: 'string' }, 'context-root': { type: 'string' },
} });
const directory = resolve(values['state-dir']!);
class ScheduledIdentityError extends Error {}
function assertScheduledIdentity(state: State, command: string) {
  if (values['expected-project-id'] || values['expected-repository'] || values['expected-task-prefix']) {
    if (command !== 'tick' || !values['expected-project-id'] || !values['expected-repository'] || !values['expected-task-prefix'] || state.job?.id !== values['expected-project-id'] || state.job?.repository !== values['expected-repository'] || state.job?.taskNamePrefix !== values['expected-task-prefix']) throw new ScheduledIdentityError('Scheduled project identity does not match the configured job; no dispatch occurred.');
  }
}
async function ready(job: NonNullable<Awaited<ReturnType<typeof readState>>['job']>) {
  try {
    const receipt = JSON.parse(await readFile(join(directory, 'readiness.json'), 'utf8'));
    if (receipt.ready !== true) throw new Error('stale');
    const { contextSnapshot } = await import('./sandbox.mts');
    const snapshot = await contextSnapshot(job);
    if (receipt.fingerprint !== snapshot.fingerprint) throw new Error('stale');
    const claude = receipt.checks?.claude;
    return {
      ...snapshot,
      claudeReady: claude?.subscription === true && claude?.models === true &&
        claude?.standardsReview === true && claude?.specReview === true,
    };
  } catch { throw new Error('Real sandbox readiness must pass for this exact harness, image and job before arming or running.'); }
}
async function main() {
  const command = positionals[0] ?? 'status';
  if (values.project && !['configure', 'project'].includes(command)) throw new Error('--project selects configuration only for configure or project; it cannot override an active job.');
  if (values['spend-reserve'] && command !== 'probe') throw new Error('--spend-reserve is only permitted for an explicitly authorised setup probe.');
  if (values['with-claude'] && command !== 'probe') throw new Error('--with-claude is only permitted for an explicitly authorised setup probe.');
  if (values.input && command !== 'quota') throw new Error('--input is only permitted for the read-only quota command.');
  const current = await readState(directory);
  assertScheduledIdentity(current, command);
  switch (command) {
    case 'project': {
      if (current.job?.configFile && !values.project) { await assertCurrentProject(current.job); return current.job; }
      return loadProject(values.project ? resolve(values.project) : defaultProjectFile);
    }
    case 'status': return current;
    case 'accept': {
      const release = await workerLock(directory);
      try {
        const locked = await readState(directory);
        if (locked.phase !== 'awaiting-acceptance' || !locked.delivery || !values.note?.trim()) throw new Error('Only work awaiting human inspection with a delivery checkpoint can be accepted, with --note describing that inspection.');
        const { acceptDelivery } = await import('./runner.mts');
        return await acceptDelivery(directory, values.note.trim());
      } finally { await release(); }
    }
    case 'plan': {
      if (current.paused || !current.armed) return { eligible: false, reason: current.paused ? 'user-paused' : 'not-armed' };
      if (!current.job) return { eligible: false, reason: 'missing-scope' };
      const snapshot = await ready(current.job).catch(() => undefined);
      if (!snapshot) return { eligible: false, reason: 'readiness-required' };
      const { dispatchDecision } = await import('./runner.mts');
      return dispatchDecision(directory, snapshot);
    }
    case 'check-ready': {
      if (!current.job) throw new Error('Real sandbox readiness requires a configured approved job.');
      await ready(current.job);
      return { ready: true, armed: current.armed, paused: current.paused };
    }
    case 'pause': return updateState(directory, state => ({ ...state, control: (state.control ?? 0) + 1, paused: true }));
    case 'resume': return updateState(directory, state => ({ ...state, control: (state.control ?? 0) + 1, paused: false }));
    case 'disable': return updateState(directory, state => ({ ...state, control: (state.control ?? 0) + 1, armed: false }));
    case 'configure': {
      const configFile = values.project ? resolve(values.project) : defaultProjectFile;
      const project = await loadProject(configFile);
      if (values.spec && values.spec !== String(project.spec)) throw new Error(`This configuration permits only spec #${project.spec}.`);
      if (values.base && !project.base.startsWith(values.base)) throw new Error('The base must match the approved project configuration.');
      if (!values['context-root']) throw new Error('Provide --context-root WORKSPACE.');
      const release = await workerLock(directory);
      try {
        return await updateState(directory, state => ({ armed: false, control: (state.control ?? 0) + 1, paused: state.paused, phase: 'configured', job: { ...project, configFile, contextRoot: resolve(values['context-root']!) } }));
      } finally { await release(); }
    }
    case 'arm': {
      if (!current.job) throw new Error('Real sandbox readiness requires a configured approved job.');
      const release = await workerLock(directory);
      try {
        const locked = await readState(directory);
        if (!locked.job) throw new Error('Missing approved job.');
        const snapshot = await ready(locked.job);
        if (['running', 'needs-human', 'awaiting-acceptance', 'completed', 'failed'].includes(locked.phase)) throw new Error('Inspect and reconfigure the stopped job before arming again.');
        const { quotaPreflight } = await import('./runner.mts');
        const quota = await quotaPreflight(directory, locked.job, snapshot, assess(await readQuota()));
        if (!quota.eligible && !quota.nextCheckAt) throw new Error('Live subscription quota is unavailable or has no known reset.');
        return await updateState(directory, state => {
          if (state.control !== locked.control) throw new Error('User controls changed during arming; runner remains unarmed.');
          return { ...state, armed: true, phase: quota.eligible ? 'configured' : 'quota-waiting', nextCheckAt: quota.nextCheckAt, reason: quota.reason };
        });
      } finally { await release(); }
    }
    case 'probe': {
      if (!current.job) throw new Error('Configure the approved job before probing.');
      const release = await workerLock(directory);
      try {
        const locked = await readState(directory);
        if (!locked.job || locked.armed || locked.paused) throw new Error('Disable and explicitly resume a configured runner before probing.');
        await mkdir(directory, { recursive: true });
        await writeFile(join(directory, 'readiness.json'), JSON.stringify({ ready: false }));
        const { probe } = await import('./sandbox.mts');
        const controller = new AbortController();
        let polling = false; let lastQuota = Date.now();
        const interval = setInterval(async () => {
          if (polling || controller.signal.aborted) return;
          polling = true;
          try {
            const controls = await readState(directory);
            if (controls.paused || controls.control !== locked.control) controller.abort(new Error('Probe stopped by user controls.'));
            if (Date.now() - lastQuota >= 60000) {
              lastQuota = Date.now();
              if (!assess(await readQuota(), values['spend-reserve'] ? 0 : 15).eligible) controller.abort(new Error('Probe stopped at quota reserve.'));
            }
          } catch (error) { controller.abort(error); }
          finally { polling = false; }
        }, 2000);
        try { return await probe(locked.job, directory, AbortSignal.any([controller.signal, AbortSignal.timeout(45 * 60000)]), values['spend-reserve'] ? 0 : 15, values['with-claude']); }
        finally { clearInterval(interval); }
      } finally { await release(); }
    }
    case 'quota': {
      const snapshot: Snapshot = values.input ? JSON.parse(await readFile(resolve(values.input), 'utf8')) : await readQuota();
      return { ...assess(snapshot), source: values.input ? 'fixture' : 'live', accountType: snapshot.accountType, checkedAt: snapshot.checkedAt };
    }
    case 'tick': {
      if (current.paused) return { ran: false, reason: 'user-paused' };
      if (!current.armed) return { ran: false, reason: 'not-armed' };
      const release = await workerLock(directory);
      try {
        const locked = await readState(directory);
        assertScheduledIdentity(locked, 'tick');
        if (locked.paused || !locked.armed) return { ran: false, reason: 'Stopped before dispatch.' };
        if (!locked.job) throw new Error('Missing approved scope.');
        const snapshot = await ready(locked.job);
        const { tick } = await import('./runner.mts');
        return await tick(directory, snapshot);
      } catch (error) {
        if (error instanceof ScheduledIdentityError) throw error;
        await updateState(directory, state => ({ ...state, armed: false, phase: 'failed', reason: 'Preflight or controller failure requires inspection.', lastError: (error as Error).message }));
        throw error;
      } finally { await release(); }
    }
    default: throw new Error('Unknown command. Use status, plan, configure, probe, arm, pause, resume, disable, quota, accept or tick.');
  }
}
try { console.log(JSON.stringify(await main(), null, 2)); }
catch (error) { console.error(JSON.stringify({ error: (error as Error).message })); process.exitCode = 1; }
