# Development harness

StreetFlux uses the official [Matt Pocock Codex plugin](https://github.com/mattpocock/skills), replacing six vendored skills and a project-owned coordinator/reviewer loop. [AGENTS.md](../AGENTS.md) preserves project constraints; the [workflow](workflow.md) delegates orchestration to upstream skills. The [migration record](plans/0003-matt-pocock-migration.md) separates completed checks from limitations.

## Installation and provenance

The coordinator reports the plugin installed and enabled on 2026-11-22:

- Package: `mattpocock-skills@mattpocock`, version `1.3.2`.
- Upstream revision: `abeeaf95660ba9e8b7c753eb38f441ca707a8823`.
- Local package: `C:/Users/Justin/.codex/plugins/cache/mattpocock/mattpocock-skills/1.3.2`.

The documented Codex installation commands are:

```powershell
codex plugin marketplace add mattpocock/skills
codex plugin add mattpocock-skills@mattpocock
```

Installation is environment-level, not supplied by cloning this repository. Confirm discovery in a fresh session of the actual interface used for the experiment. The plugin may update at startup; record the version/revision actually used for each run. Leave upstream skill files unmodified during the baseline trial. Use the plugin as the sole active skill source; do not layer copied or skills.sh installations over it.

## Setup and runtime prerequisites

The upstream setup instructions were applied with user approval on 2026-11-23. GitHub Issues in `justinvic19/street-flux` is configured in [issue-tracker.md](agents/issue-tracker.md); [domain.md](agents/domain.md) points to the existing glossary/ADR locations, and [triage-labels.md](agents/triage-labels.md) records the five approved defaults. The Agent skills block in AGENTS.md supplies these pointers. Do not rerun setup unless changing that configuration.

User-invoked skills appear in the interactive CLI's `/skills` picker even when omitted from the automatic model catalog or a plain-text `codex exec` prompt. On this installed runtime the interactive launcher required `codex --no-daemon`; the ordinary launch reported an incomplete local package for its background server. This is a verified CLI fallback, not evidence that every Codex interface behaves identically. Start a fresh session after changing installed skills.

GitHub CLI 2.105.0 is installed at `C:/Program Files/GitHub CLI/gh.exe`. If an already-running app has an old PATH, use `& 'C:/Program Files/GitHub CLI/gh.exe'` in PowerShell or restart the app. Authentication is stored in the user's keyring, not the repository. Sandbox sessions may need approval for network/keyring access.

Before treating setup as ready, verify GitHub CLI authentication, repository access and tracker read/write through the documented mechanism; inspect setup files; discover `/ask-matt`, `/to-spec` and the other required workflow skills in a fresh session; and verify background subagents with separate Git worktrees. Installed files, sequential execution or a parent session's skill list do not prove these prerequisites. Do not rerun successful setup needlessly.

Windows commands and actual application checks remain in [README](../README.md). Prefer PowerShell-compatible commands and `npm.cmd`. Fixtures, configuration and tools needed by worktree agents must be available there; ignored files do not automatically follow a branch. Isolate other writers before concurrency tests. The migration record holds current authentication, discovery and parallelism limitations; no claim of a successful `/implement` or `/implement-spec` benchmark is made during setup.

Inspect and commit the migration configuration before creating implementation worktrees from it: uncommitted `docs/agents/` files do not appear in new worktrees. The Phase 4 smoke test used the preserved application baseline and separate dependency installations. A cold install hit restricted-network errors; `npm.cmd ci --offline --cache C:/Code/street-flux/.npm-cache` succeeded using the existing cache. That machine-local cache path is a tested fallback, not a repository dependency.

## Retired harness

The former six copied skills came from revision `4ae2317ddb22b046e26455e4f9c9b3aaaf62212d` on 2026-11-01. `tdd/SKILL.md` had two local adaptations: reuse agreed test interfaces, and permit green refactoring/project review without an installed code-review skill. These adaptations do not alter the plugin.

The [old integrity manifest](skills-lock.json) is retained as retired historical metadata, not a description of installed plugin files. Pre-migration files, including the vendored licence and skill contents, were backed up in `.local/migration-2026-11-22` before any skill deactivation; committed history also retains them. The [legacy workflow](workflow-legacy-2026-11-22.md), [process proposal](plans/0002-harness-workflow.md) and existing feature plans preserve earlier decisions and execution evidence. Their manual-commit rule, mandatory review loop and local-plan tracker are not active requirements.

## Verification limits

`python scripts/check_harness.py` checks local file targets in authored Markdown under the repository root and `docs/`. It excludes fenced code examples, external URLs and fragment-only links. It checks file existence, not heading anchors, external URLs or semantic correctness. It no longer hashes vendored skills or checks skill entrypoints and does not validate plugin installation, discovery, execution or integrity.

Python is unavailable in this environment, so this command has not run during migration. Supplementary link checks must be reported separately. Application verification remains the README commands; no documentation checker establishes application correctness, source truth, accessibility conformance or whether agents actually followed a workflow.

For updates, inspect upstream release changes and record the new version/revision before an experiment. Recheck discovery and setup compatibility in the intended runtime. Do not refresh the retired manifest to imply plugin validation, reapply the old TDD patches, or build a replacement orchestration framework during the baseline trial.
