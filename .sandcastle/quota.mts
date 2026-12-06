import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { join } from 'node:path';

export type Window = { usedPercent: number; windowDurationMins: number; resetsAt: number };
export type Snapshot = { accountType?: string; checkedAt?: string; rateLimits?: Bucket; rateLimitsByLimitId?: Record<string, Bucket> };
type Bucket = { limitId?: string; primary?: Window | null; secondary?: Window | null; spendControlReached?: boolean; rateLimitReachedType?: string | null };
export const fiveHourReservePercent = 15;
export const weeklyReservePercent = 10;

type Assessment = { eligible: boolean; reason: string; nextCheckAt: number | null; remainingPercent?: number; reserveOnly?: boolean; weeklyBlocked?: boolean };

export function assess(snapshot: Snapshot, reservePercent = fiveHourReservePercent, weeklyReserve = weeklyReservePercent): Assessment {
  const unavailable = { eligible: false, reason: 'quota-unavailable', nextCheckAt: null };
  if (!snapshot.accountType) return unavailable;
  if (snapshot.accountType !== 'chatgpt') return { ...unavailable, reason: 'subscription-required' };
  const bucket = snapshot.rateLimitsByLimitId?.codex ?? (snapshot.rateLimits?.limitId === 'codex' ? snapshot.rateLimits : undefined);
  if (!bucket) return unavailable;
  const windows = [bucket.primary, bucket.secondary].filter((window): window is Window => !!window);
  if (windows.some(window => !Number.isFinite(window.usedPercent) || window.usedPercent < 0 || window.usedPercent > 100 || !Number.isFinite(window.resetsAt))) return unavailable;
  const fiveHour = windows.find(window => window.windowDurationMins === 300);
  const weekly = windows.find(window => window.windowDurationMins === 10080);
  if (!fiveHour || !weekly) return unavailable;
  if (bucket.spendControlReached) return { ...unavailable, reason: 'spend-control' };
  const blocked = windows.filter(window => window.usedPercent >= (window.windowDurationMins === 300 ? 100 - reservePercent : 100 - weeklyReserve));
  const remaining = 100 - fiveHour.usedPercent;
  if (blocked.length) return {
    eligible: false,
    reason: 'quota-reserve',
    remainingPercent: remaining,
    nextCheckAt: Math.max(...blocked.map(window => window.resetsAt)) + 30,
    // Either an isolated five-hour reserve breach or weekly exhaustion permits the Claude
    // handoff on its own; only a provider-reported hard limit alongside it does not.
    reserveOnly: bucket.rateLimitReachedType == null,
    weeklyBlocked: blocked.includes(weekly),
  };
  if (bucket.rateLimitReachedType) return { ...unavailable, reason: 'reported-limit' };
  return { eligible: true, reason: 'available', remainingPercent: remaining, nextCheckAt: null };
}

export function quotaDispatch(assessment: ReturnType<typeof assess>) {
  if (assessment.eligible) return 'codex';
  if (assessment.reserveOnly) return 'claude';
  return assessment.nextCheckAt ? 'wait' : 'stop';
}

export async function readQuota(): Promise<Snapshot> {
  const binary = process.env.AFK_CODEX_BIN ?? process.env.STREETFLUX_CODEX_BIN ?? (process.platform === 'win32'
    ? join(process.env.APPDATA ?? '', 'npm/node_modules/@openai/codex/node_modules/@openai/codex-win32-x64/vendor/x86_64-pc-windows-msvc/bin/codex.exe') : 'codex');
  const child = spawn(binary, ['app-server', '--stdio'], { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  type Waiter = { resolve(value: unknown): void; reject(error: Error): void; timer: NodeJS.Timeout };
  const pending = new Map<number, Waiter>(); let nextId = 0;
  function fail(message: string) { for (const waiter of pending.values()) { clearTimeout(waiter.timer); waiter.reject(new Error(message)); } pending.clear(); }
  child.stderr.resume();
  child.on('error', () => fail('Cannot start the installed native Codex app-server. Set STREETFLUX_CODEX_BIN if needed.'));
  child.on('exit', () => fail('Codex app-server exited before the quota read completed.'));
  const lines = createInterface({ input: child.stdout });
  lines.on('line', line => {
    let message; try { message = JSON.parse(line); } catch { return; }
    const waiter = pending.get(message.id);
    if (waiter) {
      pending.delete(message.id); clearTimeout(waiter.timer);
      if (message.error) waiter.reject(new Error(`Codex quota API failed: ${message.error.code ?? 'unknown'}`));
      else waiter.resolve(message.result);
    }
  });
  function request<T = unknown>(method: string, params?: unknown): Promise<T> {
    const id = ++nextId;
    return new Promise<unknown>((resolve, reject) => {
      const timer = setTimeout(() => { pending.delete(id); reject(new Error(`Timed out: ${method}`)); }, 15000);
      pending.set(id, { resolve, reject, timer });
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, ...(params === undefined ? {} : { params }) }) + '\n');
    }) as Promise<T>;
  }
  try {
    await request('initialize', { clientInfo: { name: 'project_afk', version: '0.1.0' }, capabilities: { experimentalApi: true } });
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'initialized' }) + '\n');
    const account = await request<{ account?: { type?: string } }>('account/read', { refreshToken: false });
    const limits = await request<Pick<Snapshot, 'rateLimits' | 'rateLimitsByLimitId'>>('account/rateLimits/read');
    return { checkedAt: new Date().toISOString(), accountType: account.account?.type, rateLimits: limits.rateLimits, rateLimitsByLimitId: limits.rateLimitsByLimitId };
  } finally {
    child.stdin.end(); lines.close();
    const timer = setTimeout(() => child.kill(), 1000); timer.unref();
  }
}
