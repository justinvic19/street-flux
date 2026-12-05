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

test('persisted uncertainty blocks even when an entry also carries a priced result', () => {
  const entry = { ...spend('07T02:00:00', 0.45), uncertainty: 'claude-spend-uncertain' } as const;
  const budget = assessClaudeBudget([entry], cap, at('07T04:00:00'));
  assert.equal(budget.eligible, false);
  assert.equal(budget.reason, 'claude-spend-uncertain');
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
