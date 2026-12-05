import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, delimiter, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { test, type TestContext } from 'node:test';

const source = fileURLToPath(new URL('../', import.meta.url));

function setup(t: TestContext, { authMethod = 'claude.ai', configuredBudget = true } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'afk-handoff-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const repo = join(root, 'repo');
  mkdirSync(repo);
  const git = (...args: string[]) => execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim();
  git('init', '-b', 'main');
  git('remote', 'add', 'origin', 'https://github.com/example-owner/example-project');
  git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '--allow-empty', '-m', 'Fixture base');
  const harness = join(repo, '.sandcastle');
  cpSync(source, harness, { recursive: true, filter: path => !['node_modules', 'runtime', 'worktrees'].includes(basename(path)) });
  symlinkSync(join(source, 'node_modules'), join(harness, 'node_modules'), 'dir');
  const project = JSON.parse(readFileSync(join(harness, 'project.example.json'), 'utf8'));
  project.base = git('rev-parse', 'HEAD');
  if (configuredBudget) project.claudeBudget = { fiveHourCapUsd: 1, weeklyCapUsd: 10 };
  project.roles.claude = {};
  for (const kind of ['explorer', 'implementer', 'reviewer']) {
    const name = 'claude_fixture_' + kind;
    const model = kind === 'explorer' ? 'claude-haiku-5-5' : 'claude-sonnet-5-5';
    const file = `.sandcastle/examples/roles/${name}.toml`;
    project.roles.claude[kind] = { name, file };
    writeFileSync(join(repo, file), `name = "${name}"\nmodel = "${model}"\nmodel_reasoning_effort = "medium"\n`);
  }
  git('branch', project.branch);
  writeFileSync(join(harness, 'project.json'), JSON.stringify(project));
  const fixtureQuota = join(root, 'quota');
  writeFileSync(fixtureQuota, `#!/usr/bin/env node
const rl = require('node:readline').createInterface({ input: process.stdin });
rl.on('line', line => {
  const { id, method } = JSON.parse(line);
  if (id === undefined) return;
  const result = method === 'account/read' ? {account:{type:'chatgpt'}} : {
    rateLimits: { limitId: 'codex',
      primary: { usedPercent: 85, windowDurationMins: 300, resetsAt: Number(process.env.FIXTURE_FIVE_HOUR_RESET) },
      secondary: { usedPercent: Number(process.env.FIXTURE_WEEKLY), windowDurationMins: 10080, resetsAt: 2100000000 }
    }
  };
  console.log(JSON.stringify({ id, result }));
});`, { mode: 0o700 });
  writeFileSync(join(root, 'gh'), '#!/bin/sh\nprintf "fixture-token\\n"\n', { mode: 0o700 });
  writeFileSync(join(root, 'docker'), `#!/bin/sh
case "$1" in
  image) printf 'sha256:%s\\n' '${'a'.repeat(64)}';;
  ps) exit 0;;
  *) exit 1;;
esac
`, { mode: 0o700 });
  const preload = join(root, 'preload.mjs');
  const stub = pathToFileURL(join(harness, 'tests', 'fixtures', 'handoff-sandbox.mjs')).href;
  writeFileSync(preload, `import { registerHooks } from 'node:module';
registerHooks({ resolve(specifier, context, next) {
  if (context.parentURL?.endsWith('/sandbox.mts') &&
      ['@ai-hero/sandcastle', '@ai-hero/sandcastle/sandboxes/docker'].includes(specifier)) {
    return { url: ${JSON.stringify(stub)}, shortCircuit: true };
  }
  return next(specifier, context);
} });`);
  const directory = join(root, 'state');
  const stateFile = join(directory, 'state.json');
  const eventsFile = join(root, 'events.jsonl');
  const env = {
    ...process.env, PATH: root + delimiter + process.env.PATH,
    AFK_CODEX_BIN: fixtureQuota, AFK_HOST_GH_BIN: join(root, 'gh'),
    AFK_HOST_CODEX_HOME: join(root, 'absent-codex-auth'),
    FIXTURE_EVENTS: eventsFile, FIXTURE_AUTH_METHOD: authMethod, FIXTURE_WEEKLY: '10', FIXTURE_FIVE_HOUR_RESET: '2000000000',
  };
  function run(args: string[]) {
    const result = spawnSync(process.execPath, ['--import', preload, ...args], { cwd: repo, env, encoding: 'utf8', timeout: 10000 });
    assert.equal(result.status, 0, result.stderr || String(result.error));
    return result.stdout.trim();
  }
  function cli(...args: string[]) {
    return JSON.parse(run([join(harness, 'main.mts'), ...args, '--state-dir', directory]));
  }
  const configured = cli('configure', '--context-root', repo);
  const fingerprint = run(['--input-type=module', '--eval', `
    import { readFileSync } from 'node:fs';
    import { fingerprint } from './.sandcastle/sandbox.mts';
    console.log(await fingerprint(JSON.parse(readFileSync(process.argv[1], 'utf8')).job));
  `, stateFile]);
  function readiness(checks: object = {}, exact = true) {
    writeFileSync(join(directory, 'readiness.json'), JSON.stringify({
      ready: true, fingerprint: exact ? fingerprint : 'stale-fingerprint', checks,
    }));
  }
  function checkpoint() {
    const attempt = 'stopped-attempt';
    const sessionId = 'old-codex-session';
    const sessionFilePath = join(directory, 'sessions', `rollout-fixture-${sessionId}.jsonl`);
    const receipt = join(directory, 'checkpoint.json');
    const session = JSON.stringify({ payload: { id: sessionId } }) + '\n';
    const evidenceDir = join(directory, 'workspaces', `${project.id}-${project.spec}`, 'evidence');
    mkdirSync(join(directory, 'sessions'), { recursive: true });
    mkdirSync(evidenceDir, { recursive: true });
    writeFileSync(sessionFilePath, session);
    const evidence = 'Saved Codex evidence';
    writeFileSync(join(evidenceDir, 'checks.txt'), evidence);
    const digest = (contents: string) => createHash('sha256').update(contents).digest('hex');
    writeFileSync(receipt, JSON.stringify({
      job: configured.job, attempt, closedAt: '2026-12-05T00:00:00Z',
      sessionId, sessionFilePath, sessionDigest: digest(session),
      preservedWorktreePath: null,
      work: { head: project.base, integration: null, workers: [], artifacts: [['checks.txt', digest(evidence)]] },
    }));
    const armed = cli('status');
    writeFileSync(stateFile, JSON.stringify({ ...armed, phase: 'resume-pending', attempt, recoveryAttempt: attempt }));
    return join(evidenceDir, 'checks.txt');
  }
  const events = () => existsSync(eventsFile) ? readFileSync(eventsFile, 'utf8').trim().split('\n').map(line => JSON.parse(line)) : [];
  return { cli, env, readiness, checkpoint, events, directory };
}

