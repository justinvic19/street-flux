import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('../', import.meta.url));
const baseImage = process.env.AFK_TEST_BASE_IMAGE;
const dockerTest = { skip: !baseImage || process.platform !== 'linux', timeout: 90000 };

async function setup(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'afk-timeout-test-'));
  const repo = join(root, 'repository');
  const harness = join(repo, '.sandcastle');
  const stateDir = join(root, 'state');
  const image = `${basename(root).toLowerCase()}:local`;
  mkdirSync(repo);
  const git = (...args: string[]) => execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim();
  t.after(() => {
    spawnSync('docker', ['image', 'rm', image], { stdio: 'ignore', timeout: 10000 });
    rmSync(root, { recursive: true, force: true });
  });
  git('init', '-b', 'main');
  git('remote', 'add', 'origin', 'https://github.com/example-owner/example-project');
  git('config', 'user.name', 'Timeout fixture');
  git('config', 'user.email', 'fixture@example.invalid');
  writeFileSync(join(repo, '.gitignore'), 'node_modules/\n');
  git('add', '.gitignore');
  git('commit', '-m', 'fixture base');
  const base = git('rev-parse', 'HEAD');
  const unrelated = join(root, 'unrelated-worktree');
  git('worktree', 'add', '--detach', unrelated);
  renameSync(unrelated, unrelated + '.missing');
  assert.match(git('worktree', 'list', '--porcelain'), /prunable/);
  cpSync(source, harness, { recursive: true, filter: path => !['node_modules', 'runtime', 'worktrees', 'logs', 'secrets'].includes(basename(path)) });
  symlinkSync(join(source, 'node_modules'), join(harness, 'node_modules'), 'dir');
  const project = JSON.parse(readFileSync(join(harness, 'project.example.json'), 'utf8'));
  project.base = base;
  project.dockerImage = image;
  project.verification = { install: { command: 'mkdir -p node_modules && touch node_modules/fixture', timeoutSeconds: 5 }, checks: [{ name: 'fixture', command: 'true', timeoutSeconds: 5 }] };
  writeFileSync(join(harness, 'project.json'), JSON.stringify(project));
  const gitFixture = join(root, 'git');
  const realGit = execFileSync('which', ['git'], { encoding: 'utf8' }).trim();
  const finalControl = join(root, 'final-control');
  const main = join(harness, 'main.mts');
  writeFileSync(gitFixture, `#!/bin/sh
case " $* " in *" fetch origin "*) exit 1;; esac
if [ "$*" = 'rev-parse refs/heads/${project.branch}' ] && [ -f "${stateDir}/delivery-worktree.log" ] && [ -f "${finalControl}" ]; then
  command=$(cat "${finalControl}")
  rm "${finalControl}"
  "${process.execPath}" "${main}" "$command" --state-dir "${stateDir}" >&2 || exit 1
fi
exec "${realGit}" "$@"
`, { mode: 0o700 });
  const gh = join(root, 'gh');
  writeFileSync(gh, '#!/bin/sh\nprintf "fixture-token\\n"\n', { mode: 0o700 });
  const quota = join(root, 'quota');
  const quotaBlock = join(root, 'quota-blocked');
  writeFileSync(quota, `#!/usr/bin/env node
const blocked = require('node:fs').existsSync(${JSON.stringify(quotaBlock)});
const rl = require('node:readline').createInterface({input:process.stdin});
rl.on('line', line => {
  const request = JSON.parse(line);
  if (request.id === undefined) return;
  const result = request.method === 'account/read' ? {account:{type:'chatgpt'}} :
    {rateLimitsByLimitId:{codex:{primary:{usedPercent:blocked ? 85 : 12,windowDurationMins:300,resetsAt:1},
      secondary:{usedPercent:10,windowDurationMins:10080,resetsAt:2100000000}}}};
  console.log(JSON.stringify({id:request.id,result}));
});`, { mode: 0o700 });
  writeFileSync(join(root, 'auth.json'), '{}');
  const imageContext = join(root, 'image');
  mkdirSync(imageContext);
  const fixture = readFileSync(join(source, 'tests', 'fixtures', 'timeout-codex.mjs'), 'utf8').replaceAll('\r\n', '\n');
  writeFileSync(join(imageContext, 'codex'), fixture, { mode: 0o755 });
  writeFileSync(join(imageContext, 'Dockerfile'), `FROM ${baseImage}\nCOPY codex /usr/local/bin/codex\n`);
  execFileSync('docker', ['build', '--network', 'none', '--pull=false', '-t', image, imageContext], { stdio: 'pipe', timeout: 35000 });
  const env = { ...process.env, PATH: root + delimiter + process.env.PATH, AFK_CODEX_BIN: quota, AFK_HOST_CODEX_HOME: root, AFK_HOST_GH_BIN: gh };
  const invoke = (args: string[], preload?: string) =>
    spawnSync(process.execPath, [...(preload ? ['--import', preload] : []), main, ...args, '--state-dir', stateDir], { cwd: repo, env, encoding: 'utf8', timeout: 18000 });
  function cli(args: string[], preload?: string) {
    const result = invoke(args, preload);
    assert.equal(result.status, 0, result.stderr || String(result.error));
    const json = result.stdout.match(/^\{\n[\s\S]*\}\s*$/m);
    assert.ok(json, result.stdout);
    return JSON.parse(json[0]);
  }
  const configured = cli(['configure', '--context-root', repo]);
  const workspace = join(stateDir, 'workspaces', `${configured.job.id}-${configured.job.spec}`);
  const { contextSnapshot } = await import('../sandbox.mts');
  const snapshot = await contextSnapshot(configured.job);
  writeFileSync(join(stateDir, 'readiness.json'), JSON.stringify({ ready: true, fingerprint: snapshot.fingerprint }));
  assert.equal(cli(['arm']).armed, true);
  const clock = join(root, 'deadline.mjs');
  writeFileSync(clock, `import { readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const now = performance.now.bind(performance);
const worktrees = ${JSON.stringify(join(harness, 'worktrees'))};
Object.defineProperty(performance, 'now', { value: () => now() + (existsSync(worktrees) && readdirSync(worktrees).some(name =>
  existsSync(join(worktrees, name, 'fixture-started'))) ? 46 * 60000 : 0) });
`);
  return { cli, invoke, git, project, stateDir, workspace, quotaBlock, clock, finalControl };
}

