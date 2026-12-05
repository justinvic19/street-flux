import { randomUUID } from 'node:crypto';
import { access, mkdir, open, readFile, rename, rmdir } from 'node:fs/promises';
import { join } from 'node:path';

export type ClaudeBudget = { fiveHourCapUsd: number; weeklyCapUsd: number; reservePercent?: number };
type ClaudeResult = {
  observedAt: number;
  sessionId: string;
  costUsd: number;
  usage?: Record<string, unknown>;
  modelUsage?: Record<string, unknown>;
};
type SpendUncertainty = 'claude-spend-uncertain' | 'claude-pricing-unknown';
export type ClaudeSpend = { startedAt: number; result?: ClaudeResult; uncertainty?: SpendUncertainty };
type BudgetAssessment = {
  eligible: boolean;
  reason: string;
  shortSpendUsd: number | null;
  weeklySpendUsd: number | null;
  nextCheckAt: number | null;
};

const fiveHours = 5 * 60 * 60 * 1000;
const day = 24 * 60 * 60 * 1000;

function unavailable(reason: string): BudgetAssessment {
  return { eligible: false, reason, shortSpendUsd: null, weeklySpendUsd: null, nextCheckAt: null };
}
function currency(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}
function validSessionId(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}
function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
export function validClaudeBudget(value: unknown): value is ClaudeBudget {
  return record(value)
    && currency(value.fiveHourCapUsd) && value.fiveHourCapUsd > 0
    && currency(value.weeklyCapUsd) && value.weeklyCapUsd > 0
    && (value.reservePercent === undefined || (currency(value.reservePercent) && value.reservePercent < 100));
}

function reachesReserve(spend: number, limit: number) {
  // Allow for rounding when comparing the total with the calculated reserve threshold.
  return spend >= limit || limit - spend <= Number.EPSILON * limit;
}

function sumCostUsd(costs: readonly number[]) {
  let total = 0;
  let roundingError = 0;
  for (const costUsd of costs) {
    // Carry each addition's rounding error into the next one.
    const adjusted = costUsd - roundingError;
    const next = total + adjusted;
    roundingError = (next - total) - adjusted;
    total = next;
  }
  return total;
}

export function assessClaudeBudget(history: readonly ClaudeSpend[], cap: ClaudeBudget | undefined, now: number): BudgetAssessment {
  if (cap === undefined) return unavailable('claude-budget-not-configured');
  if (!validClaudeBudget(cap)) return unavailable('claude-budget-invalid');
  if (!currency(now) || !Number.isFinite(new Date(now).getTime())) return unavailable('claude-spend-uncertain');
  const results: ClaudeResult[] = [];
  const sessions = new Set<string>();
  for (const entry of history) {
    if (entry?.uncertainty === 'claude-pricing-unknown') return unavailable(entry.uncertainty);
    if (!record(entry) || entry.uncertainty !== undefined || !currency(entry.startedAt) || entry.startedAt > now
      || !record(entry.result) || !currency(entry.result.observedAt)
      || entry.result.observedAt < entry.startedAt || entry.result.observedAt > now
      || !validSessionId(entry.result.sessionId)
      || sessions.has(entry.result.sessionId) || !currency(entry.result.costUsd)
      || (entry.result.usage !== undefined && !record(entry.result.usage))
      || (entry.result.modelUsage !== undefined && !record(entry.result.modelUsage))) {
      return unavailable('claude-spend-uncertain');
    }
    const { costUsd, usage, modelUsage } = entry.result;
    const uncertainty = resultUncertainty(costUsd, usage, modelUsage);
    if (uncertainty) return unavailable(uncertainty);
    sessions.add(entry.result.sessionId);
    results.push(entry.result);
  }

  const today = new Date(now).getUTCDay();
  const weekStart = Math.floor(now / day) * day - ((today + 6) % 7) * day;
  const shortResults = results.filter(result => result.observedAt > now - fiveHours);
  const shortSpendUsd = sumCostUsd(shortResults.map(result => result.costUsd));
  const weeklySpendUsd = sumCostUsd(results.filter(result => result.observedAt >= weekStart).map(result => result.costUsd));
  const spend = { shortSpendUsd, weeklySpendUsd };
  if (!Number.isFinite(shortSpendUsd) || !Number.isFinite(weeklySpendUsd)) return unavailable('claude-spend-uncertain');

  const fraction = (100 - (cap.reservePercent ?? 15)) / 100;
  const shortLimit = cap.fiveHourCapUsd * fraction;
  const weeklyLimit = cap.weeklyCapUsd * fraction;
  if (shortLimit <= 0 || weeklyLimit <= 0) return unavailable('claude-budget-invalid');
  const shortBlocked = reachesReserve(shortSpendUsd, shortLimit);
  const weeklyBlocked = reachesReserve(weeklySpendUsd, weeklyLimit);
  if (!shortBlocked && !weeklyBlocked) return { eligible: true, reason: 'claude-budget-available', ...spend, nextCheckAt: null };

  let shortCheck = 0;
  if (shortBlocked) {
    shortResults.sort((a, b) => a.observedAt - b.observedAt);
    for (let i = 0; i < shortResults.length; i++) {
      shortCheck = shortResults[i].observedAt + fiveHours;
      if (!reachesReserve(sumCostUsd(shortResults.slice(i + 1).map(result => result.costUsd)), shortLimit)) break;
    }
  }
  const weeklyCheck = weeklyBlocked ? weekStart + 7 * day : 0;
  const reason = weeklyBlocked ? 'claude-weekly-reserve' : 'claude-five-hour-reserve';
  return { eligible: false, reason, ...spend, nextCheckAt: Math.ceil(Math.max(shortCheck, weeklyCheck) / 1000) };
}

