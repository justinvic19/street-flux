import assert from 'node:assert/strict';
import { test } from 'node:test';
import { join } from 'node:path';
import { codex, type claudeCode } from '@ai-hero/sandcastle';
import { provider } from '../sandbox.mts';

test('a Claude role selects Claude Code with the role model and effort', t => {
  const selectedFactory = new Error('Claude Code factory stub');
  const factories = {
    codex: t.mock.fn<typeof codex>(() => { throw new Error('Codex factory stub'); }),
    claudeCode: t.mock.fn<typeof claudeCode>(() => { throw selectedFactory; }),
  };

  assert.throws(
    () => provider({ provider: 'claude', model: 'claude-sonnet-5-5', effort: 'high' }, 'runtime', undefined, factories),
    { message: selectedFactory.message },
  );
  assert.deepEqual(factories.claudeCode.mock.calls.map(call => call.arguments), [
    ['claude-sonnet-5-5', { effort: 'high' }],
  ]);
  assert.equal(factories.codex.mock.callCount(), 0);
});

test('a Codex role keeps its auto-review command and session capture', t => {
  const factories = {
    codex: t.mock.fn(codex),
    claudeCode: t.mock.fn<typeof claudeCode>(() => { throw new Error('Claude Code factory stub'); }),
  };
  const onSession = t.mock.fn<(id: string) => void>();

  const agent = provider({ provider: 'codex', model: 'gpt-6.2-sol', effort: 'medium' }, 'runtime', onSession, factories);

  assert.deepEqual(factories.codex.mock.calls.map(call => call.arguments), [
    ['gpt-6.2-sol', { effort: 'medium', approvalsReviewer: 'auto_review', sessionStorage: { hostSessionsDir: join('runtime', 'sessions') } }],
  ]);
  assert.equal(factories.claudeCode.mock.callCount(), 0);
  const { command } = agent.buildPrintCommand({ prompt: 'Review', dangerouslySkipPermissions: true });
  assert.match(command, / -c 'approval_policy="on-request"' -c 'sandbox_mode="danger-full-access"'/);
  assert.doesNotMatch(command, / -a on-request -s danger-full-access/);
  agent.parseStreamLine('{"type":"thread.started","thread_id":"codex-test-session"}');
  assert.deepEqual(onSession.mock.calls.map(call => call.arguments), [['codex-test-session']]);
});
