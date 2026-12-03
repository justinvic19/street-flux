#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout } from 'node:timers';

const [, , command, mode, resumeId] = process.argv;
const id = '00000000-0000-0000-0000-000000000023';
const dir = join(process.env.HOME, '.codex', 'sessions', '2026', '01', '01');
const session = join(dir, `rollout-2026-01-01T00-00-00-${id}.jsonl`);
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
if (command === 'login') {
  console.log('Logged in using ChatGPT');
} else if (command === 'exec') {
  for await (const chunk of process.stdin) { void chunk; }
  const workspace = process.env.AFK_WORKSPACE;
  const worker = join(workspace, 'workers', 'fixture');
  const evidence = join(workspace, 'evidence', 'fixture.log');
  const resumed = mode === 'resume';
  if (resumed) {
    if (resumeId !== id || !existsSync(session) || readFileSync('fixture-started', 'utf8') !== 'preserve me') process.exit(2);
    if (git('-C', worker, 'branch', '--show-current') !== 'afk/fixture-worker' ||
        readFileSync(join(worker, 'uncommitted.txt'), 'utf8') !== 'worker edit' ||
        readFileSync(evidence, 'utf8') !== 'worker check evidence') process.exit(4);
    rmSync('fixture-started');
  } else {
    mkdirSync(join(workspace, 'workers'), { recursive: true });
    git('worktree', 'add', '-b', 'afk/fixture-worker', worker);
    writeFileSync(join(worker, 'uncommitted.txt'), 'worker edit');
    writeFileSync(evidence, 'worker check evidence');
    mkdirSync(dir, { recursive: true });
    writeFileSync(session, [
      { type: 'session_meta', payload: { id, cwd: process.cwd() } },
      { type: 'event_msg', payload: { type: 'agent_message', message: 'fixture progress' } },
    ].map(line => JSON.stringify(line)).join('\n') + '\n');
  }
  console.log(JSON.stringify({ type: 'thread.started', thread_id: id }));
  if (resumed || existsSync(join(workspace, 'finish-without-resume'))) {
    writeFileSync('fixture-delivery.txt', 'verified delivery\n');
    git('add', 'fixture-delivery.txt');
    git('-c', 'user.name=Delivery fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '-m', 'Complete fixture delivery');
    writeFileSync(join(workspace, 'evidence', 'delivery-review.log'), 'fixture Standards and Spec reports');
    rmSync(worker, { recursive: true });
    if (existsSync(join(workspace, 'add-outside-worktree'))) {
      git('worktree', 'add', '--detach', join(workspace, 'outside-workers'));
    }
    console.log(JSON.stringify({ type: 'item.completed', item: { type: 'agent_message', text: `AFK_READY_FOR_HUMAN ${git('branch', '--show-current')} ${git('rev-parse', 'HEAD')}` } }));
  } else {
    if (existsSync(join(workspace, 'abort-with-missing-worker'))) {
      rmSync(worker, { recursive: true });
      console.log(JSON.stringify({ type: 'item.completed', item: { type: 'agent_message', text: `AFK_READY_FOR_HUMAN ${git('branch', '--show-current')} ${git('rev-parse', 'HEAD')}` } }));
    }
    writeFileSync('fixture-started', 'preserve me');
    setTimeout(() => process.exit(3), 60000);
  }
} else {
  process.exit(2);
}