const ledgerName = 'claude-spend.json';
const lockName = 'claude-meter.lock';

async function readLedger(directory: string): Promise<ClaudeSpend[]> {
  let text: string;
  try { text = await readFile(join(directory, ledgerName), 'utf8'); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
  const ledger = JSON.parse(text);
  if (ledger?.version !== 1 || !Array.isArray(ledger.invocations)) throw new Error('Invalid Claude spend ledger.');
  return ledger.invocations;
}

async function writeLedger(directory: string, invocations: ClaudeSpend[]) {
  const temporary = join(directory, `claude-spend-${randomUUID()}.tmp`);
  const handle = await open(temporary, 'wx', 0o600);
  try {
    await handle.writeFile(JSON.stringify({ version: 1, invocations }, null, 2));
    await handle.sync();
  } finally { await handle.close(); }
  await rename(temporary, join(directory, ledgerName));
}

export async function readClaudeBudget(directory: string, cap: ClaudeBudget | undefined): Promise<BudgetAssessment> {
  if (!validClaudeBudget(cap)) return assessClaudeBudget([], cap, Date.now());
  try {
    const budget = assessClaudeBudget(await readLedger(directory), cap, Date.now());
    if (!budget.eligible) return budget;
    try { await access(join(directory, lockName)); }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return budget;
      throw error;
    }
    return unavailable('claude-meter-busy');
  } catch { return unavailable('claude-spend-unreadable'); }
}

export type ClaudeInvocation = {
  start: () => void;
  observe: (line: string) => void;
};

const modelUsageCounts = ['inputTokens', 'outputTokens', 'cacheCreationInputTokens', 'cacheReadInputTokens', 'webSearchRequests', 'webFetchRequests'];

function hasUnpricedModelUsage(modelUsage: Record<string, unknown> | undefined) {
  return Object.values(modelUsage ?? {}).some(model => {
    if (!record(model) || model.costBasis === 'unknown') return true;
    const counts = modelUsageCounts.map(key => model[key]).filter(count => count !== undefined);
    if (counts.some(count => !currency(count))) return true;
    return counts.some(count => count !== 0) && (!currency(model.costUSD) || model.costUSD === 0);
  });
}

function confirmsZeroUsage(usage: unknown, modelUsage: unknown) {
  if (!record(usage) || !record(modelUsage)) return false;
  const tokens = ['input_tokens', 'output_tokens', 'cache_creation_input_tokens', 'cache_read_input_tokens'];
  if (!tokens.every(key => usage[key] === 0)) return false;
  if (usage.server_tool_use !== undefined
    && (!record(usage.server_tool_use) || Object.values(usage.server_tool_use).some(count => count !== 0))) return false;
  const modelTotals = ['inputTokens', 'outputTokens', 'cacheCreationInputTokens', 'cacheReadInputTokens', 'costUSD'];
  return Object.values(modelUsage).every(model => record(model) && modelTotals.every(key => model[key] === 0)
    && (model.webSearchRequests === undefined || model.webSearchRequests === 0));
}

