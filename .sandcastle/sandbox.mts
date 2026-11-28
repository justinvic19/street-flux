import { createSandbox, codex, type Sandbox } from '@ai-hero/sandcastle';
import { docker } from '@ai-hero/sandcastle/sandboxes/docker';
import { parse } from 'smol-toml';
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assess, readQuota } from './quota.mts';
import type { Job } from './state.mts';

const exec = promisify(execFile);
export const repoRoot = fileURLToPath(new URL('../', import.meta.url));
export const quote = (value: string) => "'" + value.replaceAll("'", "'\\''") + "'";
const ghBinary = process.env.STREETFLUX_HOST_GH_BIN ?? 'gh';
const roles = ['streetflux_explorer', 'streetflux_implementer', 'streetflux_reviewer'] as const;
type Effort = 'low' | 'medium' | 'high' | 'xhigh' | 'max';
type Role = { model: string; effort: Effort };
export type Receipt = { ready: boolean; fingerprint: string; checkedAt: string; branch: string; checks: Record<string, unknown>; sessionId?: string; preservedWorktreePath?: string };

async function host(command: string, args: string[]) {
  return (await exec(command, args, { cwd: repoRoot, windowsHide: true, timeout: 30000, maxBuffer: 4 * 1024 * 1024 })).stdout.trim();
}
async function role(job: Job, name: typeof roles[number]): Promise<Role> {
  const document = parse(await readFile(join(job.contextRoot, '.codex/agents', `${name}.toml`), 'utf8'));
  const model = document.model; const effort = document.model_reasoning_effort;
  if (typeof model !== 'string' || !model.startsWith('gpt-') || !['low', 'medium', 'high', 'xhigh', 'max'].includes(String(effort))) throw new Error(`Unsupported hosted routing role: ${name}`);
  return { model, effort: effort as Effort };
}
export async function fingerprint(job: Job) {
  const hash = createHash('sha256');
  for (const name of ['main.mts', 'quota.mts', 'sandbox.mts', 'runner.mts', 'state.mts', 'Dockerfile', 'package-lock.json']) hash.update(await readFile(new URL(name, import.meta.url)));
  for (const name of roles) hash.update(await readFile(join(job.contextRoot, '.codex/agents', `${name}.toml`)));
  hash.update(await readFile(join(job.contextRoot, 'docs/agents/model-routing.md')));
  hash.update(await host('docker', ['image', 'inspect', '--format', '{{.Id}}', 'streetflux-afk:0.1']));
  return hash.update(JSON.stringify(job)).digest('hex');
}
export const implementationRole = (job: Job) => role(job, 'streetflux_implementer');
async function open(job: Job, directory: string, branch: string) {
  if (process.platform === 'win32') throw new Error('Run Sandcastle inside WSL2; native Windows drive-letter mounts are incompatible with this pinned SDK.');
  const auth = join(process.env.STREETFLUX_HOST_CODEX_HOME ?? join(homedir(), '.codex'), 'auth.json');
  await access(auth);
  const context = join(directory, 'context'); await mkdir(context, { recursive: true });
  for (const name of roles) await writeFile(join(context, `${name}.toml`), await readFile(join(job.contextRoot, '.codex/agents', `${name}.toml`)));
  await writeFile(join(context, 'model-routing.md'), await readFile(join(job.contextRoot, 'docs/agents/model-routing.md')));
  const token = await host(ghBinary, ['auth', 'token']);
  if (!token) throw new Error('GitHub authentication is unavailable.');
  const sandbox = await createSandbox({ branch, baseBranch: job.base, cwd: repoRoot,
    sandbox: docker({ imageName: 'streetflux-afk:0.1', containerUid: 1000, containerGid: 1000,
      mounts: [{ hostPath: auth, sandboxPath: '/home/agent/host-auth.json', readonly: true }, { hostPath: context, sandboxPath: '/home/agent/streetflux-context', readonly: true }],
      env: { GH_TOKEN: token, OPENAI_API_KEY: '', OPENAI_KEY: '' }, cpus: 6, memory: '8g', pidsLimit: 1024 }),
    hooks: { sandbox: { onSandboxReady: [
      { command: 'mkdir -p "$HOME/.codex/agents" && install -m 600 /home/agent/host-auth.json "$HOME/.codex/auth.json" && cp /home/agent/streetflux-context/streetflux_*.toml "$HOME/.codex/agents/" && printf "%s\\n" "For authorised task routing, read /home/agent/streetflux-context/model-routing.md. Follow project AGENTS.md and unchanged upstream skills. Human acceptance before main merge is required." > "$HOME/.codex/AGENTS.md"' },
    ] } },
  });
  await writeFile(join(directory, 'active-sandbox.json'), JSON.stringify({ id: sandbox.sandboxId, branch, worktreePath: sandbox.worktreePath, ownerPid: process.pid }, null, 2), { mode: 0o600 });
  return sandbox;
}
async function checked(sandbox: Sandbox, directory: string, name: string, command: string, timeoutMs = 180000) {
  const result = await sandbox.exec(`timeout ${Math.ceil(timeoutMs / 1000)}s sh -lc ${quote(command)}`);
  await writeFile(join(directory, `${name}.log`), result.stdout + '\n' + result.stderr);
  if (result.exitCode !== 0) throw new Error(`Sandbox check failed: ${name}; inspect its private log.`);
  return result.stdout + '\n' + result.stderr;
}
function provider(selected: Role, onSession?: (id: string) => void) {
  const upstream = codex(selected.model, { effort: selected.effort, approvalsReviewer: 'auto_review' });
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
async function enoughQuota() {
  const decision = assess(await readQuota());
  if (!decision.eligible) throw new Error(`Probe cannot spend subscription quota: ${decision.reason}`);
}

export async function probe(job: Job, directory: string): Promise<Receipt> {
  await enoughQuota(); await mkdir(directory, { recursive: true });
  const before = await fingerprint(job);
  const branch = `afk/probe-${Date.now()}`;
  const checks: Record<string, unknown> = {};
  const selected = await role(job, 'streetflux_implementer');
  let sandbox = await open(job, directory, branch);
  let closed = false;
  try {
    const auth = await checked(sandbox, directory, 'auth', 'codex login status');
    if (!/ChatGPT/i.test(auth)) throw new Error('Sandbox did not confirm ChatGPT subscription authentication.');
    checks.subscription = true;
    await checked(sandbox, directory, 'github', 'gh api repos/justinvic19/street-flux --jq .full_name');
    checks.github = true;
    const discovery = await checked(sandbox, directory, 'discovery', "codex debug prompt-input 'Use $mattpocock-skills:implement for the approved task.'");
    if (!roles.every(name => discovery.includes(name)) || !discovery.includes('mattpocock-skills')) throw new Error('Project roles or upstream plugin were not discovered.');
    checks.discovery = true;
    await checked(sandbox, directory, 'install', 'npm ci --ignore-scripts --no-audit --no-fund', 300000);
    await checked(sandbox, directory, 'unit', 'npm test', 180000);
    await checked(sandbox, directory, 'typecheck', 'npm run typecheck');
    await checked(sandbox, directory, 'lint', 'npm run lint');
    await checked(sandbox, directory, 'browser', 'npm run test:browser', 300000);
    checks.projectVerification = true;
    await checked(sandbox, directory, 'fixture-write', 'printf "AFK_PROBE_OK\\n" > afk-capability-fixture.txt');
    await checked(sandbox, directory, 'fixture-stage', 'git add -- afk-capability-fixture.txt');
    await checked(sandbox, directory, 'fixture-commit', 'git -c user.name="StreetFlux sandbox probe" -c user.email="afk-probe@localhost" commit -m "AFK capability fixture only"');
    await enoughQuota();
    const review = await sandbox.run({ agent: provider(selected), maxIterations: 1, logging: { type: 'file', path: join(directory, 'skill-review.log') },
      prompt: `This is a sandbox compatibility probe, not application implementation. Use the installed $mattpocock-skills:code-review skill for git diff ${job.base}...HEAD. The independent specification is: the sole new fixture file afk-capability-fixture.txt contains AFK_PROBE_OK followed by a newline; application files are unchanged. Read project AGENTS.md. Follow the upstream two-axis review, spawning two fresh streetflux_reviewer agents (one Standards, one Spec), read-only. Follow /home/agent/streetflux-context/model-routing.md. Do not edit files, commit, publish or close issues. Once both reports return, include AFK_SKILLS_OK.` });
    if (!review.stdout.includes('AFK_SKILLS_OK')) throw new Error('The upstream review probe did not finish.');
    const session = review.iterations.at(-1);
    if (!session?.sessionId || !session.sessionFilePath) throw new Error('Sandcastle did not capture a resumable session.');
    const transcript = await readFile(session.sessionFilePath, 'utf8');
    const payloads = transcript.split('\n').filter(Boolean).map(line => JSON.parse(line).payload).filter(Boolean);
    const spawns = payloads.filter(payload => payload.type === 'function_call' && /spawn_agent$/.test(payload.name ?? ''));
    if (spawns.length < 2 || !spawns.every(payload => String(payload.arguments).includes('streetflux_reviewer'))) throw new Error('Two fresh routed review-agent calls were not evidenced in the captured session.');
    checks.freshReviewCalls = spawns.length;
    await checked(sandbox, directory, 'checkpoint', 'printf "AFK_CHECKPOINT\\n" > afk-interruption-checkpoint.txt');
    const cancellation = new AbortController(); const timer = setTimeout(() => cancellation.abort(new Error('intentional-probe-interruption')), 1000);
    let interrupted = false;
    try { await sandbox.run({ agent: provider(selected), prompt: 'Run sleep 30, then report probe finished. Do not change any files.', maxIterations: 1, signal: cancellation.signal, logging: { type: 'file', path: join(directory, 'interruption.log') } }); }
    catch { interrupted = cancellation.signal.aborted; }
    finally { clearTimeout(timer); }
    if (!interrupted) throw new Error('The interruption probe did not stop as expected.');
    const firstClose = await sandbox.close(); closed = true;
    checks.interruptedWorktree = firstClose.preservedWorktreePath;
    if (!firstClose.preservedWorktreePath) throw new Error('Interrupted worktree was not preserved.');
    sandbox = await open(job, directory, branch); closed = false;
    await checked(sandbox, directory, 'auth-second-container', 'codex login status');
    const checkpoint = await checked(sandbox, directory, 'checkpoint-after-reopen', 'cat afk-interruption-checkpoint.txt');
    if (checkpoint.trim() !== 'AFK_CHECKPOINT') throw new Error('Interrupted work was lost.');
    await enoughQuota();
    const resumed = await sandbox.run({ agent: provider(selected), resumeSession: session.sessionId, maxIterations: 1, logging: { type: 'file', path: join(directory, 'resume.log') }, prompt: 'This is the continuation of the compatibility probe. Read afk-interruption-checkpoint.txt. If it contains AFK_CHECKPOINT, report AFK_RESUME_OK. Do not edit files or run reviews again.' });
    if (!resumed.stdout.includes('AFK_RESUME_OK')) throw new Error('Captured-session resumption was not demonstrated.');
    checks.recovery = 'last-captured-session-plus-preserved-worktree';
    const after = await fingerprint(job);
    if (before !== after) throw new Error('Harness configuration changed during the probe.');
    const receipt: Receipt = { ready: true, fingerprint: after, checkedAt: new Date().toISOString(), branch, sessionId: session.sessionId, checks };
    await writeFile(join(directory, 'readiness.json'), JSON.stringify(receipt, null, 2));
    return receipt;
  } finally { if (!closed) await sandbox.close(); }
}

export async function runJob(job: Job, directory: string, signal: AbortSignal, resumeSession?: string) {
  const sandbox = await open(job, directory, job.branch);
  let observedSession: string | undefined;
  let capturedSession: string | undefined;
  try {
    signal.throwIfAborted();
    const auth = await sandbox.exec('codex login status');
    if (auth.exitCode !== 0 || !/ChatGPT/i.test(auth.stdout + auth.stderr)) throw new Error('Subscription authentication is not available in the sandbox.');
    await checked(sandbox, directory, 'job-install', 'npm ci --ignore-scripts --no-audit --no-fund', 300000);
    signal.throwIfAborted();
    const selected = await role(job, 'streetflux_implementer');
    const result = await sandbox.run({ agent: provider(selected, id => { observedSession = id; }), maxIterations: 1, signal, ...(resumeSession ? { resumeSession } : {}), logging: { type: 'file', path: join(directory, `job-${Date.now()}.log`) },
      prompt: `Use the installed $mattpocock-skills:implement-spec to implement only https://github.com/justinvic19/street-flux/issues/12 and its approved tickets #13–#15. Reuse existing verified #13 work at ${job.base}; do not duplicate it or reset preserved changes. Continue the dependency frontier using GitHub native dependencies. Follow project AGENTS.md and /home/agent/streetflux-context/model-routing.md, unchanged upstream TDD and fresh independent Standards/Spec review. Use experiment branches and local integration only. Preserve source evidence, dates, uncertainty and attribution; exclude submitted plans/images and raw source documents from commits or tracker comments. Recommendations do not prove permission/delivery. No push, main changes, deployment, paid fallback or reset redemption. If recovering without captured conversation, inspect the preserved branch/diff and actual verification artifacts before continuing; do not start over. Stop for a consequential unresolved decision or once the scope is ready for human acceptance. End with AFK_READY_FOR_HUMAN only when the full approved scope has been verified and independently reviewed; otherwise explain the blocker. Completion wording alone is not human acceptance.` });
    capturedSession = result.iterations.at(-1)?.sessionFilePath;
    return result;
  } finally {
    const closed = await sandbox.close();
    await writeFile(join(directory, 'checkpoint.json'), JSON.stringify({ branch: job.branch, sessionId: observedSession ?? null, sessionFilePath: capturedSession ?? null, closedAt: new Date().toISOString(), preservedWorktreePath: closed.preservedWorktreePath ?? null }, null, 2), { mode: 0o600 });
  }
}
