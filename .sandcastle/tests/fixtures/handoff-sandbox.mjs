import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync } from 'node:fs';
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
      record({ mountedPaths: options.mounts.map(mount => mount.sandboxPath) });
      return {
        worktreePath,
        sandboxId: 'fixture',
        async exec(command) {
          record({ exec: command });
          const stdout = command === 'claude auth status'
            ? JSON.stringify({ loggedIn: true, authMethod: process.env.FIXTURE_AUTH_METHOD })
            : command === 'git branch --show-current' ? branchStrategy.branch : '';
          return { exitCode: 0, stdout, stderr: '' };
        },
        async run({ agent, resumeSession }) {
          const options = { prompt: 'Fixture prompt', dangerouslySkipPermissions: true, resumeSession };
          const command = agent.buildPrintCommand(options).command;
          record({ command, resumeSession });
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
        async close() { record({ closed: true }); },
      };
    },
  };
}
