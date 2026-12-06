import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assess, quotaDispatch, type Snapshot } from '../quota.mts';

function snapshot(fiveHour: number, weekly = 10) {
  return {
    accountType: 'chatgpt',
    rateLimits: {
      limitId: 'codex',
      primary: { usedPercent: fiveHour, windowDurationMins: 300, resetsAt: 2000000000 },
      secondary: { usedPercent: weekly, windowDurationMins: 10080, resetsAt: 2100000000 },
    },
  } satisfies Snapshot;
}

test('either the five-hour or weekly reserve alone selects Claude', () => {
  assert.equal(quotaDispatch(assess(snapshot(84))), 'codex');
  assert.equal(quotaDispatch(assess(snapshot(85))), 'claude');
  assert.equal(quotaDispatch(assess(snapshot(5, 89))), 'codex');
  assert.equal(quotaDispatch(assess(snapshot(5, 90))), 'claude');
  assert.equal(quotaDispatch(assess(snapshot(5, 100))), 'claude');
  assert.equal(quotaDispatch(assess(snapshot(85, 100))), 'claude');
  assert.equal(quotaDispatch(assess({ accountType: 'chatgpt' })), 'stop');
  assert.equal(quotaDispatch(assess(snapshot(NaN))), 'stop');

  const reserve = snapshot(85);
  const spend = { ...reserve, rateLimits: { ...reserve.rateLimits, spendControlReached: true } };
  const reported = { ...reserve, rateLimits: { ...reserve.rateLimits, rateLimitReachedType: 'unknown' } };
  assert.equal(quotaDispatch(assess(spend)), 'stop');
  assert.equal(quotaDispatch(assess(reported)), 'wait');
  assert.equal(quotaDispatch(assess({ ...reserve, accountType: 'apiKey' })), 'stop');
});
