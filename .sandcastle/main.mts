import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { assess, readQuota, type Snapshot } from './quota.mts';
import { readState, updateState, workerLock } from './state.mts';

const { values, positionals } = parseArgs({ allowPositionals: true, options: {
  'state-dir': { type: 'string', default: fileURLToPath(new URL('./runtime/', import.meta.url)) },
  input: { type: 'string' },
  spec: { type: 'string' }, base: { type: 'string' }, 'context-root': { type: 'string' },
} });
const directory = resolve(values['state-dir']!);
async function ready(job: NonNullable<Awaited<ReturnType<typeof readState>>['job']>) {
  try {
    const receipt = JSON.parse(await readFile(join(directory, 'readiness.json'), 'utf8'));
    const { fingerprint } = await import('./sandbox.mts');
    if (!receipt.ready || receipt.fingerprint !== await fingerprint(job)) throw new Error('stale');
  } catch { throw new Error('Real sandbox readiness must pass for this exact harness, image and job before arming or running.'); }
}
async function main() {
  const command = positionals[0] ?? 'status';
  if (values.input && command !== 'quota') throw new Error('--input is only permitted for the read-only quota command.');
  const current = await readState(directory);
  switch (command) {
    case 'status': return current;
    case 'check-ready': {
      if (!current.job) throw new Error('Real sandbox readiness requires a configured approved job.');
      await ready(current.job);
      return { ready: true, armed: current.armed, paused: current.paused };
    }
    case 'pause': return updateState(directory, state => ({ ...state, paused: true }));
    case 'resume': return updateState(directory, state => ({ ...state, paused: false }));
    case 'disable': return updateState(directory, state => ({ ...state, armed: false }));
    case 'configure': {
      if (values.spec !== '12') throw new Error('This pilot permits only spec #12 and its approved tickets #13–#15.');
      if (!values.base || !values['context-root']) throw new Error('Provide --base COMMIT and --context-root WORKSPACE.');
      const release = await workerLock(directory);
      try {
        return await updateState(directory, state => ({ armed: false, paused: state.paused, phase: 'configured', job: { spec: 12, tickets: [13, 14, 15], base: values.base!, branch: 'afk/spec-12', contextRoot: resolve(values['context-root']!) } }));
      } finally { await release(); }
    }
    case 'arm': {
      if (!current.job) throw new Error('Real sandbox readiness requires a configured approved job.');
      const release = await workerLock(directory);
      try {
        await ready(current.job);
        if (['needs-human', 'completed', 'failed'].includes(current.phase)) throw new Error('Inspect and reconfigure the stopped job before arming again.');
        if (!assess(await readQuota()).eligible) throw new Error('Live subscription quota is unavailable or reserved.');
        return await updateState(directory, state => ({ ...state, armed: true }));
      } finally { await release(); }
    }
    case 'probe': {
      if (!current.job) throw new Error('Configure the approved job before probing.');
      const release = await workerLock(directory);
      try {
        if (current.armed || current.paused) throw new Error('Disable and explicitly resume the runner before probing.');
        await mkdir(directory, { recursive: true });
        await writeFile(join(directory, 'readiness.json'), JSON.stringify({ ready: false }));
        const { probe } = await import('./sandbox.mts');
        return await probe(current.job, directory);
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
        if (!current.job) throw new Error('Missing approved scope.');
        await ready(current.job);
        const { tick } = await import('./runner.mts');
        return await tick(directory);
      } finally { await release(); }
    }
    default: throw new Error('Unknown command. Use status, configure, probe, arm, pause, resume, disable, quota or tick.');
  }
}
try { console.log(JSON.stringify(await main(), null, 2)); }
catch (error) { console.error(JSON.stringify({ error: (error as Error).message })); process.exitCode = 1; }
