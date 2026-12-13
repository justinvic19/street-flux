import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { codex, type claudeCode, type Sandbox } from '@ai-hero/sandcastle';
import { provider, runWithProvider } from '../sandbox.mts';
import { readClaudeBudget } from '../claude-budget.mts';

test('a Claude role selects Claude Code with the role model and effort', t => {
  const selectedFactory = new Error('Claude Code factory stub');
  const factories = {
    codex: t.mock.fn<typeof codex>(() => { throw new Error('Codex factory stub'); }),
    claudeCode: t.mock.fn<typeof claudeCode>(() => { throw selectedFactory; }),
  };

  assert.throws(
    () => provider({ provider: 'claude', model: 'claude-sonnet-5-5', effort: 'high' }, 'runtime', undefined, factories),
    { message: selectedFactory.message },
  );
  assert.deepEqual(factories.claudeCode.mock.calls.map(call => call.arguments), [
    ['claude-sonnet-5-5', { effort: 'high', permissionMode: 'bypassPermissions', captureSessions: false }],
  ]);
  assert.equal(factories.codex.mock.callCount(), 0);
});

test('a Codex role keeps its auto-review command and session capture', t => {
  const factories = {
    codex: t.mock.fn(codex),
    claudeCode: t.mock.fn<typeof claudeCode>(() => { throw new Error('Claude Code factory stub'); }),
  };
  const onSession = t.mock.fn<(id: string) => void>();

  const agent = provider({ provider: 'codex', model: 'gpt-6.2-sol', effort: 'medium' }, 'runtime', onSession, factories);

  assert.deepEqual(factories.codex.mock.calls.map(call => call.arguments), [
    ['gpt-6.2-sol', { effort: 'medium', approvalsReviewer: 'auto_review', sessionStorage: { hostSessionsDir: join('runtime', 'sessions') } }],
  ]);
  assert.equal(factories.claudeCode.mock.callCount(), 0);
  const { command } = agent.buildPrintCommand({ prompt: 'Review', dangerouslySkipPermissions: true });
  assert.match(command, / -c 'approval_policy="on-request"' -c 'sandbox_mode="danger-full-access"'/);
  assert.doesNotMatch(command, / -a on-request -s danger-full-access/);
  agent.parseStreamLine('{"type":"thread.started","thread_id":"codex-test-session"}');
  assert.deepEqual(onSession.mock.calls.map(call => call.arguments), [['codex-test-session']]);
});

test('a directly constructed Claude agent cannot launch outside the budget guard', () => {
  const agent = provider({ provider: 'claude', model: 'claude-sonnet-5-5', effort: 'medium' }, 'runtime');
  assert.throws(
    () => agent.buildPrintCommand({ prompt: 'Review', dangerouslySkipPermissions: true }),
    /Claude invocation requires the budget guard/,
  );
});

const claudeRole = { provider: 'claude', model: 'claude-sonnet-5-5', effort: 'medium' } as const;
const caps = { fiveHourCapUsd: 10, weeklyCapUsd: 20 };
const init = { type: 'system', subtype: 'init', session_id: 'fresh-session' };
const terminal = {
  type: 'result', subtype: 'success', is_error: false, session_id: 'fresh-session',
  result: 'Review complete', total_cost_usd: 8.5, usage: { input_tokens: 3, output_tokens: 2 },
  modelUsage: { 'claude-sonnet-5-5': { inputTokens: 3, outputTokens: 2, costUSD: 8.5 } },
};

const zeroUsage = { input_tokens: 0, output_tokens: 0, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 };

async function runtime(t: TestContext) {
  const path = await mkdtemp(join(tmpdir(), 'afk-claude-budget-'));
  t.after(() => rm(path, { recursive: true, force: true }));
  return path;
}
function claudeSandbox(t: TestContext, lines: unknown[], failure?: Error) {
  const run = t.mock.fn(async ({ agent, resumeSession }: Parameters<Sandbox['run']>[0]) => {
    assert.ok(agent && typeof agent === 'object');
    const command = agent.buildPrintCommand({ prompt: 'Review', dangerouslySkipPermissions: true, resumeSession });
    assert.match(command.command, /claude --print --verbose.*--output-format stream-json/);
    assert.match(command.command, /--permission-mode bypassPermissions/);
    assert.doesNotMatch(command.command, /--dangerously-skip-permissions/);
    for (const line of lines) agent.parseStreamLine(JSON.stringify(line));
    if (failure) throw failure;
    return { stdout: 'Review complete' } as Awaited<ReturnType<Sandbox['run']>>;
  });
  return { run };
}

