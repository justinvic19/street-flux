import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const main = fileURLToPath(new URL('../main.mts', import.meta.url));
function cli(directory: string, ...args: string[]) {
  const result = spawnSync(process.execPath, [main, ...args, '--state-dir', directory], { encoding: 'utf8', timeout: 10000 });
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

test('a user pause survives later invocations and is not cleared by a timer tick', () => {
  const directory = mkdtempSync(join(tmpdir(), 'streetflux-afk-cli-'));
  assert.equal(cli(directory, 'status').armed, false);
  assert.equal(cli(directory, 'pause').paused, true);
  assert.equal(cli(directory, 'tick').reason, 'user-paused');
  assert.equal(cli(directory, 'status').paused, true);
  assert.equal(cli(directory, 'resume').paused, false);
  assert.equal(cli(directory, 'tick').reason, 'not-armed');
});

function quota(directory: string, usedPercent: number, weeklyUsed = 17, accountType = 'chatgpt') {
  const path = join(directory, 'synthetic-quota.json');
  writeFileSync(path, JSON.stringify({ accountType, rateLimitsByLimitId: { codex: {
    primary: { usedPercent, windowDurationMins: 300, resetsAt: 2000000000 },
    secondary: { usedPercent: weeklyUsed, windowDurationMins: 10080, resetsAt: 2100000000 },
  } } }));
  return cli(directory, 'quota', '--input', path);
}

test('15 percent remains reserved and the longest blocking quota window sets the wake time', () => {
  const directory = mkdtempSync(join(tmpdir(), 'streetflux-afk-quota-'));
  assert.equal(quota(directory, 84).eligible, true);
  assert.equal(quota(directory, 85).reason, 'quota-reserve');
  assert.equal(quota(directory, 90).nextCheckAt, 2000000030);
  assert.equal(quota(directory, 10, 100).nextCheckAt, 2100000030);
  assert.equal(quota(directory, 90, 100).nextCheckAt, 2100000030);
});

test('an API-key account or missing quota cannot authorise a subscription run', () => {
  const directory = mkdtempSync(join(tmpdir(), 'streetflux-afk-unknown-'));
  assert.equal(quota(directory, 0, 0, 'apiKey').reason, 'subscription-required');
  const path = join(directory, 'missing.json'); writeFileSync(path, '{}');
  assert.equal(cli(directory, 'quota', '--input', path).reason, 'quota-unavailable');
  const attempt = spawnSync(process.execPath, [main, 'tick', '--input', path, '--state-dir', directory], { encoding: 'utf8' });
  assert.notEqual(attempt.status, 0);
  assert.match(attempt.stderr, /only permitted for the read-only quota command/);
});

test('configuring the approved spec does not arm it, and missing real readiness cannot be bypassed', () => {
  const directory = mkdtempSync(join(tmpdir(), 'streetflux-afk-job-'));
  const configured = cli(directory, 'configure', '--spec', '12', '--base', 'aae146a', '--context-root', directory);
  assert.equal(configured.job.spec, 12);
  assert.deepEqual(configured.job.tickets, [13, 14, 15]);
  assert.equal(configured.armed, false);
  const arm = spawnSync(process.execPath, [main, 'arm', '--state-dir', directory], { encoding: 'utf8' });
  assert.notEqual(arm.status, 0);
  assert.match(arm.stderr, /Real sandbox readiness/);
  assert.equal(cli(directory, 'status').armed, false);
  const other = spawnSync(process.execPath, [main, 'configure', '--spec', '2', '--state-dir', directory], { encoding: 'utf8' });
  assert.notEqual(other.status, 0);
  assert.match(other.stderr, /only spec #12/);
});

test('a real probe requires an explicit configured scope', () => {
  const directory = mkdtempSync(join(tmpdir(), 'streetflux-afk-probe-'));
  const result = spawnSync(process.execPath, [main, 'probe', '--state-dir', directory], { encoding: 'utf8' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Configure the approved job before probing/);
});

test('the Windows entry point refuses an uninstalled runtime rather than launching another writer', () => {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL('../windows.mjs', import.meta.url)), 'tick', '--installation', join(tmpdir(), 'nonexistent-streetflux-installation.json')], { encoding: 'utf8' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /AFK runtime is not installed/);
});

test('a dry dispatch decision is read-only and a timer cannot record human acceptance', () => {
  const directory = mkdtempSync(join(tmpdir(), 'streetflux-afk-plan-'));
  assert.equal(cli(directory, 'plan').reason, 'not-armed');
  assert.equal(cli(directory, 'status').phase, 'unconfigured');
  const accept = spawnSync(process.execPath, [main, 'accept', '--note', 'Inspected the work', '--state-dir', directory], { encoding: 'utf8' });
  assert.notEqual(accept.status, 0);
  assert.match(accept.stderr, /Only work awaiting human inspection/);
});

test('a human note cannot mark a blocked, never-delivered job completed', () => {
  const directory = mkdtempSync(join(tmpdir(), 'streetflux-afk-blocked-'));
  writeFileSync(join(directory, 'state.json'), JSON.stringify({ armed: false, paused: false, phase: 'needs-human', reason: 'Existing #13 still awaits acceptance.' }));
  const result = spawnSync(process.execPath, [main, 'accept', '--note', 'Inspected the blocker', '--state-dir', directory], { encoding: 'utf8' });
  assert.notEqual(result.status, 0);
  assert.equal(cli(directory, 'status').phase, 'needs-human');
});

test('spending the reserve is limited to an explicit setup probe', () => {
  const directory = mkdtempSync(join(tmpdir(), 'streetflux-afk-reserve-'));
  const result = spawnSync(process.execPath, [main, 'tick', '--spend-reserve', '--state-dir', directory], { encoding: 'utf8' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /only permitted for an explicitly authorised setup probe/);
});