const claudeChecks = { claude: { subscription: true, models: true, standardsReview: true, specReview: true } };

test('tick crosses the five-hour reserve by starting the Claude factory fresh from a verified Codex checkpoint', t => {
  const { cli, readiness, checkpoint, events, directory } = setup(t);
  readiness(claudeChecks);
  assert.equal(cli('arm').phase, 'configured');
  checkpoint();
  assert.equal(cli('plan').provider, 'claude');
  const result = cli('tick');
  assert.equal(result.provider, 'claude');
  assert.equal(result.phase, 'needs-human');
  const recorded = events();
  assert.equal(recorded[0].mountedPaths.includes('/home/agent/host-auth.json'), false);
  const install = recorded.findIndex(event => event.exec?.includes('npm ci'));
  const auth = recorded.findIndex(event => event.exec === 'claude auth status');
  assert.ok(install >= 0 && auth > install);
  const invocation = recorded.find(event => event.command);
  assert.match(invocation.command, /^claude\b.*--model ['"]?claude-sonnet-5-5\b/);
  assert.equal(invocation.resumeSession, undefined);
  assert.match(invocation.command, /--permission-mode default/);
  assert.doesNotMatch(invocation.command, /--resume|old-codex-session|--dangerously-skip-permissions/);
  assert.equal(recorded.at(-1).closed, true);
  const ledger = JSON.parse(readFileSync(join(directory, 'claude-spend.json'), 'utf8'));
  assert.equal(ledger.invocations.length, 1);
  assert.equal(ledger.invocations[0].result.costUsd, 0.5);
  const saved = JSON.parse(readFileSync(join(directory, 'checkpoint.json'), 'utf8'));
  assert.equal(saved.provider, 'claude');
  assert.equal(saved.sessionId, 'claude-stub-session');
  assert.equal(saved.sessionFilePath, null);
});

test('a Codex-only readiness receipt at the five-hour reserve retains the reset wait', t => {
  const { cli, readiness, events } = setup(t);
  readiness({ subscription: true, freshReviewCalls: 2 });
  assert.equal(cli('arm').phase, 'quota-waiting');
  assert.equal(cli('status').reason, 'claude-readiness-required');
  assert.equal(cli('tick').reason, 'waiting-reset');
  assert.deepEqual(events(), []);
});

test('weekly exhaustion takes precedence even with Claude readiness', t => {
  const { cli, env, readiness, events } = setup(t);
  readiness(claudeChecks);
  env.FIXTURE_WEEKLY = '100';
  const armed = cli('arm');
  assert.equal(armed.phase, 'quota-waiting');
  assert.equal(armed.reason, 'quota-reserve');
  assert.equal(armed.nextCheckAt, 2100000030);
  assert.deepEqual(events(), []);
});

test('a changed recovery checkpoint blocks the fresh Claude session', t => {
  const { cli, readiness, checkpoint, events } = setup(t);
  readiness(claudeChecks);
  cli('arm');
  writeFileSync(checkpoint(), 'Evidence changed after capture');
  const stopped = cli('tick');
  assert.equal(stopped.phase, 'needs-human');
  assert.match(stopped.reason, /Saved branch, worktree or evidence changed/);
  assert.deepEqual(events(), []);
});

test('a non-subscription Claude login stops before the factory runs and closes the sandbox', t => {
  const { cli, readiness, events } = setup(t, { authMethod: 'api_key' });
  readiness(claudeChecks);
  cli('arm');
  assert.equal(cli('tick').phase, 'failed');
  assert.equal(events().some(event => event.command), false);
  assert.equal(events().at(-1).closed, true);
});

test('stale Claude evidence never reaches the sandbox', t => {
  const { cli, readiness, events } = setup(t);
  readiness(claudeChecks);
  cli('arm');
  readiness(claudeChecks, false);
  assert.equal(cli('plan').reason, 'readiness-required');
  assert.throws(() => cli('tick'), /Real sandbox readiness must pass/);
  assert.deepEqual(events(), []);
});

test('a missing Claude cap blocks fallback even with exact readiness', t => {
  const { cli, readiness, events } = setup(t, { configuredBudget: false });
  readiness(claudeChecks);
  const armed = cli('arm');
  assert.equal(armed.reason, 'claude-budget-not-configured');
  assert.equal(armed.phase, 'quota-waiting');
  assert.equal(armed.nextCheckAt, 2000000030);
  cli('tick');
  assert.deepEqual(events(), []);
});

test('a known budget hold wakes at the earlier Codex reset', t => {
  const { cli, env, readiness, events, directory } = setup(t);
  readiness(claudeChecks);
  const observedAt = Date.now() - 1000;
  const codexReset = Math.floor(observedAt / 1000) + 60;
  env.FIXTURE_FIVE_HOUR_RESET = String(codexReset);
  writeFileSync(join(directory, 'claude-spend.json'), JSON.stringify({
    version: 1, invocations: [{ startedAt: observedAt - 500, result: { observedAt, sessionId: 'earlier-fixture', costUsd: 0.9 } }],
  }));
  const armed = cli('arm');
  assert.equal(armed.reason, 'claude-five-hour-reserve');
  assert.equal(armed.phase, 'quota-waiting');
  assert.equal(armed.nextCheckAt, codexReset + 30);
  assert.deepEqual(events(), []);
});