test('the launch guard refuses an unconfigured budget and persists spend before another launch', async t => {
  const directory = await runtime(t);
  const sandbox = claudeSandbox(t, [init, terminal]);
  await assert.rejects(runWithProvider(sandbox, claudeRole, directory, { prompt: 'Review' }), /claude-budget-not-configured/);
  assert.equal(sandbox.run.mock.callCount(), 0);

  const launch = Date.now();
  await runWithProvider(sandbox, claudeRole, directory, { prompt: 'Review' }, undefined, caps);
  const { nextCheckAt, ...budget } = await readClaudeBudget(directory, caps);
  assert.deepEqual(budget, {
    eligible: false, reason: 'claude-five-hour-reserve', shortSpendUsd: 8.5, weeklySpendUsd: 8.5,
  });
  assert.ok(nextCheckAt !== null && nextCheckAt >= (launch + 5 * 60 * 60 * 1000) / 1000);
  await assert.rejects(runWithProvider(sandbox, claudeRole, directory, { prompt: 'Review' }, undefined, caps), /claude-five-hour-reserve/);
  assert.equal(sandbox.run.mock.callCount(), 1);
});

test('positive observed cost and usage survive a failed Claude response and budget reconfiguration', async t => {
  const directory = await runtime(t);
  const failure = new Error('Claude invocation failed');
  const errorResult = {
    ...terminal, subtype: 'error_during_execution', is_error: true, total_cost_usd: 3,
    modelUsage: { 'claude-sonnet-5-5': { inputTokens: 3, outputTokens: 2, costUSD: 3 } },
  };
  const sandbox = claudeSandbox(t, [init, errorResult], failure);
  await assert.rejects(runWithProvider(sandbox, claudeRole, directory, { prompt: 'Review' }, undefined, caps), failure);
  const reduced = { fiveHourCapUsd: 3, weeklyCapUsd: 10 };
  const blocked = await readClaudeBudget(directory, reduced);
  assert.equal(blocked.reason, 'claude-five-hour-reserve');
  assert.equal(blocked.shortSpendUsd, 3);
  assert.equal(blocked.weeklySpendUsd, 3);

  const ledger = JSON.parse(await readFile(join(directory, 'claude-spend.json'), 'utf8'));
  assert.deepEqual(ledger.invocations[0].result.usage, errorResult.usage);
  assert.deepEqual(ledger.invocations[0].result.modelUsage, errorResult.modelUsage);
});

test('a rounded model breakdown is accepted and only the reported total is recorded as spend', async t => {
  const directory = await runtime(t);
  const sandbox = claudeSandbox(t, [init, {
    ...terminal, total_cost_usd: 0.30,
    modelUsage: {
      'claude-sonnet-5-5': { inputTokens: 15, costUSD: 0.10 },
      'claude-haiku-5-5': { inputTokens: 12, costUSD: 0.20 },
    },
  }]);
  await runWithProvider(sandbox, claudeRole, directory, { prompt: 'Review' }, undefined, caps);
  assert.deepEqual(await readClaudeBudget(directory, caps), {
    eligible: true, reason: 'claude-budget-available', shortSpendUsd: 0.30, weeklySpendUsd: 0.30, nextCheckAt: null,
  });
});

test('uncertain terminal results block the next Claude invocation', async t => {
  const examples = [
    { name: 'missing result', lines: [init] },
    { name: 'mismatched session', lines: [init, { ...terminal, session_id: 'stale-session' }] },
    {
      name: 'model costs exceed the reported total',
      lines: [init, {
        ...terminal, total_cost_usd: 0.20,
        modelUsage: {
          'claude-sonnet-5-5': { inputTokens: 15, costUSD: 0.20 },
          'claude-haiku-5-5': { inputTokens: 12, costUSD: 9.00 },
        },
      }],
    },
    { name: 'missing cost', lines: [init, { ...terminal, total_cost_usd: undefined }] },
    {
      name: 'zero-cost success reporting token usage',
      lines: [init, { ...terminal, total_cost_usd: 0, modelUsage: {}, usage: { ...zeroUsage, output_tokens: 2 } }],
    },
    {
      name: 'zero-cost crash',
      lines: [init, { ...terminal, is_error: true, total_cost_usd: 0, modelUsage: {}, usage: zeroUsage }],
    },
    { name: 'multiple results', lines: [init, terminal, terminal] },
  ];
  for (const { name, lines } of examples) {
    await t.test(name, async t => {
      const directory = await runtime(t);
      const sandbox = claudeSandbox(t, lines);
      await assert.rejects(runWithProvider(sandbox, claudeRole, directory, { prompt: 'Review' }, undefined, caps), /claude-spend-uncertain/);
      assert.deepEqual(await readClaudeBudget(directory, caps), {
        eligible: false, reason: 'claude-spend-uncertain', shortSpendUsd: null, weeklySpendUsd: null, nextCheckAt: null,
      });
      await assert.rejects(runWithProvider(sandbox, claudeRole, directory, { prompt: 'Review' }, undefined, caps), /claude-spend-uncertain/);
      assert.equal(sandbox.run.mock.callCount(), 1);
    });
  }
});