test('a verified delivery after deadline recovery survives temporary worker cleanup', dockerTest, async t => {
  const { cli, invoke, git, project, stateDir, workspace, quotaBlock, clock } = await setup(t);
  const interrupted = cli(['tick'], clock);
  assert.equal(interrupted.armed, true, JSON.stringify(interrupted));
  assert.equal(interrupted.phase, 'resume-pending');
  cli(['pause']);
  assert.equal(cli(['tick']).reason, 'user-paused');
  cli(['resume']);
  const wrongScope = invoke(['tick', '--expected-project-id', 'wrong', '--expected-repository', project.repository, '--expected-task-prefix', project.taskNamePrefix]);
  assert.notEqual(wrongScope.status, 0);
  assert.match(wrongScope.stderr, /identity does not match/);
  const checkpointPath = join(stateDir, 'checkpoint.json');
  const saved = readFileSync(checkpointPath, 'utf8');
  const checkpoint = JSON.parse(saved);
  writeFileSync(checkpointPath, JSON.stringify({ ...checkpoint, job: { ...checkpoint.job, spec: 99 } }));
  assert.match(cli(['plan']).reason, /does not match/);
  writeFileSync(checkpointPath, saved);
  renameSync(checkpoint.sessionFilePath, checkpoint.sessionFilePath + '.missing');
  assert.match(cli(['plan']).reason, /Recovery checkpoint requires inspection/);
  renameSync(checkpoint.sessionFilePath + '.missing', checkpoint.sessionFilePath);
  const transcript = readFileSync(checkpoint.sessionFilePath, 'utf8');
  writeFileSync(checkpoint.sessionFilePath, transcript.split('\n')[0] + '\n');
  assert.match(cli(['plan']).reason, /Captured session changed/);
  writeFileSync(checkpoint.sessionFilePath, transcript);
  const duplicate = join(stateDir, 'sessions', basename(checkpoint.sessionFilePath));
  writeFileSync(duplicate, transcript);
  assert.match(cli(['plan']).reason, /ambiguous/);
  rmSync(duplicate);
  const worker = join(workspace, 'workers', 'fixture');
  renameSync(worker, worker + '.missing');
  assert.match(cli(['plan']).reason, /Registered worktree is missing/);
  renameSync(worker + '.missing', worker);
  git('-C', worker, 'switch', '-c', 'afk/fixture-other');
  assert.match(cli(['plan']).reason, /changed after the checkpoint/);
  git('-C', worker, 'switch', 'afk/fixture-worker');
  git('-C', checkpoint.preservedWorktreePath, 'switch', '-c', 'afk/fixture-unapproved');
  assert.match(cli(['plan']).reason, /retained integration worktree/);
  git('-C', checkpoint.preservedWorktreePath, 'switch', project.branch);
  const workerEdit = join(worker, 'uncommitted.txt');
  writeFileSync(workerEdit, 'altered edit');
  assert.match(cli(['plan']).reason, /changed after the checkpoint/);
  writeFileSync(workerEdit, 'worker edit');
  const evidence = join(workspace, 'evidence', 'fixture.log');
  writeFileSync(evidence, 'altered check evidence');
  assert.match(cli(['plan']).reason, /changed after the checkpoint/);
  writeFileSync(evidence, 'worker check evidence');
  writeFileSync(quotaBlock, '');
  const waiting = cli(['tick']);
  assert.equal(waiting.phase, 'quota-waiting');
  assert.equal(waiting.attempt, interrupted.attempt);
  rmSync(quotaBlock);
  assert.equal(cli(['plan']).eligible, true);
  const continued = cli(['tick']);
  assert.equal(existsSync(worker), false);
  assert.match(git('worktree', 'list', '--porcelain').split('\n\n').find(entry => entry.startsWith(`worktree ${worker}\n`)) ?? '', /prunable/);
  assert.equal(continued.phase, 'awaiting-acceptance', readdirSync(stateDir).filter(name => name.endsWith('.log') || name === 'events.jsonl').map(name => `${name}: ${readFileSync(join(stateDir, name), 'utf8')}`).join('\n'));
  assert.equal(continued.delivery.branch, project.branch);
  assert.equal(continued.delivery.commit, git('rev-parse', project.branch));
  assert.equal(git('show', `${continued.delivery.commit}:fixture-delivery.txt`), 'verified delivery');
  assert.equal(readFileSync(join(workspace, 'evidence', 'delivery-review.log'), 'utf8'), 'fixture Standards and Spec reports');
  assert.equal(JSON.parse(readFileSync(checkpointPath, 'utf8')).attempt, interrupted.attempt);
  assert.equal(continued.armed, false);
  assert.equal(cli(['tick']).reason, 'not-armed');
  assert.equal(cli(['status']).phase, 'awaiting-acceptance');
});

