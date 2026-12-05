import { readFile, writeFile, mkdir, rename, rm, rmdir, access } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { setTimeout } from 'node:timers/promises';
import type { Project, RoleProvider } from './project.mts';

export type Job = Project & { contextRoot: string; configFile: string };
export type State = {
  armed: boolean; paused: boolean; phase: string; job?: Job; control?: number;
  attempt?: string; provider?: RoleProvider; model?: string; sessionId?: string; sessionFilePath?: string;
  recoveryAttempt?: string;
  nextCheckAt?: number | null; reason?: string; lastError?: string;
  delivery?: { branch: string; commit: string; logFilePath?: string };
};
export async function readState(directory: string): Promise<State> {
  try { return JSON.parse(await readFile(join(directory, 'state.json'), 'utf8')); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    return { armed: false, paused: false, phase: 'unconfigured' };
  }
}
// Short metadata transactions never hold the worker lock: pause remains available during a run.
export async function updateState(directory: string, change: (state: State) => State) {
  await mkdir(directory, { recursive: true });
  const lock = join(directory, 'metadata.lock');
  for (let tries = 0; ; tries++) {
    try { await mkdir(lock); break; }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST' || tries >= 40) throw new Error('State is busy; retry. A leftover metadata.lock requires inspection.', { cause: error });
      await setTimeout(25);
    }
  }
  try {
    const value = change(await readState(directory));
    const temporary = join(directory, `state-${randomUUID()}.tmp`);
    await writeFile(temporary, JSON.stringify(value, null, 2), { flag: 'wx', mode: 0o600 });
    await rename(temporary, join(directory, 'state.json'));
    return value;
  } finally { await rmdir(lock); }
}
export async function workerLock(directory: string) {
  const root = fileURLToPath(new URL('./runtime/', import.meta.url));
  await mkdir(root, { recursive: true });
  try { await access(join(root, 'unsafe-sandbox.json')); throw new Error('Sandbox teardown is uncertain. Inspect the owned container and retained lock before recovery.'); }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
  const path = join(root, 'worker.json');
  try { await writeFile(path, JSON.stringify({ pid: process.pid, stateDirectory: directory, at: new Date().toISOString() }), { flag: 'wx', mode: 0o600 }); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    // A dead controller can leave a live Docker child. Never reclaim automatically.
    throw new Error('A worker lock already exists. Inspect the owner and sandbox before explicit recovery.', { cause: error });
  }
  return async () => {
    try { await access(join(root, 'unsafe-sandbox.json')); return; }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
    await rm(path);
  };
}
export async function retainWorkerLock(reason: string) {
  const root = fileURLToPath(new URL('./runtime/', import.meta.url));
  await mkdir(root, { recursive: true });
  await writeFile(join(root, 'unsafe-sandbox.json'), JSON.stringify({ reason, at: new Date().toISOString() }), { mode: 0o600 });
}