test('reused sessions remain uncertain and the prior result cannot be counted again', async t => {
  const directory = await runtime(t);
  const sandbox = claudeSandbox(t, [init, {
    ...terminal, total_cost_usd: 1,
    modelUsage: { 'claude-sonnet-5-5': { inputTokens: 3, outputTokens: 2, costUSD: 1 } },
  }]);
  await runWithProvider(sandbox, claudeRole, directory, { prompt: 'Review' }, undefined, caps);
  await assert.rejects(runWithProvider(sandbox, claudeRole, directory, { prompt: 'Review' }, undefined, caps), /claude-spend-uncertain/);
  const ledger = JSON.parse(await readFile(join(directory, 'claude-spend.json'), 'utf8'));
  assert.deepEqual(ledger.invocations.map((entry: { result?: { costUsd: number } }) => entry.result?.costUsd), [1, undefined]);
});

test('a resumed Claude call cannot use a cumulative total to satisfy fresh accounting', async t => {
  const directory = await runtime(t);
  const sandbox = claudeSandbox(t, []);
  await assert.rejects(
    runWithProvider(sandbox, claudeRole, directory, { prompt: 'Review', resumeSession: 'old-session' }, undefined, caps),
    /requires one fresh print-mode invocation/,
  );
  assert.equal(sandbox.run.mock.callCount(), 0);
  assert.equal((await readClaudeBudget(directory, caps)).eligible, true);
});

test('an unreadable ledger blocks instead of treating spend as zero', async t => {
  const directory = await runtime(t);
  const sandbox = claudeSandbox(t, []);
  await writeFile(join(directory, 'claude-spend.json'), 'truncated or unreadable');
  assert.equal((await readClaudeBudget(directory, caps)).reason, 'claude-spend-unreadable');
  await assert.rejects(runWithProvider(sandbox, claudeRole, directory, { prompt: 'Review' }, undefined, caps), /claude-spend-unreadable/);
  assert.equal(sandbox.run.mock.callCount(), 0);
});

test('unknown model pricing blocks even when a result carries some known cost', async t => {
  const directory = await runtime(t);
  const sandbox = claudeSandbox(t, [init, {
    ...terminal,
    modelUsage: { ...terminal.modelUsage, 'unknown-price-model': { inputTokens: 12, costUSD: 0, costBasis: 'unknown' } },
  }]);
  await assert.rejects(
    runWithProvider(sandbox, claudeRole, directory, { prompt: 'Review' }, undefined, caps),
    /claude-pricing-unknown/,
  );
  assert.equal((await readClaudeBudget(directory, caps)).reason, 'claude-pricing-unknown');
});

test('a successful result confirming zero usage in both breakdowns can record zero cost', async t => {
  const directory = await runtime(t);
  const sandbox = claudeSandbox(t, [init, {
    ...terminal, total_cost_usd: 0, modelUsage: {}, usage: zeroUsage,
  }]);
  await runWithProvider(sandbox, claudeRole, directory, { prompt: 'Review' }, undefined, caps);
  const budget = await readClaudeBudget(directory, caps);
  assert.equal(budget.eligible, true);
  assert.equal(budget.shortSpendUsd, 0);
  assert.equal(budget.weeklySpendUsd, 0);
});

test('mixed priced and unpriced usage blocks before another provider call', async t => {
  const directory = await runtime(t);
  const sandbox = claudeSandbox(t, [init, {
    ...terminal, total_cost_usd: 0.45,
    modelUsage: {
      'claude-sonnet-5-5': { inputTokens: 15, costUSD: 0.45 },
      'claude-haiku-5-5': { inputTokens: 12 },
    },
  }]);
  await assert.rejects(
    runWithProvider(sandbox, claudeRole, directory, { prompt: 'Review' }, undefined, caps),
    /claude-pricing-unknown/,
  );
  await assert.rejects(
    runWithProvider(sandbox, claudeRole, directory, { prompt: 'Review' }, undefined, caps),
    /claude-pricing-unknown/,
  );
  assert.equal(sandbox.run.mock.callCount(), 1);
});
