import { createWorktree, codex, claudeCode, transferCodexSession, type Sandbox } from '@ai-hero/sandcastle';
import { docker } from '@ai-hero/sandcastle/sandboxes/docker';
import { parse } from 'smol-toml';
import { createReadStream } from 'node:fs';
import { readFile, writeFile, mkdir, access, lstat, mkdtemp, readdir, readlink, realpath, rename } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFile, spawn } from 'node:child_process';
import { once } from 'node:events';
import { promisify } from 'node:util';
import { homedir } from 'node:os';
import { join, basename, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { assess, readQuota } from './quota.mts';
import { meterClaudeInvocation, readClaudeBudget, type ClaudeBudget, type ClaudeInvocation } from './claude-budget.mts';
import { retainWorkerLock, type Job } from './state.mts';
import { assertCurrentProject, projectInstructions, readContextFile, roleKinds, type RoleFile, type RoleProvider } from './project.mts';

const exec = promisify(execFile);
export const repoRoot = fileURLToPath(new URL('../', import.meta.url));
export const quote = (value: string) => "'" + value.replaceAll("'", "'\\''") + "'";
const ghBinary = process.env.AFK_HOST_GH_BIN ?? process.env.STREETFLUX_HOST_GH_BIN ?? 'gh';
type Effort = 'low' | 'medium' | 'high' | 'xhigh' | 'max';
export type Role = { provider: RoleProvider; model: string; effort: Effort };
export type SnapshotRoles = Record<typeof roleKinds[number], { name: string; contents: string; selected: Role }>;
export type ContextSnapshot = {
  fingerprint: string; imageId: string; instructions: string; routing: string;
  roles: SnapshotRoles & { claude?: SnapshotRoles };
};
type ClaudeAgents = Record<string, { description: string; prompt: string; model: string; effort: Effort }>;
export type ReadySnapshot = ContextSnapshot & { claudeReady: boolean };
export class SandboxSafetyError extends Error {}
export class RecoveryError extends Error {}
export type Receipt = { ready: boolean; fingerprint: string; checkedAt: string; branch: string; checks: Record<string, unknown>; sessionId?: string; preservedWorktreePath?: string };

async function host(command: string, args: string[]) {
  return (await exec(command, args, { cwd: repoRoot, windowsHide: true, timeout: 30000, maxBuffer: 4 * 1024 * 1024 })).stdout.trim();
}
async function noActiveSandbox(job: Job, knownId?: string, imageId?: string) {
  try {
    if (knownId) {
      const running = (await host('docker', ['ps', '--format', '{{.Names}}'])).split('\n');
      if (running.includes(knownId)) throw new Error(`Owned AFK container still running: ${knownId}`);
    }
    for (const image of new Set([job.dockerImage, ...(imageId ? [imageId] : [])])) {
      const active = await host('docker', ['ps', '--filter', `ancestor=${image}`, '--format', '{{.Names}}']);
      if (active) throw new Error(`AFK containers still running: ${active}`);
    }
  } catch (error) {
    await retainWorkerLock((error as Error).message);
    throw new SandboxSafetyError('Cannot verify that the previous AFK container stopped. Worker lock retained; inspect Docker before continuing.', { cause: error });
  }
}
function parseRole({ name, provider }: RoleFile, contents: string): Role {
  const document = parse(contents);
  const model = document.model; const effort = document.model_reasoning_effort;
  const modelPrefix = provider === 'codex' ? 'gpt-' : 'claude-';
  if (document.name !== name || typeof model !== 'string' || !model.startsWith(modelPrefix) || !['low', 'medium', 'high', 'xhigh', 'max'].includes(String(effort))) throw new Error(`Unsupported hosted routing role: ${name}`);
  return { provider, model, effort: effort as Effort };
}
export async function contextSnapshot(job: Job): Promise<ContextSnapshot> {
  const project = await assertCurrentProject(job);
  const hash = createHash('sha256');
  const add = (label: string, contents: string | Uint8Array) => hash.update(JSON.stringify([label, createHash('sha256').update(contents).digest('hex')]));
  for (const name of ['project.mts', 'main.mts', 'quota.mts', 'claude-budget.mts', 'sandbox.mts', 'runner.mts', 'state.mts', 'windows.mjs', 'schedule.ps1', 'Dockerfile', 'package-lock.json']) add(`source:${name}`, await readFile(new URL(name, import.meta.url)));
  const instructions = await projectInstructions(job.configFile, job);
  const routing = await readContextFile(job.contextRoot, job.routingFile);
  const imageId = await host('docker', ['image', 'inspect', '--format', '{{.Id}}', job.dockerImage]);
  if (!/^sha256:[a-f0-9]{64}$/.test(imageId)) throw new Error('Docker did not report an immutable image identity.');
  async function snapshotRoles(files: Record<typeof roleKinds[number], RoleFile>, label: string): Promise<SnapshotRoles> {
    const roles = {} as SnapshotRoles;
    for (const key of roleKinds) {
      const item = files[key];
      const contents = await readContextFile(job.contextRoot, item.file);
      roles[key] = { name: item.name, contents, selected: parseRole(item, contents) };
      add(`${label}:${key}`, contents);
    }
    return roles;
  }
  const roles: ContextSnapshot['roles'] = await snapshotRoles(project.roles, 'role');
  if (project.roles.claude) roles.claude = await snapshotRoles(project.roles.claude, 'role:claude');
  await assertCurrentProject(job);
  add('configuration', await readFile(job.configFile)); add('instructions', instructions); add('routing', routing); add('image', imageId); add('job', JSON.stringify(job));
  return { fingerprint: hash.digest('hex'), imageId, roles, instructions, routing };
}
export async function fingerprint(job: Job) { return (await contextSnapshot(job)).fingerprint; }
export function completionCommit(stdout: string, branch: string) {
  const fields = (stdout.trim().split('\n').at(-1) ?? '').split(' ');
  return fields.length === 3 && fields[0] === 'AFK_READY_FOR_HUMAN' && fields[1] === branch && /^[a-f0-9]{40}$/.test(fields[2]) ? fields[2] : undefined;
}
function workspacePath(job: Job, directory: string) {
  return join(directory, 'workspaces', `${job.id}-${job.spec}`);
}
async function fileDigest(path: string) {
  const item = await lstat(path);
  const hash = createHash('sha256');
  if (item.isSymbolicLink()) return 'link:' + hash.update(await readlink(path)).digest('hex');
  if (!item.isFile()) throw new RecoveryError(`Cannot checkpoint non-file evidence at ${path}.`);
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest('hex');
}
async function diffDigest(path: string, ...args: string[]) {
  const child = spawn('git', ['diff', '--binary', '--no-ext-diff', '--no-textconv', ...args], { cwd: path, stdio: ['ignore', 'pipe', 'ignore'], signal: AbortSignal.timeout(30000) });
  const hash = createHash('sha256');
  const [[code]] = await Promise.all([
    once(child, 'close'),
    (async () => { for await (const chunk of child.stdout) hash.update(chunk); })(),
  ]);
  if (code !== 0) throw new RecoveryError(`Could not checkpoint the Git diff at ${path}; inspect the worktree.`);
  return hash.digest('hex');
}
async function worktreeDigest(path: string) {
  const [staged, unstaged, untracked] = await Promise.all([
    diffDigest(path, '--cached'),
    diffDigest(path),
    host('git', ['-C', path, 'ls-files', '--others', '--exclude-standard', '-z']),
  ]);
  const files = [];
  for (const name of untracked.split('\0').filter(Boolean)) files.push([name, await fileDigest(join(path, name))]);
  return createHash('sha256').update(JSON.stringify([staged, unstaged, files])).digest('hex');
}
async function registeredWorktrees() {
  const list = await host('git', ['worktree', 'list', '--porcelain', '-z']);
  return list.split('\0\0').filter(entry => entry.startsWith('worktree ')).map(entry => {
    const [location, head, ...fields] = entry.split('\0');
    return { path: location.slice('worktree '.length), head: head.slice('HEAD '.length),
      branch: fields.find(field => field.startsWith('branch '))?.slice('branch '.length) ?? null,
      missing: fields.some(field => field.startsWith('prunable')) };
  });
}
async function closeWorktree(path: string) {
  try {
    const dirty = await host('git', ['-C', path, 'status', '--porcelain', '--untracked-files=all']);
    if (dirty) return { preservedWorktreePath: path };
    // Git must check cleanliness again before removal. The SDK's close uses --force.
    await host('git', ['worktree', 'remove', path]);
    return {};
  } catch (error) {
    throw new RecoveryError(`Cannot safely close integration worktree at ${path}; inspect its Git status and preserve its changes.`, { cause: error });
  }
}
function assertWorkerScope(worktrees: Awaited<ReturnType<typeof registeredWorktrees>>, workersDirectory: string, before: Set<string>, preservedWorktreePath: string | null) {
  const outside = worktrees.find(({ path }) => !path.startsWith(workersDirectory) && !before.has(path) && path !== preservedWorktreePath);
  if (outside) throw new RecoveryError(`This attempt registered a worktree outside its durable worker directory at ${outside.path}. Inspect its branch and evidence.`);
}
async function durableWork(job: Job, directory: string, preservedWorktreePath: string | null, before?: Set<string>) {
  const workspace = workspacePath(job, directory);
  const workersDirectory = join(workspace, 'workers') + sep;
  const evidence = join(workspace, 'evidence');
  const artifacts = [];
  for (const item of await readdir(evidence, { recursive: true, withFileTypes: true })) {
    if (item.isDirectory()) continue;
    const path = join(item.parentPath, item.name);
    if (!item.isFile()) throw new RecoveryError(`Save checkpoint evidence as a regular file at ${path}.`);
    artifacts.push([relative(evidence, path), await fileDigest(path)]);
  }
  const worktrees = await registeredWorktrees();
  if (before) assertWorkerScope(worktrees, workersDirectory, before, preservedWorktreePath);
  const workers = [];
  for (const { path, head, branch, missing } of worktrees) {
    if (path.startsWith(workersDirectory)) {
      if (missing) throw new RecoveryError(`Registered worktree is missing at ${path}; inspect its branch and evidence before continuing.`);
      workers.push({ path, head, branch, digest: await worktreeDigest(path) });
    }
  }
  const head = await host('git', ['rev-parse', 'refs/heads/' + job.branch]);
  if (preservedWorktreePath !== null && !worktrees.some(entry => entry.path === preservedWorktreePath && entry.branch === 'refs/heads/' + job.branch && entry.head === head && !entry.missing)) throw new RecoveryError('The retained integration worktree does not identify the approved branch and revision; inspect it before continuing.');
  const integration = preservedWorktreePath === null ? null : await worktreeDigest(preservedWorktreePath);
  return { head, integration, workers, artifacts: artifacts.sort() };
}
export async function recoveryCheckpoint(job: Job, directory: string, attempt: string) {
  try {
    const checkpoint = JSON.parse(await readFile(join(directory, 'checkpoint.json'), 'utf8'));
    if ((checkpoint.provider !== undefined && checkpoint.provider !== 'codex') || checkpoint.attempt !== attempt || !isDeepStrictEqual(checkpoint.job, job) || !Number.isFinite(Date.parse(checkpoint.closedAt))) throw new Error('Checkpoint does not match the stopped attempt and approved job.');
    const { sessionId, sessionFilePath, preservedWorktreePath } = checkpoint;
    if (typeof sessionId !== 'string' || !/^[a-zA-Z0-9-]+$/.test(sessionId) || typeof sessionFilePath !== 'string' || !basename(sessionFilePath).endsWith(`-${sessionId}.jsonl`)) throw new Error('A captured session matching the stopped attempt is missing.');
    const sessions = await realpath(join(directory, 'sessions'));
    const session = await realpath(sessionFilePath);
    const matches = (await readdir(sessions, { recursive: true, withFileTypes: true })).filter(item => item.name.startsWith('rollout-') && item.name.endsWith(`-${sessionId}.jsonl`));
    if (matches.length !== 1 || !matches[0].isFile() || join(matches[0].parentPath, matches[0].name) !== session) throw new Error('Captured session is missing or ambiguous in the private session store.');
    const transcript = await readFile(sessionFilePath, 'utf8');
    if (JSON.parse(transcript.split('\n', 1)[0]).payload?.id !== sessionId) throw new Error('Captured session identity does not match the checkpoint.');
    if (createHash('sha256').update(transcript).digest('hex') !== checkpoint.sessionDigest) throw new Error('Captured session changed after the checkpoint.');
    if (preservedWorktreePath !== null && (typeof preservedWorktreePath !== 'string' || !(await realpath(preservedWorktreePath)).startsWith(await realpath(join(repoRoot, '.sandcastle', 'worktrees')) + sep))) throw new Error('Preserved integration worktree is missing or outside the managed worktrees.');
    if (!isDeepStrictEqual(checkpoint.work, await durableWork(job, directory, preservedWorktreePath))) throw new Error('Saved branch, worktree or evidence changed after the checkpoint.');
    return { sessionId: sessionId as string, preservedWorktreePath: preservedWorktreePath as string | null, work: checkpoint.work as Awaited<ReturnType<typeof durableWork>> };
  } catch (error) {
    throw new RecoveryError(`Recovery checkpoint requires inspection: ${(error as Error).message}`, { cause: error });
  }
}
async function open(job: Job, directory: string, branch: string, snapshot: ContextSnapshot, roles: SnapshotRoles, failSetup = false, recovery?: Awaited<ReturnType<typeof recoveryCheckpoint>>) {
  const selectedProvider = roles.implementer.selected.provider;
  if (process.platform === 'win32') throw new Error('Run Sandcastle inside WSL2; native Windows drive-letter mounts are incompatible with this pinned SDK.');
  const remote = await host('git', ['remote', 'get-url', 'origin']);
  const repository = /^(?:https:\/\/github\.com\/|git@github\.com:)([^/]+\/[^/]+?)(?:\.git)?$/.exec(remote)?.[1];
  if (repository?.toLowerCase() !== job.repository.toLowerCase()) throw new Error('Configured GitHub repository does not match this checkout origin.');
  await host('git', ['check-ref-format', '--branch', job.branch]);
  const auth = selectedProvider === 'codex'
    ? join(process.env.AFK_HOST_CODEX_HOME ?? process.env.STREETFLUX_HOST_CODEX_HOME ?? join(homedir(), '.codex'), 'auth.json')
    : null;
  if (auth) await access(auth);
  const claudeToken = selectedProvider === 'claude' ? process.env.AFK_HOST_CLAUDE_OAUTH_TOKEN : undefined;
  if (selectedProvider === 'claude' && !claudeToken) throw new Error('Claude subscription token is not configured (set AFK_HOST_CLAUDE_OAUTH_TOKEN on the host).');
  const context = await mkdtemp(join(directory, `context-${job.id}-`));
  const workspace = workspacePath(job, directory);
  await mkdir(join(workspace, 'evidence'), { recursive: true, mode: 0o700 });
  for (const key of roleKinds) {
    const { name, contents } = roles[key];
    await writeFile(join(context, `${name}.toml`), contents);
  }
  await writeFile(join(context, 'model-routing.md'), snapshot.routing);
  await writeFile(join(context, 'project-instructions.md'), snapshot.instructions);
  const token = await host(ghBinary, ['auth', 'token']);
  if (!token) throw new Error('GitHub authentication is unavailable.');
  await noActiveSandbox(job, undefined, snapshot.imageId);
  const worktree = await createWorktree({ branchStrategy: { type: 'branch', branch, baseBranch: job.base }, cwd: repoRoot });
  try {
    await host('git', ['-C', worktree.worktreePath, 'merge-base', '--is-ancestor', job.base, 'HEAD']);
  } catch (error) { await closeWorktree(worktree.worktreePath); throw new Error('Work branch does not preserve the approved base.', { cause: error }); }
  if (recovery && ((recovery.preservedWorktreePath && worktree.worktreePath !== recovery.preservedWorktreePath) ||
    (await host('git', ['-C', worktree.worktreePath, 'rev-parse', 'HEAD'])) !== recovery.work.head)) {
    throw new RecoveryError('Opened integration worktree does not match the checkpoint; inspect the saved branch before continuing.');
  }
  let sandbox: Sandbox;
  try { sandbox = await worktree.createSandbox({
    sandbox: docker({ imageName: snapshot.imageId, containerUid: 1000, containerGid: 1000,
      mounts: [...(auth ? [{ hostPath: auth, sandboxPath: '/home/agent/host-auth.json', readonly: true }] : []), { hostPath: context, sandboxPath: '/home/agent/afk-context', readonly: true }, { hostPath: workspace, sandboxPath: workspace }],
      env: { GH_TOKEN: token, OPENAI_API_KEY: '', OPENAI_KEY: '', AFK_WORKSPACE: workspace,
        ...(selectedProvider === 'claude' ? { ANTHROPIC_API_KEY: '', ANTHROPIC_AUTH_TOKEN: '', CLAUDE_CODE_OAUTH_TOKEN: claudeToken } : {}) }, cpus: 6, memory: '8g', pidsLimit: 1024 }),
    hooks: { sandbox: { onSandboxReady: [
      { command: selectedProvider === 'claude' ? 'test -w "$AFK_WORKSPACE/evidence"' : 'test -w "$AFK_WORKSPACE/evidence" && mkdir -p "$HOME/.codex/agents" && install -m 600 /home/agent/host-auth.json "$HOME/.codex/auth.json" && cp /home/agent/afk-context/*.toml "$HOME/.codex/agents/" && printf "%s\\n" "For authorised task routing, read /home/agent/afk-context/model-routing.md. Read /home/agent/afk-context/project-instructions.md. Follow project AGENTS.md and unchanged upstream skills. Human acceptance before main merge is required. Put subordinate worktrees under $AFK_WORKSPACE and save verification and review evidence in $AFK_WORKSPACE/evidence." > "$HOME/.codex/AGENTS.md"' + (failSetup ? ' && false' : '') },
    ] } },
  }); } catch (error) { await noActiveSandbox(job, undefined, snapshot.imageId); await closeWorktree(worktree.worktreePath); throw error; }
  const closeSandbox = sandbox.close.bind(sandbox);
  sandbox.close = async () => {
    let failure: unknown;
    try { await closeSandbox(); } catch (error) { failure = error; }
    await noActiveSandbox(job, sandbox.sandboxId, snapshot.imageId);
    if (failure) throw failure;
    return closeWorktree(worktree.worktreePath);
  };
  await writeFile(join(directory, 'active-sandbox.json'), JSON.stringify({ id: sandbox.sandboxId, branch, worktreePath: sandbox.worktreePath, ownerPid: process.pid }, null, 2), { mode: 0o600 });
  return sandbox;
}
async function checked(sandbox: Sandbox, directory: string, name: string, command: string, timeoutMs = 180000) {
  const result = await sandbox.exec(`timeout ${Math.ceil(timeoutMs / 1000)}s sh -lc ${quote(command)}`);
  await writeFile(join(directory, `${name}.log`), result.stdout + '\n' + result.stderr);
  if (result.exitCode !== 0) throw new Error(`Sandbox check failed: ${name}; inspect its private log.`);
  return result.stdout + '\n' + result.stderr;
}
async function verifyCandidate(sandbox: Sandbox, directory: string, job: Job, commit: string, signal: AbortSignal, prefix: string) {
  const before = await checked(sandbox, directory, `${prefix}-commit-before`, 'git rev-parse HEAD');
  if (before.trim() !== commit) throw new Error('Candidate does not identify the actual revision.');
  const dirtyBefore = await checked(sandbox, directory, `${prefix}-worktree-before`, 'git status --porcelain');
  if (dirtyBefore.trim()) throw new Error('Candidate has uncommitted changes before verification.');
  for (const check of job.verification.checks) {
    signal.throwIfAborted();
    await checked(sandbox, directory, `${prefix}-check-${check.name}`, check.command, check.timeoutSeconds * 1000);
  }
  signal.throwIfAborted();
  const after = await checked(sandbox, directory, `${prefix}-commit-after`, 'git rev-parse HEAD');
  const dirty = await checked(sandbox, directory, `${prefix}-worktree`, 'git status --porcelain');
  if (after.trim() !== commit || dirty.trim()) throw new Error('Verification changed the candidate revision or left uncommitted changes; inspect the worktree.');
}
export function provider(
  selected: Role,
  directory: string,
  onSession?: (id: string) => void,
  factories = { codex, claudeCode },
  invocation?: ClaudeInvocation,
  agents?: ClaudeAgents,
) {
  if (selected.provider === 'claude') {
    // This sandbox's trust boundary is the Docker container itself, not per-call approval -
    // there is no human present to answer a permission prompt in this non-interactive run, so
    // 'default' silently denies every write/exec and the agent can never finish. Codex already
    // runs fully trusted inside the same container; match that here.
    const upstream = factories.claudeCode(selected.model, { effort: selected.effort, permissionMode: 'bypassPermissions', captureSessions: false });
    return { ...upstream,
      buildPrintCommand(options: Parameters<typeof upstream.buildPrintCommand>[0]) {
        if (!invocation) throw new Error('Claude invocation requires the budget guard.');
        if (options.resumeSession !== undefined || options.forkSession) throw new Error('Claude budget requires a fresh session.');
        const built = upstream.buildPrintCommand(options);
        const command = agents ? `${built.command} --agents ${quote(JSON.stringify(agents))}` : built.command;
        invocation.start();
        return { ...built, command };
      },
      buildInteractiveArgs() {
        throw new Error('Claude budget requires a fresh print-mode invocation.');
      },
      parseStreamLine(line: string) {
        invocation?.observe(line);
        const events = upstream.parseStreamLine(line);
        for (const event of events) if (event.type === 'session_id') onSession?.(event.sessionId);
        return events;
      },
    };
  }
  const upstream = factories.codex(selected.model, { effort: selected.effort, approvalsReviewer: 'auto_review', sessionStorage: { hostSessionsDir: join(directory, 'sessions') } });
  return { ...upstream, parseStreamLine(line: string) {
    const events = upstream.parseStreamLine(line);
    for (const event of events) if (event.type === 'session_id') onSession?.(event.sessionId);
    return events;
  }, buildPrintCommand(options: Parameters<typeof upstream.buildPrintCommand>[0]) {
    const built = upstream.buildPrintCommand(options);
    // Sandcastle 0.14.1 puts the global -a flag after `exec`, rejected by Codex 0.172.
    // Config overrides work for exec and resume while retaining the same approval policy.
    if (!built.command.includes(' -a on-request -s danger-full-access')) throw new Error('Pinned Codex command changed; recheck approval compatibility.');
    return { ...built, command: built.command.replace(' -a on-request -s danger-full-access', ` -c 'approval_policy="on-request"' -c 'sandbox_mode="danger-full-access"'`) };
  } };
}
export function runWithProvider(
  sandbox: Pick<Sandbox, 'run'>,
  selected: Role,
  directory: string,
  options: Omit<Parameters<Sandbox['run']>[0], 'agent'>,
  onSession?: (id: string) => void,
  claudeBudget?: ClaudeBudget,
  claude?: { agents: ClaudeAgents; onStart: () => void },
) {
  if (selected.provider === 'codex') return sandbox.run({ ...options, agent: provider(selected, directory, onSession) });
  return meterClaudeInvocation(directory, claudeBudget, invocation => {
    if (options.resumeSession !== undefined || (options.maxIterations ?? 1) !== 1) {
      throw new Error('Claude budget requires one fresh print-mode invocation.');
    }
    options.signal?.throwIfAborted();
    const observedInvocation = { ...invocation, start() { invocation.start(); claude?.onStart(); } };
    return sandbox.run({ ...options, agent: provider(selected, directory, onSession, undefined, observedInvocation, claude?.agents) });
  });
}
async function captureInterrupted(sandbox: Sandbox, directory: string, id: string) {
  if (!/^[a-zA-Z0-9-]+$/.test(id)) throw new Error('Invalid captured session identity.');
  const sandboxSessions = '/home/agent/.codex/sessions/';
  const found = await sandbox.exec(`find "$HOME/.codex/sessions" -type f -name ${quote(`rollout-*-${id}.jsonl`)} -print -quit`);
  const source = found.stdout.trim();
  const relative = source.slice(sandboxSessions.length);
  if (found.exitCode || !source.startsWith(sandboxSessions) || !/^\d{4}\/\d{2}\/\d{2}\/rollout-[A-Za-z0-9-]+\.jsonl$/.test(relative)) throw new Error('Interrupted conversation is unavailable; inspect the preserved work and session store.');
  const content = await sandbox.exec(`cat ${quote(source)}`);
  if (content.exitCode) throw new Error('Cannot read interrupted conversation.');
  const cwd = (await sandbox.exec('pwd')).stdout.trim();
  const target = join(directory, 'sessions', relative);
  await mkdir(dirname(target), { recursive: true, mode: 0o700 });
  await writeFile(target, transferCodexSession(content.stdout, cwd, repoRoot), { mode: 0o600 });
  return target;
}
async function enoughQuota(reservePercent: number) {
  // --spend-reserve passes reservePercent=0 to explicitly authorise spending the five-hour
  // reserve too; mirror that same override onto the weekly reserve rather than leaving it fixed.
  const decision = assess(await readQuota(), reservePercent, reservePercent === 0 ? 0 : undefined);
  if (!decision.eligible) throw new Error(`Probe cannot spend subscription quota: ${decision.reason}`);
}
async function requireClaudeBudget(directory: string, cap: ClaudeBudget | undefined) {
  const budget = await readClaudeBudget(directory, cap);
  if (!budget.eligible) throw new Error(`Claude probe cannot spend Claude budget: ${budget.reason}`);
}

// Bounded compatibility probe for the Claude handoff path: a real subscription-auth check plus one
// native-subagent exercise through all three configured roles, verified only from evidence the sandbox
// actually produced (a completion marker and a coordinator-authored report file), never hand-filled.
async function probeClaude(job: Job, directory: string, signal: AbortSignal, snapshot: ContextSnapshot): Promise<{ subscription: true; models: true; standardsReview: true; specReview: true }> {
  const roles = snapshot.roles.claude;
  if (!roles) throw new Error('Claude probe requires roles.claude to be configured.');
  await requireClaudeBudget(directory, job.claudeBudget);
  const selected = roles.implementer.selected;
  const branch = `afk/probe-claude-${Date.now()}`;
  const evidenceFile = 'afk-claude-review-evidence.json';
  const sandbox = await open(job, directory, branch, snapshot, roles);
  try {
    await requireSubscription(sandbox, selected);
    signal.throwIfAborted();
    await requireClaudeBudget(directory, job.claudeBudget);
    const result = await runWithProvider(sandbox, selected, directory, {
      maxIterations: 1, signal,
      logging: { type: 'file', path: join(directory, 'claude-skill-review.log') },
      prompt: `This is a sandbox compatibility probe, not application implementation. Use the native Claude Code subagent ${roles.explorer.name} to read AGENTS.md and report one real observation, demonstrating the explorer role is usable. Delegate the Standards review to a fresh ${roles.reviewer.name} subagent. Delegate the Spec review to a fresh ${roles.reviewer.name} subagent. Use the configured model and effort for each assignment. The independent specification is: this checkout's current HEAD must remain unchanged; this is a read-only compatibility probe, and the sole permitted file write is the probe report below. Only you, the coordinator, may write the probe report at the relative path ${evidenceFile}. Write JSON {"explorer":{"report":"ACTUAL OBSERVATION"},"standards":{"report":"ACTUAL REPORT"},"spec":{"report":"ACTUAL REPORT"}} populated from the returned reports; report any real findings honestly. Do not otherwise edit files, commit, publish or close issues. Once all three reports return, include AFK_CLAUDE_SKILLS_OK.`,
    }, undefined, job.claudeBudget, { agents: claudeAgents(roles), onStart: () => {} });
    if (!result.stdout.includes('AFK_CLAUDE_SKILLS_OK')) throw new Error('The Claude upstream review probe did not finish.');
    signal.throwIfAborted();
    const dirty = (await checked(sandbox, directory, 'claude-probe-worktree', 'git status --porcelain')).trim().split('\n').filter(Boolean);
    if (dirty.some(line => !line.endsWith(evidenceFile))) throw new Error('Claude probe left unexpected changes; inspect the worktree.');
    const reports = JSON.parse(await checked(sandbox, directory, 'claude-review-reports', `cat ${quote(evidenceFile)}`));
    for (const axis of ['explorer', 'standards', 'spec']) {
      if (typeof reports[axis]?.report !== 'string' || reports[axis].report.trim().length < 20) throw new Error(`Claude probe is missing a real ${axis} report.`);
    }
    return { subscription: true, models: true, standardsReview: true, specReview: true };
  } finally { await sandbox.close(); }
}

export async function probe(job: Job, directory: string, signal: AbortSignal, reservePercent = 15, withClaude = false): Promise<Receipt> {
  await enoughQuota(reservePercent); await mkdir(directory, { recursive: true });
  const snapshot = await contextSnapshot(job); const before = snapshot.fingerprint;
  const branch = `afk/probe-${Date.now()}`;
  const checks: Record<string, unknown> = {};
  const selected = snapshot.roles.implementer.selected;
  let sandbox = await open(job, directory, branch, snapshot, snapshot.roles);
  let closed = false;
  try {
    const auth = await checked(sandbox, directory, 'auth', 'codex login status');
    if (!/ChatGPT/i.test(auth)) throw new Error('Sandbox did not confirm ChatGPT subscription authentication.');
    checks.subscription = true;
    await checked(sandbox, directory, 'github', `gh api repos/${job.repository} --jq .full_name`);
    checks.github = true;
    const instructions = await checked(sandbox, directory, 'project-instructions', 'cat /home/agent/afk-context/project-instructions.md');
    if (instructions.trim() !== snapshot.instructions.trim()) throw new Error('Configured project instructions did not reach the sandbox.');
    checks.projectInstructions = true;
    const discovery = await checked(sandbox, directory, 'discovery', "codex debug prompt-input 'Report runtime capabilities.'");
    if (!roleKinds.every(key => discovery.includes(snapshot.roles[key].name)) || !discovery.includes('mattpocock-skills')) throw new Error('Project roles or upstream plugin were not discovered.');
    checks.discovery = true;
    const skillRoot = '/home/agent/.codex/plugins/cache/mattpocock/mattpocock-skills/1.3.2/skills/engineering';
    for (const name of ['implement', 'implement-spec', 'tdd', 'code-review']) {
      const contents = await checked(sandbox, directory, `skill-${name}`, `cat ${quote(`${skillRoot}/${name}/SKILL.md`)}`);
      if (!contents.includes(`name: ${name}`)) throw new Error(`Installed upstream skill is missing: ${name}`);
    }
    checks.upstreamSkillFiles = ['implement', 'implement-spec', 'tdd', 'code-review'];
    await checked(sandbox, directory, 'install', job.verification.install.command, job.verification.install.timeoutSeconds * 1000);
    await checked(sandbox, directory, 'fixture-write', 'printf "AFK_PROBE_OK\\n" > afk-capability-fixture.txt');
    await checked(sandbox, directory, 'fixture-stage', 'git add -- afk-capability-fixture.txt');
    await checked(sandbox, directory, 'fixture-commit', 'git -c user.name="StreetFlux sandbox probe" -c user.email="afk-probe@localhost" commit -m "AFK capability fixture only"');
    const fixtureCommit = (await checked(sandbox, directory, 'fixture-revision', 'git rev-parse HEAD')).trim();
    await verifyCandidate(sandbox, directory, job, fixtureCommit, signal, 'probe-candidate');
    checks.projectVerification = true;
    await enoughQuota(reservePercent);
    signal.throwIfAborted();
    const review = await sandbox.run({ agent: provider(selected, directory), signal, maxIterations: 1, logging: { type: 'file', path: join(directory, 'skill-review.log') },
      prompt: `This is a sandbox compatibility probe, not application implementation. Read ${skillRoot}/implement-spec/SKILL.md to confirm the installed dispatch workflow, without progressing application tickets. Use the installed $mattpocock-skills:code-review skill at ${skillRoot}/code-review/SKILL.md for git diff ${job.base}...HEAD. The independent specification is: the sole new fixture file afk-capability-fixture.txt contains AFK_PROBE_OK followed by a newline; application files are unchanged. Read project AGENTS.md. Follow the upstream two-axis review, spawning exactly two fresh ${job.roles.reviewer.name} agents with fork_turns none, task_name standards and spec respectively, one axis each, read-only. Follow /home/agent/afk-context/model-routing.md. Wait for both actual final reports, then call collaboration.list_agents to evidence that both completed. Only you, the coordinator, may write the probe report at the absolute path /home/agent/workspace/afk-review-evidence.json in the integration worktree. This probe fixture belongs there. Write JSON {"standards":{"findings":[],"report":"ACTUAL REPORT"},"spec":{"findings":[],"report":"ACTUAL REPORT"}} populated from the returned reports; report any real findings honestly. Do not otherwise edit files, commit, publish or close issues. Once both reports return, include AFK_SKILLS_OK.` });
    if (!review.stdout.includes('AFK_SKILLS_OK')) throw new Error('The upstream review probe did not finish.');
    const session = review.iterations.at(-1);
    if (!session?.sessionId || !session.sessionFilePath) throw new Error('Sandcastle did not capture a resumable session.');
    const transcript = await readFile(session.sessionFilePath, 'utf8');
    const payloads = transcript.split('\n').filter(Boolean).map(line => JSON.parse(line).payload).filter(Boolean);
    const spawns = payloads.filter(payload => payload.type === 'function_call' && /spawn_agent$/.test(payload.name ?? '')).map(payload => JSON.parse(payload.arguments));
    if (spawns.length !== 2 || !['standards', 'spec'].every(axis => spawns.some(call => call.task_name === axis && call.agent_type === job.roles.reviewer.name && call.fork_turns === 'none'))) throw new Error('Two fresh routed review axes were not evidenced in the captured session.');
    const lists = payloads.filter(payload => payload.type === 'function_call' && payload.name === 'list_agents');
    const outputs = lists.map(call => payloads.find(payload => payload.type === 'function_call_output' && payload.call_id === call.call_id)?.output ?? '');
    const tables = outputs.map(output => JSON.parse(output).agents ?? []);
    const completed: Record<string, string> = {};
    for (const axis of ['standards', 'spec']) {
      const entry = tables.flat().find(entry => entry.agent_name?.endsWith(`/${axis}`) && typeof entry.agent_status?.completed === 'string');
      if (!entry || entry.agent_status.completed.length < 20) throw new Error(`Completed ${axis} review was not evidenced in the captured agent table.`);
      completed[axis] = entry.agent_status.completed;
    }
    const reports = JSON.parse(await checked(sandbox, directory, 'review-reports', 'cat afk-review-evidence.json'));
    for (const axis of ['standards', 'spec']) if (!Array.isArray(reports[axis]?.findings) || reports[axis].findings.length || typeof reports[axis].report !== 'string' || reports[axis].report.replace(/\s+/g, ' ').trim() !== completed[axis].replace(/\s+/g, ' ').trim()) throw new Error(`Fixture review has missing reports or unresolved ${axis} findings.`);
    checks.freshReviewCalls = spawns.length;
    await checked(sandbox, directory, 'checkpoint', 'printf "AFK_CHECKPOINT\\n" > afk-interruption-checkpoint.txt');
    const cancellation = new AbortController(); const timer = setTimeout(() => cancellation.abort(new Error('intentional-probe-interruption')), 5000);
    let interruptedSession: string | undefined;
    let interrupted = false;
    try { await sandbox.run({ agent: provider(selected, directory, id => { interruptedSession = id; }), prompt: 'Run sleep 30, then report probe finished. Do not change any files.', maxIterations: 1, signal: AbortSignal.any([signal, cancellation.signal]), logging: { type: 'file', path: join(directory, 'interruption.log') } }); }
    catch { interrupted = cancellation.signal.aborted; }
    finally { clearTimeout(timer); }
    if (!interrupted) throw new Error('The interruption probe did not stop as expected.');
    signal.throwIfAborted();
    let recoveredSession = session.sessionId;
    if (interruptedSession) {
      try { await captureInterrupted(sandbox, directory, interruptedSession); recoveredSession = interruptedSession; }
      catch { checks.interruptionCapture = 'unavailable; using last captured session'; }
    }
    const firstClose = await sandbox.close(); closed = true;
    checks.interruptedWorktree = firstClose.preservedWorktreePath;
    if (!firstClose.preservedWorktreePath) throw new Error('Interrupted worktree was not preserved.');
    let setupFailed = false;
    try { const unexpected = await open(job, directory, branch, snapshot, snapshot.roles, true); await unexpected.close(); }
    catch { setupFailed = true; }
    if (!setupFailed || (await readFile(join(firstClose.preservedWorktreePath, 'afk-interruption-checkpoint.txt'), 'utf8')).trim() !== 'AFK_CHECKPOINT') throw new Error('A failed sandbox restart lost preserved work.');
    checks.failedSetupPreservesWork = true;
    sandbox = await open(job, directory, branch, snapshot, snapshot.roles); closed = false;
    await checked(sandbox, directory, 'auth-second-container', 'codex login status');
    const checkpoint = await checked(sandbox, directory, 'checkpoint-after-reopen', 'cat afk-interruption-checkpoint.txt');
    if (checkpoint.trim() !== 'AFK_CHECKPOINT') throw new Error('Interrupted work was lost.');
    await enoughQuota(reservePercent);
    const resumed = await sandbox.run({ agent: provider(selected, directory), signal, resumeSession: recoveredSession, maxIterations: 1, logging: { type: 'file', path: join(directory, 'resume.log') }, prompt: 'This is the continuation of the compatibility probe. Read afk-interruption-checkpoint.txt. If it contains AFK_CHECKPOINT, report AFK_RESUME_OK. Do not edit files or run reviews again.' });
    if (!resumed.stdout.includes('AFK_RESUME_OK')) throw new Error('Captured-session resumption was not demonstrated.');
    checks.recovery = recoveredSession === interruptedSession ? 'interrupted-session-plus-preserved-worktree' : 'last-captured-session-plus-preserved-worktree';
    await sandbox.close(); closed = true;
    signal.throwIfAborted();
    if (withClaude) checks.claude = await probeClaude(job, directory, signal, snapshot);
    const after = await fingerprint(job);
    if (before !== after) throw new Error('Harness configuration changed during the probe.');
    const receipt: Receipt = { ready: true, fingerprint: after, checkedAt: new Date().toISOString(), branch, sessionId: session.sessionId, checks };
    signal.throwIfAborted();
    await writeFile(join(directory, 'readiness.json'), JSON.stringify(receipt, null, 2));
    return receipt;
  } finally { if (!closed) await sandbox.close(); }
}

async function requireSubscription(sandbox: Sandbox, selected: Role) {
  if (selected.provider === 'claude') {
    const auth = await sandbox.exec('claude auth status');
    let status;
    try { status = JSON.parse(auth.stdout); } catch { /* Unreadable status cannot authorise dispatch. */ }
    // The sandbox authenticates non-interactively via CLAUDE_CODE_OAUTH_TOKEN, which
    // 'claude auth status' reports as authMethod 'oauth_token', not the browser-login
    // 'claude.ai'; both are subscription logins, never an API key (cleared above).
    if (auth.exitCode === 0 && status?.loggedIn === true && (status.authMethod === 'claude.ai' || status.authMethod === 'oauth_token')) return;
    throw new Error('Claude subscription authentication is not available in the sandbox.');
  }
  const auth = await sandbox.exec('codex login status');
  if (auth.exitCode !== 0 || !/ChatGPT/i.test(auth.stdout + auth.stderr)) throw new Error('Subscription authentication is not available in the sandbox.');
}

function claudeAgents(roles: SnapshotRoles): ClaudeAgents {
  const assignments = {
    explorer: 'Investigate the specific code or evidence in the assignment. Work read-only.',
    implementer: 'Implement the assigned approved ticket in its isolated worktree using the unchanged upstream implementation and TDD skills.',
    reviewer: 'Independently review the assigned revision for the single requested axis using the unchanged upstream code-review skill. Work read-only and report that axis.',
  };
  return Object.fromEntries(roleKinds.map(kind => {
    const { name, selected: { model, effort } } = roles[kind];
    const description = assignments[kind];
    return [name, { model, effort, description, prompt: `${description} Follow project AGENTS.md and read /home/agent/afk-context/project-instructions.md.` }];
  }));
}

export async function runJob(job: Job, directory: string, signal: AbortSignal, snapshot: ContextSnapshot, attempt: string, roles: SnapshotRoles, recovery: Awaited<ReturnType<typeof recoveryCheckpoint>> | undefined, onClaudeStart: () => void) {
  const selected = roles.implementer.selected;
  let claudeStarted = false;
  const claude = selected.provider === 'claude' ? {
    agents: claudeAgents(roles),
    onStart() { claudeStarted = true; onClaudeStart(); },
  } : undefined;
  const claudeRouting = claude
    ? ` Use the native Claude Code subagent ${roles.explorer.name} for bounded exploration and ${roles.implementer.name} for ticket implementation. Delegate the Standards review to a fresh ${roles.reviewer.name} subagent. Delegate the Spec review to a fresh ${roles.reviewer.name} subagent. Use the configured model and effort for each assignment.`
    : '';
  const before = new Set((await registeredWorktrees()).map(entry => entry.path));
  const sandbox = await open(job, directory, job.branch, snapshot, roles, false, recovery);
  let observedSession: string | undefined;
  let capturedSession: string | undefined;
  let result: Awaited<ReturnType<Sandbox['run']>>;
  let verifiedCommit: string | undefined;
  let deliveryCommit: string | undefined;
  try {
    signal.throwIfAborted();
    if (selected.provider === 'codex') await requireSubscription(sandbox, selected);
    await checked(sandbox, directory, 'job-install', job.verification.install.command, job.verification.install.timeoutSeconds * 1000);
    signal.throwIfAborted();
    if (selected.provider === 'claude') await requireSubscription(sandbox, selected);
    signal.throwIfAborted();
    result = await runWithProvider(sandbox, selected, directory, { maxIterations: 1, signal, ...(recovery && selected.provider === 'codex' ? { resumeSession: recovery.sessionId } : {}), logging: { type: 'file', path: join(directory, `job-${Date.now()}.log`) },
      prompt: `Use the installed $mattpocock-skills:implement-spec to implement only https://github.com/${job.repository}/issues/${job.spec} and its approved tickets ${job.tickets.map(number => `#${number}`).join(", ")}. Preserve existing approved work at ${job.base}; do not repeat completed tickets or reset preserved changes. Continue the dependency frontier using GitHub native dependencies. Follow project AGENTS.md and /home/agent/afk-context/model-routing.md, unchanged upstream TDD and fresh independent Standards/Spec review.${claudeRouting} The project verification commands are ${JSON.stringify(job.verification.checks)}. Run relevant checks during implementation; the controller will also run these configured checks on any final candidate before offering acceptance. Use ${job.branch} as the existing integration branch, with implementers in separate worktrees under "${workspacePath(job, directory)}/workers". Save durable verification and review evidence under "${workspacePath(job, directory)}/evidence". Pass these paths to every subordinate. On recovery, inspect existing worktree status, branch revisions and evidence before assigning work. Reuse intact worktrees and their branches; stop and report missing expected work or evidence. Return to the integration branch before finishing. Use experiment branches and local integration only. Read /home/agent/afk-context/project-instructions.md for project-specific constraints. Project configuration and instructions do not waive TDD, required independent reviews, explicit pauses, approved scope or human acceptance. No push, main changes, deployment, paid fallback or reset redemption. Stop for a consequential unresolved decision or once the scope is ready for human acceptance. End with the exact final line AFK_READY_FOR_HUMAN ${job.branch} FULL_40_CHARACTER_COMMIT_SHA only when the full approved scope has been verified and independently reviewed; otherwise explain the blocker. Completion wording alone is not human acceptance.` }, id => { observedSession = id; }, job.claudeBudget, claude);
    const session = result.iterations.at(-1);
    observedSession ??= session?.sessionId;
    if (selected.provider === 'codex') capturedSession = session?.sessionFilePath;
    const actualBranch = await sandbox.exec('git branch --show-current');
    if (actualBranch.exitCode !== 0 || actualBranch.stdout.trim() !== job.branch) throw new Error('Upstream returned on a different integration branch; inspect its preserved work before accepting.');
    const candidate = completionCommit(result.stdout, job.branch);
    if (candidate) {
      await verifyCandidate(sandbox, directory, job, candidate, signal, 'delivery');
      verifiedCommit = candidate;
    }
  } finally {
    if (selected.provider === 'codex' && observedSession && !capturedSession) {
      try { capturedSession = await captureInterrupted(sandbox, directory, observedSession); }
      catch { /* An incomplete checkpoint requires human inspection before dispatch. */ }
    }
    const closed = await sandbox.close();
    const preservedWorktreePath = closed.preservedWorktreePath ?? null;
    if (verifiedCommit && !preservedWorktreePath && !signal.aborted) {
      const head = await host('git', ['rev-parse', 'refs/heads/' + job.branch]).catch(() => undefined);
      if (head === verifiedCommit) {
        assertWorkerScope(await registeredWorktrees(), join(workspacePath(job, directory), 'workers') + sep, before, null);
        deliveryCommit = verifiedCommit;
      }
    }
    // Keep the verified Codex receipt until Claude has attempted to launch.
    if (!deliveryCommit && !(recovery && selected.provider === 'claude' && !claudeStarted)) {
      const work = await durableWork(job, directory, preservedWorktreePath, before);
      const sessionDigest = capturedSession ? await fileDigest(capturedSession) : null;
      const temporary = join(directory, `checkpoint-${attempt}.tmp`);
      await writeFile(temporary, JSON.stringify({ job, attempt, provider: selected.provider, work, sessionId: observedSession ?? null, sessionFilePath: capturedSession ?? null, sessionDigest, closedAt: new Date().toISOString(), preservedWorktreePath }, null, 2), { flag: 'wx', mode: 0o600 });
      await rename(temporary, join(directory, 'checkpoint.json'));
    }
  }
  if (!deliveryCommit) signal.throwIfAborted();
  return { ...result, deliveryCommit };
}
