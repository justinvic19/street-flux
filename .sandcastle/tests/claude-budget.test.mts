import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assessClaudeBudget, type ClaudeSpend } from '../claude-budget.mts';

const cap = { fiveHourCapUsd: 10, weeklyCapUsd: 20 };
const at = (value: string) => Date.parse(`2026-12-${value}Z`);
const spend = (hour: string, costUsd: number): ClaudeSpend => ({
  startedAt: at(hour),
  result: { observedAt: at(hour), sessionId: hour, costUsd },
});

test('the default reserve blocks the five-hour window at exactly 85% and clears as spend ages out', () => {
  const history = [spend('07T00:00:00', 5), spend('07T02:00:00', 3.5)];
  assert.deepEqual(assessClaudeBudget(history, cap, at('07T04:00:00')), {
    eligible: false, reason: 'claude-five-hour-reserve', shortSpendUsd: 8.5, weeklySpendUsd: 8.5,
    nextCheckAt: at('07T05:00:00') / 1000,
  });
  assert.deepEqual(assessClaudeBudget(history, cap, at('07T05:00:00')), {
    eligible: true, reason: 'claude-budget-available', shortSpendUsd: 3.5, weeklySpendUsd: 8.5, nextCheckAt: null,
  });
});

test('the weekly reserve includes older spend and resets Monday at 00:00 UTC', () => {
  const history = [spend('01T00:00:00', 50), spend('05T12:00:00', 8), spend('06T22:00:00', 7)];
  const customCap = { fiveHourCapUsd: 10, weeklyCapUsd: 80, reservePercent: 18.75 };
  assert.deepEqual(assessClaudeBudget(history, customCap, at('06T23:00:00')), {
    eligible: false, reason: 'claude-weekly-reserve', shortSpendUsd: 7, weeklySpendUsd: 65,
    nextCheckAt: at('07T00:00:00') / 1000,
  });
  assert.deepEqual(assessClaudeBudget(history, customCap, at('07T00:00:00')), {
    eligible: true, reason: 'claude-budget-available', shortSpendUsd: 7, weeklySpendUsd: 0, nextCheckAt: null,
  });
});

test('repeated decimal charges reach the reserve in both windows and keep the correct short reset', () => {
  const repeated = Array.from({ length: 84 }, (_, index) => {
    const observedAt = at('07T02:00:00') + index * 1000;
    return { startedAt: observedAt, result: { observedAt, sessionId: `session-${index}`, costUsd: 0.10 } };
  });
  const atReserve = [spend('07T01:00:00', 0.10), ...repeated];
  const now = at('07T04:00:00');
  const shortReset = at('07T06:00:00') / 1000;

  assert.deepEqual(assessClaudeBudget(atReserve, cap, now), {
    eligible: false, reason: 'claude-five-hour-reserve', shortSpendUsd: 8.5, weeklySpendUsd: 8.5, nextCheckAt: shortReset,
  });
  const aboveReserve = [spend('07T00:00:00', 0.10), ...atReserve];
  assert.equal(assessClaudeBudget(aboveReserve, cap, now).nextCheckAt, shortReset);
  assert.deepEqual(assessClaudeBudget(atReserve, { fiveHourCapUsd: 10, weeklyCapUsd: 10 }, at('07T08:00:00')), {
    eligible: false, reason: 'claude-weekly-reserve', shortSpendUsd: 0, weeklySpendUsd: 8.5, nextCheckAt: at('14T00:00:00') / 1000,
  });
});

test('persisted uncertainty blocks even when an entry also carries a priced result', () => {
  const entry = { ...spend('07T02:00:00', 0.45), uncertainty: 'claude-spend-uncertain' } as const;
  const budget = assessClaudeBudget([entry], cap, at('07T04:00:00'));
  assert.equal(budget.eligible, false);
  assert.equal(budget.reason, 'claude-spend-uncertain');
});

test('a persisted result with a whitespace-only session ID blocks dispatch', () => {
  const entry = spend('07T02:00:00', 0.20);
  entry.result!.sessionId = '  \t  ';
  assert.deepEqual(assessClaudeBudget([entry], cap, at('07T04:00:00')), {
    eligible: false, reason: 'claude-spend-uncertain', shortSpendUsd: null, weeklySpendUsd: null, nextCheckAt: null,
  });
});

test('a persisted result whose model costs exceed the reported total blocks dispatch', () => {
  const entry = spend('07T02:00:00', 0.20);
  entry.result!.modelUsage = {
    'claude-sonnet-5-5': { inputTokens: 15, costUSD: 0.20 },
    'claude-haiku-5-5': { inputTokens: 12, costUSD: 9.00 },
  };
  assert.deepEqual(assessClaudeBudget([entry], cap, at('07T04:00:00')), {
    eligible: false, reason: 'claude-spend-uncertain', shortSpendUsd: null, weeklySpendUsd: null, nextCheckAt: null,
  });
});

test('a malformed model cost blocks dispatch even without model token counts', async t => {
  for (const costUSD of [-0.20, Infinity, '0.20', null]) {
    await t.test(String(costUSD), () => {
      const entry = spend('07T02:00:00', 0.20);
      entry.result!.modelUsage = { 'claude-sonnet-5-5': { costUSD } };
      assert.equal(assessClaudeBudget([entry], cap, at('07T04:00:00')).reason, 'claude-spend-uncertain');
    });
  }
});

test('persisted mixed priced and unpriced usage blocks despite a positive total', () => {
  const entry = spend('07T02:00:00', 0.45);
  entry.result!.modelUsage = {
    'claude-sonnet-5-5': { inputTokens: 15, costUSD: 0.45 },
    'claude-haiku-5-5': { inputTokens: 12, costUSD: 0 },
  };
  const budget = assessClaudeBudget([entry], cap, at('07T04:00:00'));
  assert.equal(budget.eligible, false);
  assert.equal(budget.reason, 'claude-pricing-unknown');
});

test('persisted zero-cost results require evidence of zero usage', async t => {
  const zeroCost = spend('07T02:00:00', 0);
  const incompleteResults = [
    { label: 'missing usage', entry: zeroCost },
    {
      label: 'positive token usage',
      entry: {
        ...zeroCost,
        result: {
          ...zeroCost.result!,
          usage: { input_tokens: 15, output_tokens: 0, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 },
          modelUsage: {},
        },
      },
    },
  ];
  for (const { label, entry } of incompleteResults) {
    await t.test(label, () => {
      assert.deepEqual(assessClaudeBudget([entry], cap, at('07T04:00:00')), {
        eligible: false, reason: 'claude-spend-uncertain', shortSpendUsd: null, weeklySpendUsd: null, nextCheckAt: null,
      });
    });
  }
});
