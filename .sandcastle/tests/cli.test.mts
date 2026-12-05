import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, cpSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, basename } from 'node:path';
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
  const approved = JSON.parse(readFileSync(new URL('../project.json', import.meta.url), 'utf8'));
  const configured = cli(directory, 'configure', '--spec', String(approved.spec), '--base', approved.base.slice(0, 7), '--context-root', directory);
  assert.equal(configured.job.spec, approved.spec);
  assert.deepEqual(configured.job.tickets, approved.tickets);
  assert.equal(configured.armed, false);
  const arm = spawnSync(process.execPath, [main, 'arm', '--state-dir', directory], { encoding: 'utf8' });
  assert.notEqual(arm.status, 0);
  assert.match(arm.stderr, /Real sandbox readiness/);
  assert.equal(cli(directory, 'status').armed, false);
  const other = spawnSync(process.execPath, [main, 'configure', '--spec', String(approved.spec + 1), '--state-dir', directory], { encoding: 'utf8' });
  assert.notEqual(other.status, 0);
  assert.match(other.stderr, /permits only spec/);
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

test('a second project configures its own approved scope without arming or inheriting StreetFlux tickets', () => {
  const directory = mkdtempSync(join(tmpdir(), 'afk-portable-project-'));
  const path = join(directory, 'project.json');
  writeFileSync(join(directory, 'instructions.md'), 'Build only the approved garden project scope.');
  writeFileSync(path, JSON.stringify({ version: 1, id: 'garden-demo', repository: 'example-owner/garden-demo',
    spec: 84, tickets: [85, 86], base: '1111111111111111111111111111111111111111', branch: 'afk/garden-84', requiredClosedIssues: [],
    dockerImage: 'garden-demo-afk:0.1', taskNamePrefix: 'Garden-AFK', routingFile: 'docs/model-routing.md', instructionsFile: 'instructions.md',
    roles: { explorer: { name: 'garden_explorer', file: '.codex/agents/explorer.toml' }, implementer: { name: 'garden_implementer', file: '.codex/agents/implementer.toml' }, reviewer: { name: 'garden_reviewer', file: '.codex/agents/reviewer.toml' } },
    verification: { install: { command: 'npm ci', timeoutSeconds: 300 }, checks: [{ name: 'test', command: 'npm test', timeoutSeconds: 180 }] },
  }));
  const configured = cli(directory, 'configure', '--project', path, '--context-root', directory);
  assert.equal(configured.armed, false);
  assert.equal(configured.job.repository, 'example-owner/garden-demo');
  assert.equal(configured.job.spec, 84);
  assert.deepEqual(configured.job.tickets, [85, 86]);
  assert.equal(configured.job.branch, 'afk/garden-84');
  assert.equal(cli(directory, 'tick').reason, 'not-armed');
});

test('unknown project options fail closed without replacing the saved approved job', () => {
  const directory = mkdtempSync(join(tmpdir(), 'afk-invalid-project-'));
  const prior = cli(directory, 'configure', '--context-root', directory);
  const path = join(directory, 'project.json');
  const project = JSON.parse(readFileSync(new URL('../project.json', import.meta.url), 'utf8'));
  project.instructionsFile = 'instructions.md'; project.allowAutomaticPush = true;
  writeFileSync(join(directory, 'instructions.md'), 'Keep required gates.');
  writeFileSync(path, JSON.stringify(project));
  const result = spawnSync(process.execPath, [main, 'configure', '--project', path, '--context-root', directory, '--state-dir', directory], { encoding: 'utf8' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Unknown project configuration option/);
  assert.deepEqual(cli(directory, 'status'), prior);
});

test('a clean runner copy works in another Git checkout with the supplied generic roles and no inherited runtime', () => {
  const destination = mkdtempSync(join(tmpdir(), 'afk-copy-project-'));
  assert.equal(spawnSync('git', ['init', destination], { encoding: 'utf8' }).status, 0);
  cpSync(fileURLToPath(new URL('../', import.meta.url)), join(destination, '.sandcastle'), { recursive: true,
    filter: path => !['node_modules', 'runtime', 'secrets', 'logs', 'worktrees'].includes(basename(path)) && !basename(path).startsWith('.env') && !path.endsWith('.log'),
  });
  copyFileSync(join(destination, '.sandcastle/project.example.json'), join(destination, '.sandcastle/project.json'));
  const copiedMain = join(destination, '.sandcastle/main.mts');
  function copied(...args: string[]) {
    const result = spawnSync(process.execPath, [copiedMain, ...args], { cwd: destination, encoding: 'utf8', timeout: 10000 });
    assert.equal(result.status, 0, result.stderr); return JSON.parse(result.stdout);
  }
  assert.equal(copied('status').phase, 'unconfigured');
  const configured = copied('configure', '--context-root', destination);
  assert.equal(configured.job.repository, 'example-owner/example-project');
  assert.deepEqual(configured.job.tickets, [2, 3]);
  assert.equal(configured.job.roles.reviewer.name, 'afk_reviewer');
  assert.equal(configured.job.roles.reviewer.provider, 'codex');
  assert.equal(configured.armed, false);
  assert.equal(copied('tick').reason, 'not-armed');
});

test('a configured project is valid before an edit and rejects drift to another repository', () => {
  const directory = mkdtempSync(join(tmpdir(), 'afk-changed-project-'));
  const path = join(directory, 'project.json');
  const project = JSON.parse(readFileSync(new URL('../project.json', import.meta.url), 'utf8'));
  project.instructionsFile = 'instructions.md';
  writeFileSync(join(directory, 'instructions.md'), 'Preserve approved scope and gates.');
  writeFileSync(path, JSON.stringify(project));
  cli(directory, 'configure', '--project', path, '--context-root', directory);
  assert.equal(cli(directory, 'project').repository, project.repository);
  project.repository = 'example-owner/another-project'; writeFileSync(path, JSON.stringify(project));
  const result = spawnSync(process.execPath, [main, 'project', '--state-dir', directory], { encoding: 'utf8' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Project configuration changed/);
  assert.equal(cli(directory, 'status').armed, false);
});

test('a scheduled tick bound to another project is rejected without changing the current job', () => {
  const directory = mkdtempSync(join(tmpdir(), 'afk-scheduled-identity-'));
  const state = cli(directory, 'configure', '--context-root', directory);
  const result = spawnSync(process.execPath, [main, 'tick', '--expected-project-id', 'another-project', '--expected-repository', 'example-owner/another-project', '--expected-task-prefix', 'Another-AFK', '--state-dir', directory], { encoding: 'utf8' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Scheduled project identity does not match/);
  assert.deepEqual(cli(directory, 'status'), state);
});

test('a timer with the previous task namespace cannot dispatch the same repository under a renamed profile', () => {
  const directory = mkdtempSync(join(tmpdir(), 'afk-scheduled-prefix-'));
  const state = cli(directory, 'configure', '--context-root', directory);
  const result = spawnSync(process.execPath, [main, 'tick', '--expected-project-id', state.job.id, '--expected-repository', state.job.repository, '--expected-task-prefix', 'Previous-AFK', '--state-dir', directory], { encoding: 'utf8' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Scheduled project identity does not match/);
  assert.deepEqual(cli(directory, 'status'), state);
});
