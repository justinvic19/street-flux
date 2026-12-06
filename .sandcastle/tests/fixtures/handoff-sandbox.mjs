import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { appendFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Stand in for the worktree/Sandbox transport only. The agent provider factories
// and command builders still come from the pinned Sandcastle package.
export * from '@ai-hero/sandcastle';
export function docker(options) { return options; }
export async function createWorktree({ cwd, branchStrategy }) {
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' });
  const worktreePath = join(cwd, '.sandcastle', 'worktrees', 'fixture');
  mkdirSync(join(cwd, '.sandcastle', 'worktrees'), { recursive: true });
  git('worktree', 'add', worktreePath, branchStrategy.branch);
  const record = value => appendFileSync(process.env.FIXTURE_EVENTS, JSON.stringify(value) + '\n');
  return {
    worktreePath,
    async createSandbox({ sandbox: options }) {
      const mountedPaths = options.mounts.map(mount => mount.sandboxPath);
      const selectedCodex = mountedPaths.includes('/home/agent/host-auth.json');
      const codexSession = 'interrupted-codex-session';
      const codexCwd = '/home/agent/workspace';
      const transcript = `/home/agent/.codex/sessions/2026/12/05/rollout-fixture-${codexSession}.jsonl`;
      record({ mountedPaths, env: options.env });
      return {
        worktreePath,
        sandboxId: 'fixture',
        async exec(command) {
          record({ exec: command });
          let stdout;
          if (command === 'codex login status') stdout = 'Logged in using ChatGPT';
          else if (command.startsWith('find ')) stdout = transcript;
          else if (command === `cat '${transcript}'`) stdout = JSON.stringify({ type: 'session_meta', payload: { id: codexSession, cwd: codexCwd } }) + '\n';
          else if (command === 'pwd') stdout = codexCwd;
          else stdout = command === 'claude auth status'
            ? JSON.stringify({ loggedIn: true, authMethod: process.env.FIXTURE_AUTH_METHOD })
            : command === 'git branch --show-current' ? branchStrategy.branch : '';
          return { exitCode: 0, stdout, stderr: '' };
        },
        async run({ agent, prompt, resumeSession, signal }) {
          const options = { prompt, dangerouslySkipPermissions: true, resumeSession };
          const command = agent.buildPrintCommand(options).command;
          if (selectedCodex) {
            record({ command, resumeSession });
            writeFileSync(process.env.FIXTURE_CODEX_CONTAINER, '');
            agent.parseStreamLine(JSON.stringify({ type: 'thread.started', thread_id: codexSession }));
            writeFileSync(process.env.FIXTURE_CODEX_RESERVE, '');
            await once(signal, 'abort');
            record({ interrupted: signal.reason.message });
            signal.throwIfAborted();
          }
          // Parse the actual shell arguments without starting the provider.
          const argv = execFileSync('sh', ['-c', `set -- ${command}; printf '%s\\0' "$@"`], { encoding: 'utf8' }).split('\0');
          const agentsIndex = argv.indexOf('--agents');
          const definitions = agentsIndex < 0 ? {} : JSON.parse(argv[agentsIndex + 1]);
          const roles = Object.fromEntries(Object.entries(definitions).map(([name, { model, effort }]) => [name, { model, effort }]));
          const reviewAssignments = [...prompt.matchAll(/Delegate the (Standards|Spec) review to a fresh ([a-z][a-z0-9_]*) subagent./g)]
            .map(([, axis, name]) => ({ axis, name, ...roles[name] }));
          record({ command, resumeSession, roles, reviewAssignments });
          const session_id = 'claude-stub-session';
          agent.parseStreamLine(JSON.stringify({ type: 'system', subtype: 'init', session_id }));
          agent.parseStreamLine(JSON.stringify({
            type: 'result', subtype: 'success', is_error: false, session_id,
            result: 'Fixture run', total_cost_usd: 0.5,
            usage: { input_tokens: 12, output_tokens: 7 },
            modelUsage: { 'claude-sonnet-5-5': { inputTokens: 12, outputTokens: 7, costUSD: 0.5 } },
          }));
          return { stdout: 'Fixture run', iterations: [{ sessionId: session_id }] };
        },
        async close() {
          if (selectedCodex) rmSync(process.env.FIXTURE_CODEX_CONTAINER, { force: true });
          record({ closed: true });
        },
      };
    },
  };
}