function resultUncertainty(
  costUsd: number,
  usage: Record<string, unknown> | undefined,
  modelUsage: Record<string, unknown> | undefined,
  isError = false,
): SpendUncertainty | undefined {
  const modelCosts = Object.values(modelUsage ?? {}).filter(record).map(model => model.costUSD).filter(cost => cost !== undefined);
  if (!modelCosts.every(currency)) return 'claude-spend-uncertain';
  if (hasUnpricedModelUsage(modelUsage)) return 'claude-pricing-unknown';
  const modelTotal = sumCostUsd(modelCosts);
  // Allow small floating-point differences from adding request costs in different orders.
  if (!Number.isFinite(modelTotal) || modelTotal - costUsd > modelTotal * 1e-12) return 'claude-spend-uncertain';
  if (costUsd === 0 && (isError || !confirmsZeroUsage(usage, modelUsage))) return 'claude-spend-uncertain';
}

function observeInvocation() {
  let started = false;
  let uncertainty: SpendUncertainty | undefined;
  let sessionId: string | undefined;
  let result: ClaudeResult | undefined;
  const invocation: ClaudeInvocation = {
    start() {
      if (started) throw new Error('Claude budget guard permits only one command per invocation.');
      started = true;
    },
    observe(line) {
      if (!started || uncertainty || !line.startsWith('{')) return;
      let event: unknown;
      try { event = JSON.parse(line); }
      catch { return; }
      if (!record(event)) return;
      if (event.type === 'system' && event.subtype === 'init') {
        if (sessionId || !validSessionId(event.session_id)) uncertainty = 'claude-spend-uncertain';
        else sessionId = event.session_id;
      } else if (event.type === 'result') {
        if (result || !sessionId || sessionId !== event.session_id || !currency(event.total_cost_usd)
          || typeof event.is_error !== 'boolean'
          || (event.usage !== undefined && !record(event.usage))
          || (event.modelUsage !== undefined && !record(event.modelUsage))) {
          uncertainty = 'claude-spend-uncertain';
          return;
        }
        uncertainty = resultUncertainty(event.total_cost_usd, event.usage, event.modelUsage, event.is_error);
        if (uncertainty) return;
        result = {
          observedAt: Date.now(), sessionId, costUsd: event.total_cost_usd,
          ...(event.usage === undefined ? {} : { usage: event.usage }),
          ...(event.modelUsage === undefined ? {} : { modelUsage: event.modelUsage }),
        };
      }
    },
  };
  return { invocation, started: () => started, uncertainty: () => uncertainty, result: () => uncertainty ? undefined : result };
}

export async function meterClaudeInvocation<T>(
  directory: string,
  cap: ClaudeBudget | undefined,
  invoke: (invocation: ClaudeInvocation) => Promise<T>,
): Promise<T> {
  if (!validClaudeBudget(cap)) throw new Error(`Claude budget blocked: ${assessClaudeBudget([], cap, Date.now()).reason}.`);
  await mkdir(directory, { recursive: true });
  const lock = join(directory, lockName);
  try { await mkdir(lock, { mode: 0o700 }); }
  catch (error) {
    const reason = (error as NodeJS.ErrnoException).code === 'EEXIST' ? 'claude-meter-busy' : 'claude-spend-unreadable';
    throw new Error(`Claude budget blocked: ${reason}.`, { cause: error });
  }
  try {
    const history = await readLedger(directory).catch(error => {
      throw new Error('Claude budget blocked: claude-spend-unreadable.', { cause: error });
    });
    const startedAt = Date.now();
    const budget = assessClaudeBudget(history, cap, startedAt);
    if (!budget.eligible) throw new Error(`Claude budget blocked: ${budget.reason}.`);

    // Write the unresolved entry before the provider can construct the CLI command.
    // A controller interruption then leaves evidence even when no terminal output survives.
    await writeLedger(directory, [...history, { startedAt }]);
    const observer = observeInvocation();
    let call: { ok: true; value: T } | { ok: false; error: unknown };
    try { call = { ok: true, value: await invoke(observer.invocation) }; }
    catch (error) { call = { ok: false, error }; }

    const result = observer.result();
    const uncertainty = observer.uncertainty();
    let unresolved = false;
    if (!observer.started()) await writeLedger(directory, history);
    else if (result && result.observedAt >= startedAt && !history.some(entry => entry.result?.sessionId === result.sessionId)) {
      await writeLedger(directory, [...history, { startedAt, result }]);
    } else {
      unresolved = true;
      if (uncertainty) await writeLedger(directory, [...history, { startedAt, uncertainty }]);
    }
    if (!call.ok) throw call.error;
    if (unresolved) throw new Error(`Claude budget blocked: ${uncertainty ?? 'claude-spend-uncertain'}.`);
    return call.value;
  } finally { await rmdir(lock); }
}