test('a deadline with a missing worker requires intervention even if a completion marker was emitted', dockerTest, async t => {
  const { cli, workspace, clock } = await setup(t);
  mkdirSync(workspace, { recursive: true });
  writeFileSync(join(workspace, 'abort-with-missing-worker'), '');

  const stopped = cli(['tick'], clock);

  assert.equal(stopped.phase, 'needs-human', JSON.stringify(stopped));
  assert.equal(stopped.armed, false);
  assert.equal(stopped.delivery, undefined);
  assert.equal(stopped.recoveryAttempt, undefined);
  assert.match(stopped.reason, /Registered worktree is missing/);
  assert.equal(cli(['tick']).reason, 'not-armed');
});

for (const control of ['pause', 'disable']) {
  test(`a late ${control} retains the verified commit for inspection and prevents acceptance`, dockerTest, async t => {
    const { cli, invoke, git, project, stateDir, workspace, finalControl } = await setup(t);
    mkdirSync(workspace, { recursive: true });
    writeFileSync(join(workspace, 'finish-without-resume'), '');
    writeFileSync(finalControl, control);

    const stopped = cli(['tick']);

    assert.equal(existsSync(finalControl), false);
    assert.equal(stopped.armed, false);
    assert.equal(stopped.paused, control === 'pause');
    assert.equal(stopped.delivery.commit, git('rev-parse', project.branch));
    assert.equal(git('show', `${stopped.delivery.commit}:fixture-delivery.txt`), 'verified delivery');
    assert.equal(stopped.recoveryAttempt, undefined);
    assert.equal(existsSync(join(stateDir, 'checkpoint.json')), false);
    assert.equal(cli(['plan']).eligible, false);
    assert.match(invoke(['accept', '--note', 'fixture']).stderr, /Only work awaiting human inspection/);
    cli(['resume']);
    assert.match(invoke(['arm']).stderr, /Inspect and reconfigure the stopped job/);
    assert.equal(cli(['tick']).reason, 'not-armed');
    assert.equal(stopped.phase, 'needs-human', JSON.stringify(stopped));
  });
}

test('delivery stops for a newly registered worktree outside the durable worker directory', dockerTest, async t => {
  const { cli, workspace, clock } = await setup(t);
  assert.equal(cli(['tick'], clock).phase, 'resume-pending');
  writeFileSync(join(workspace, 'add-outside-worktree'), '');

  const stopped = cli(['tick']);

  assert.equal(stopped.phase, 'needs-human', JSON.stringify(stopped));
  assert.equal(stopped.delivery, undefined);
  assert.equal(stopped.armed, false);
  assert.match(stopped.reason, /registered a worktree outside its durable worker directory/);
});
