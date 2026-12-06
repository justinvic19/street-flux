# Task routing

Apply this policy to authorised work; it does not authorise new tasks or replace upstream skills. This policy named #13 as the opening target on 2026-11-27. #13's own 29 November comment has since excluded it from the AFK runner's approved scope over an unmet live-source discovery acceptance (HTTP 403 / WAF challenge), so that opening instruction is stale: re-read #13 directly and see [current position](../workflow.md#current-position) for the open backlog before assuming any ticket is next. Local-model trials remain bounded supporting work regardless of which ticket is next.

| Work | Role / model | Reasoning |
| --- | --- | --- |
| Bounded read-only investigation | streetflux_explorer / gpt-6-luna | high |
| Main implementation, meaningful tests and routine fixes | streetflux_implementer / gpt-6.2-sol | medium |
| Independent Standards and Spec reviews, each fresh | streetflux_reviewer / gpt-6.2-sol | high |

## Claude Code

Used only after the AFK runner's Codex five-hour reserve breach hands off dispatch to Claude Code (see [multi-tool handoff](multi-tool-handoff.md) and the runner's own README). Role files live at `.claude/agents/`, parallel to `.codex/agents/`.

| Work | Role / model | Reasoning |
| --- | --- | --- |
| Bounded read-only investigation | streetflux_explorer / claude-haiku-5-5 | high |
| Main implementation, meaningful tests and routine fixes | streetflux_implementer / claude-sonnet-5-5 | medium |
| Independent Standards and Spec reviews, each fresh | streetflux_reviewer / claude-sonnet-5-5 | high |

As with Codex, the reviewer runs at higher effort than the implementer. Confirm the specified model is available in the target runtime before dispatch.

Keep coordination in the current hosted session. Escalate consequential ambiguity or difficult debugging with the failure, evidence and attempted fix; narrow the failing behaviour before repeating investigations. Report unavailable models rather than silently substituting them.

Select the named role where supported. With this chat's delegation tool, pass the listed model and effort explicitly with a fresh context (`fork_turns="none"`). Role files do not automatically intercept skill calls. Use only agents required by the active upstream workflow or explicitly requested by the user; routing is not a reason to add agents. Prefer context pointers, concise handoffs and one relevant verification pass after the final change.

Project definitions live in `.codex/agents/`. Existing `.codex/config.toml` is preserved. New CLI sessions may be needed to discover roles. Worktrees do not inherit untracked settings: provide the relevant role files/policy in each authorised worktree or use explicit model/effort arguments, preserving existing configuration. Leave the upstream plugin unchanged.

## Verification and acceptance

Keep public-interface TDD, relevant type/lint/data/build/browser checks, actual UI inspection, independent two-axis review and human acceptance before main merge. Preserve source/geometry invariants, worktree isolation, approval settings and restrictions on pushes, publication and deployment. Record actual models, checks and gaps. Human acceptance is separate from the waived manual-versus-assisted timing experiment.

## Local assistant

The first candidate is Qwen3.5 9B through workspace-local portable Ollama, with the local alias `streetflux-helper:9b` fixing a 65,536-token context. Actual inference and a bounded file-answer check passed. Autonomous Codex tool use failed and remains disabled. Run one GPU model at a time. Checked laptop hardware: RTX 5070 Ti Laptop, approximately 12 GB VRAM and 32 GB RAM. This setup is not evidence of general coding-agent reliability.

Start with read-only file summaries, proposed wording, synthetic edge-case suggestions or bounded fact gathering. Generated source interpretations are unverified suggestions, not independent expected answers. Keep ingestion integration, planning/source meaning, architecture and final reviews hosted initially. A future local writer must have its own worktree and receive independent hosted verification; this setup enables only a read-only local assistant.

Hosted custom agents inherit their parent's provider. The enabled local route is `node .codex/local-helper.mjs --file FILE --prompt QUESTION`, run from the relevant workspace. It starts the loopback server if needed, accepts at most four explicitly selected workspace files and 24,000 input characters, and sends them directly to the local model. It has no model-controlled tools or write path. Inspect its answer before using it. This helper is a project extension, not upstream skill orchestration. The experimental `.codex/local-codex.cmd` prints the failed-tool-use status and exits instead of launching an agent. Machine-specific commands and actual setup results are in `.local/model-routing/setup-status.md`.

Preserve the original experiment and its recorded identities. Any later local-model trial records its own model digest, effective context, GPU/CPU allocation, timing, failures and hosted review/rework. No reduction in the overall five-hour allowance is promised.

References: [Codex subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents), [Ollama Codex integration](https://docs.ollama.com/integrations/codex), [Ollama context memory](https://docs.ollama.com/context-length).
