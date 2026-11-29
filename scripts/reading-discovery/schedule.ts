import { createHash } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { connect, createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { checkReadingAgenda, discoveryDirectory } from './check.ts';
import { canonicalRunRoot } from './runs.ts';

const host = '127.0.0.1';
export const defaultCadenceMs = 86_400_000;
export const minCadenceMs = 3_600_000;
export const maxCadenceMs = 7 * defaultCadenceMs;

type CheckOptions = NonNullable<Parameters<typeof checkReadingAgenda>[0]>;
type Run = Awaited<ReturnType<typeof checkReadingAgenda>>;
type Activity = { startedAt: string; nextCheckAt?: string; cadenceMs?: number };
type Mode = 'check' | 'schedule';

async function localAddress(outputRoot: string, fixture: boolean, mode: Mode) {
  const path = await canonicalRunRoot(outputRoot);
  const key = createHash('sha256').update(JSON.stringify([path, fixture, mode])).digest();
  const portBase = mode === 'check' ? 10_000 : 20_000;
  return { key: key.toString('hex'), host, port: portBase + key.readUInt16BE() % 10_000 };
}

async function withLease<T>(outputRoot: string, fixture: boolean, mode: Mode, activity: Activity, run: () => Promise<T>) {
  const { key, ...address } = await localAddress(outputRoot, fixture, mode);
  // The OS releases the socket on exit even after an interrupted run. Connections only read status.
  const server = createServer(socket => {
    socket.on('error', () => socket.destroy());
    socket.end(JSON.stringify({ key, ...activity }), () => socket.destroy());
  });
  try {
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen({ ...address, exclusive: true }, resolve);
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EADDRINUSE') return { state: 'busy' } as const;
    throw error;
  }
  try {
    return await run();
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close(error => error ? reject(error) : resolve()));
  }
}

export async function readDiscoveryActivity(outputRoot: string, fixture: boolean, mode: Mode) {
  const { key, ...address } = await localAddress(outputRoot, fixture, mode);
  return new Promise<Activity | null>(resolve => {
    const socket = connect(address);
    let data = '';
    socket.setEncoding('utf8').setTimeout(300, () => socket.destroy());
    socket.on('data', chunk => {
      data += chunk;
      if (data.length > 512) socket.destroy();
    });
    socket.on('error', () => socket.destroy());
    socket.on('close', hadError => {
      if (hadError || data.length > 512) return resolve(null);
      try {
        const activity = JSON.parse(data);
        if (activity?.key !== key || typeof activity.startedAt !== 'string' || !Number.isFinite(Date.parse(activity.startedAt))) {
          return resolve(null);
        }
        return resolve({
          startedAt: activity.startedAt,
          nextCheckAt: typeof activity.nextCheckAt === 'string' && Number.isFinite(Date.parse(activity.nextCheckAt)) ? activity.nextCheckAt : undefined,
          cadenceMs: typeof activity.cadenceMs === 'number' && activity.cadenceMs >= minCadenceMs && activity.cadenceMs <= maxCadenceMs
            ? activity.cadenceMs : undefined,
        });
      } catch {
        return resolve(null);
      }
    });
  });
}

export async function runReadingDiscovery({
  check = {},
  schedule,
  onRun,
}: {
  check?: CheckOptions;
  schedule?: { cadenceMs: number; signal: AbortSignal; wait?: (ms: number, signal: AbortSignal) => Promise<void> };
  onRun?: (run: Run) => void;
} = {}) {
  const outputRoot = check.outputRoot ?? discoveryDirectory;
  const fixture = Boolean(check.fetch);
  await mkdir(outputRoot, { recursive: true });
  const checkNow = () => withLease(outputRoot, fixture, 'check', { startedAt: new Date().toISOString() }, async () => {
    const run = await checkReadingAgenda(check);
    onRun?.(run);
    return run;
  });
  if (!schedule) return checkNow();

  const { cadenceMs, signal, wait = (ms, signal) => delay(ms, undefined, { signal }) } = schedule;
  if (!Number.isSafeInteger(cadenceMs) || cadenceMs < minCadenceMs || cadenceMs > maxCadenceMs) {
    throw new Error('Discovery cadence must be between one hour and seven days.');
  }
  const activity: Activity = { startedAt: new Date().toISOString(), cadenceMs };
  return withLease(outputRoot, fixture, 'schedule', activity, async () => {
    while (!signal.aborted) {
      activity.nextCheckAt = undefined;
      await checkNow();
      if (signal.aborted) break;
      activity.nextCheckAt = new Date(Date.now() + cadenceMs).toISOString();
      try {
        await wait(cadenceMs, signal);
      } catch (error) {
        if (!signal.aborted) throw error;
      }
    }
    return { state: 'stopped' } as const;
  });
}
