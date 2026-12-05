import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { loadProject } from '../project.mts';
import { contextSnapshot } from '../sandbox.mts';

function setup(t: TestContext) {
  const directory = mkdtempSync(join(tmpdir(), 'afk-roles-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const originalPath = process.env.PATH;
  t.after(() => {
    if (originalPath === undefined) delete process.env.PATH;
    else process.env.PATH = originalPath;
  });
  process.env.PATH = directory + delimiter + (originalPath ?? '');
  writeFileSync(join(directory, 'docker'), `#!/bin/sh
[ "$*" = 'image inspect --format {{.Id}} example-project-afk:0.1' ] || exit 1
echo sha256:${'a'.repeat(64)}
`, { mode: 0o700 });

  const configFile = join(directory, 'project.json');
  const project = JSON.parse(readFileSync(new URL('../project.example.json', import.meta.url), 'utf8'));
  project.routingFile = 'routing.md';
  project.instructionsFile = 'instructions.md';
  writeFileSync(join(directory, 'routing.md'), 'Use the approved model routing.');
  writeFileSync(join(directory, 'instructions.md'), 'Preserve approved scope and gates.');
  for (const key of ['explorer', 'implementer', 'reviewer']) {
    project.roles[key].file = `${key}.toml`;
    writeFileSync(join(directory, project.roles[key].file),
      `name = "${project.roles[key].name}"\nmodel = "gpt-6.2-sol"\nmodel_reasoning_effort = "medium"\n`);
  }
  async function job() {
    writeFileSync(configFile, JSON.stringify(project));
    return { ...await loadProject(configFile), configFile, contextRoot: directory };
  }
  return { directory, project, job };
}

test('a legacy Codex role is tagged in the context snapshot', { skip: process.platform === 'win32' }, async t => {
  const { job } = setup(t);
  const configured = await job();
  const legacyRoles = structuredClone(configured.roles);
  for (const role of Object.values(legacyRoles)) Reflect.deleteProperty(role, 'provider');

  const snapshot = await contextSnapshot({ ...configured, roles: legacyRoles });

  assert.deepEqual(snapshot.roles.implementer.selected, { provider: 'codex', model: 'gpt-6.2-sol', effort: 'medium' });
});

test('a configured Claude role is tagged with its model and effort in the context snapshot', { skip: process.platform === 'win32' }, async t => {
  const { directory, project, job } = setup(t);
  project.roles.claude = {
    explorer: { name: 'explorer', file: 'claude-explorer.toml' },
    implementer: { name: 'implementer', file: 'claude-implementer.toml', provider: 'claude' },
    reviewer: { name: 'reviewer', file: 'claude-reviewer.toml' },
  };
  writeFileSync(join(directory, 'claude-explorer.toml'),
    'name = "explorer"\nmodel = "claude-haiku-5-5"\nmodel_reasoning_effort = "high"\n');
  writeFileSync(join(directory, 'claude-implementer.toml'),
    'name = "implementer"\nmodel = "claude-sonnet-5-5"\nmodel_reasoning_effort = "medium"\n');
  writeFileSync(join(directory, 'claude-reviewer.toml'),
    'name = "reviewer"\nmodel = "claude-sonnet-5-5"\nmodel_reasoning_effort = "high"\n');
  const configured = await job();

  const snapshot = await contextSnapshot(configured);

  assert.equal(configured.roles.claude?.explorer.provider, 'claude');
  assert.deepEqual(snapshot.roles.claude?.implementer.selected, { provider: 'claude', model: 'claude-sonnet-5-5', effort: 'medium' });
  assert.deepEqual(snapshot.roles.claude?.reviewer.selected, { provider: 'claude', model: 'claude-sonnet-5-5', effort: 'high' });
  assert.deepEqual(snapshot.roles.implementer.selected, { provider: 'codex', model: 'gpt-6.2-sol', effort: 'medium' });
});

test('an unrecognised model prefix is still rejected in the context snapshot', { skip: process.platform === 'win32' }, async t => {
  const { directory, project, job } = setup(t);
  const role = project.roles.implementer;
  writeFileSync(join(directory, role.file),
    `name = "${role.name}"\nmodel = "unsupported-model"\nmodel_reasoning_effort = "medium"\n`);
  const configured = await job();

  await assert.rejects(contextSnapshot(configured), /Unsupported hosted routing role: afk_implementer/);
});

test('a project may configure both Claude caps and a custom reserve', async t => {
  const { project, job } = setup(t);
  project.claudeBudget = { fiveHourCapUsd: 5, weeklyCapUsd: 15, reservePercent: 20 };
  assert.deepEqual((await job()).claudeBudget, project.claudeBudget);

  project.claudeBudget = { weeklyCapUsd: 15 };
  await assert.rejects(job(), /Invalid project configuration: claudeBudget/);
  project.claudeBudget = { fiveHourCapUsd: 0, weeklyCapUsd: 15 };
  await assert.rejects(job(), /Invalid project configuration: claudeBudget/);
  project.claudeBudget = { fiveHourCapUsd: 5, weeklyCapUsd: 15, reservePercent: 100 };
  await assert.rejects(job(), /Invalid project configuration: claudeBudget/);

  delete project.claudeBudget;
  assert.equal((await job()).claudeBudget, undefined);
});
