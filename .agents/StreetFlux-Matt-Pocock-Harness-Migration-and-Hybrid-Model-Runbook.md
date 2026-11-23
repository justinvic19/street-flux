# StreetFlux — Matt Pocock Harness Migration & Hybrid-Model Experiment Runbook

**Prepared:** 22 November 2026  
**Status:** Plan only — no StreetFlux repository changes or installations have been performed.  
**Target repository:** https://github.com/justinvic19/street-flux  
**Upstream skills:** https://github.com/mattpocock/skills

> **Goal.** First use Matt Pocock's upstream skills and orchestration substantially *as designed*, so you can judge their workflow, token use, reliability, and developer experience. Only after that baseline, test local-model execution for smaller tickets while retaining cloud models for difficult reasoning. Keep existing StreetFlux code, research and history intact.

## Contents

1. [Starting point and decisions](#1-starting-point-and-decisions)
2. [Phase 0 — protect and baseline the project](#2-phase-0--protect-and-baseline-the-project)
3. [Phase 1 — install the official Codex plugin](#3-phase-1--install-the-official-codex-plugin)
4. [Phase 2 — migrate the repo's harness instructions](#4-phase-2--migrate-the-repos-harness-instructions)
5. [Phase 3 — run upstream one-time setup](#5-phase-3--run-upstream-one-time-setup)
6. [Phase 4 — verify prerequisites and smoke-test the skills](#6-phase-4--verify-prerequisites-and-smoke-test-the-skills)
7. [Phase 5 — build a real StreetFlux spec and tickets](#7-phase-5--build-a-real-streetflux-spec-and-tickets)
8. [Phase 6 — experiment A: full cloud-based upstream implementation](#8-phase-6--experiment-a-full-cloud-based-upstream-implementation)
9. [Phase 7 — observe and assess the baseline](#9-phase-7--observe-and-assess-the-baseline)
10. [Phase 8 — prepare a local Codex model](#10-phase-8--prepare-a-local-codex-model)
11. [Phase 9 — experiment B: local model on a small ticket](#11-phase-9--experiment-b-local-model-on-a-small-ticket)
12. [Phase 10 — experiment C: optional cloud/local orchestration](#12-phase-10--experiment-c-optional-cloudlocal-orchestration)
13. [Results template, troubleshooting and rollback](#13-results-template-troubleshooting-and-rollback)
14. [Reference links and execution checklist](#14-reference-links-and-execution-checklist)

---

## 1. Starting point and decisions

### 1.1 What StreetFlux already has

From the **public `main` branch** checked on 22 November 2026 (your local working tree may be ahead or differ):

- A working React + TypeScript + Vite application, Leaflet map, checked local OSM reference geometry, and tests.
- Reading pilot examples: Friar Street enhancements, Broad Street Mall, and Hexagon Studio Theatre.
- Existing product and architectural knowledge in the project brief, `GLOSSARY.md`, `docs/architecture.md` or equivalent architecture documents, and `docs/plans/`.
- Six selected project-local Matt Pocock skills under `.agents/skills/`: `codebase-design`, `tdd`, `domain-modeling`, `diagnosing-bugs`, `improve-codebase-architecture`, `grilling`.
- A bespoke project-owned coordinator → implementer → independent task reviewer → final reviewer workflow, controlled by `AGENTS.md` and `docs/workflow.md`.
- A **manual-commit requirement** in `AGENTS.md`. This conflicts with upstream `/implement`, which commits to the current branch.
- `scripts/check_harness.py` and `skills-lock.json` (or the referenced integrity manifest) validating the *old vendored* skills. They must not be left claiming that the retired skill setup is current.

The existing application does **not** need to be rebuilt. Nor should the previous research, architecture decisions, or first working slice be recreated.

### 1.2 Differences to address

| Concern | Existing StreetFlux | Target experiment |
|---|---|---|
| Skill delivery | Six copied, pinned local skills | Official Codex plugin, upstream skills |
| Setup | Project-specific instructions | `/setup-matt-pocock-skills`, `docs/agents/` configuration |
| Requirements | Custom plans and checkpoints | `/grill-with-docs` when needed → `/to-spec` |
| Tickets | Plan sections/tasks | `/to-tickets`, dependency edges and configured tracker |
| Single ticket | Custom subagent/review loop | `/implement` with `/tdd`, `/code-review`, commit |
| Multi-ticket spec | Sequential shared-tree delegation | `/implement-spec`: dependency frontier, subagents, worktrees, integration branch |
| Close-out | Human inspection and manual commit | Upstream commit/merge behavior; inspect before accepting into `main` |
| Model selection | Hosted model | Hosted baseline first; local/hybrid in later experiments |

**Experimental rule:** do not add your own token-optimisation rules or rewrite upstream `SKILL.md` files during Experiment A. Keep only ordinary project facts, safety and data-quality constraints. Record the exact upstream version or commit used because the plugin may update on startup.

### 1.3 What success means

- Upstream skills are available, without duplicate definitions.
- The one-time setup correctly points to StreetFlux's chosen issue tracker and documentation.
- `/implement` runs successfully for one bounded ticket.
- If supported by your Codex environment, `/implement-spec` actually runs independent tickets in background subagents with separate Git worktrees; a sequence that *pretends* to be parallel does not prove orchestration.
- Application tests still pass, existing product decisions remain intact, and no code is pushed or deployed accidentally.
- You can compare **cloud tokens used, elapsed time, corrections, review quality, and your own ability to follow the code**.

---

## 2. Phase 0 — protect and baseline the project

### 2.1 Check your local state (PowerShell, from the StreetFlux repo root)

```powershell
git status --short
git branch --show-current
git rev-parse HEAD
git remote -v
node --version
npm.cmd --version
codex --version
```

**Do not switch branches until you have dealt with uncommitted work.** `git status --short` must be understood, including untracked files. Save uncommitted changes with a deliberate commit on a safe branch or a separate backup; do not blindly run `git reset --hard`, `git clean -fd`, or `git stash` to make the output look clean.

Record the starting commit SHA and your Codex version in your experiment notes. Make a copy of the existing `.agents/skills/`, `AGENTS.md`, `docs/workflow.md`, `docs/harness.md`, the current plan template, `skills-lock.json`, and `scripts/check_harness.py` if desired. Git history will also preserve committed versions.

### 2.2 Isolate migration from product development

Once your work is safely saved, create a **migration branch from the intended current baseline**:

```powershell
git switch -c experiment/matt-pocock-harness
```

You can instead use a separate checkout/worktree if you want to keep your current branch untouched; just ensure the branch starts at the correct commit and the directory is clean. Do not use `main` for the first upstream implementation experiment.

### 2.3 Run the application's existing checks

StreetFlux's public README pins **Node 24.19.0** and documents these Windows commands:

```powershell
npm.cmd ci --cache .npm-cache
npm.cmd test
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run validate:data
npm.cmd run build
npm.cmd run test:browser
```

For built-app browser tests, after a successful build:

```powershell
npm.cmd run test:built
```

Browser checks use Chrome and local ports; stop another Vite server using those ports first. Record any pre-existing failures rather than fixing them as part of a harness-only migration. If `python` is available, you may also record the *old* `python scripts/check_harness.py` result before altering that validation setup.

**Phase 0 exit:** saved work; a named experiment branch; baseline commit SHA, environment details, and pass/fail test log.

---

## 3. Phase 1 — install the official Codex plugin

Matt Pocock's current README documents these **Codex** commands:

```powershell
codex plugin marketplace add mattpocock/skills
codex plugin add mattpocock-skills@mattpocock
```

The plugin is described as automatically updating at Codex startup. Installation is at the Codex environment level, **not merely a Git commit in StreetFlux**. Verify the installed plugin through your version of Codex's plugin listing/UI, and record its version or upstream commit if exposed. Restart the session so newly installed skills are discovered.

**Avoid duplicates:** Matt explicitly says to use *either* the plugin *or* copied skills for an agent, not both. Before exercising the workflow, reconcile the existing StreetFlux `.agents/skills/` directory. Do **not** delete it without having it preserved in your Git history and an isolated branch. On the migration branch, remove or otherwise deactivate the conflicting project-local skill directories after confirming the plugin's skills appear. Do not install `skills.sh` copies on top of the plugin.

**Do not assume** Codex desktop, VS Code extension, Codex CLI, cloud tasks, and subagent runtimes expose plugins identically. Confirm the skills in **the exact interface you'll use to run Experiment A**. If `codex plugin ...` is unrecognised, update/check the Codex version and use the current upstream installation instructions rather than inventing a replacement command.

**Phase 1 exit:** can see `setup-matt-pocock-skills`, `grill-with-docs`, `to-spec`, `to-tickets`, `implement`, `implement-spec`, `tdd`, and `code-review` in the intended environment; no ambiguous duplicate skill definitions.

---

## 4. Phase 2 — migrate the repo's harness instructions

This should be a **harness-only change**, with no modifications to `src/`, application tests or curated planning data.

### 4.1 Sort old material into three categories

| Keep intact | Replace or rewrite | Archive or retire after verification |
|---|---|---|
| Project brief, source provenance, data rights cautions | `AGENTS.md` workflow rules | Old `docs/workflow.md` coordinator/review loop as an *active* rule |
| `GLOSSARY.md`, meaningful ADRs, architectural boundaries | `docs/harness.md` explanation of installation and update process | Old vendored skills in `.agents/skills/` |
| Data contract, research history, first feature plan | README's 'Start here' workflow references | Skill-integrity manifest/checks that assume vendored skills |
| Existing test and build commands | Any plan-template guidance conflicting with upstream tickets | Old tracker/planning instructions as authoritative workflow |

If an existing file is useful historical evidence, preserve it under a clearly labelled legacy/archive location or rely on the earlier Git commit. Do not keep contradictory instructions simultaneously active.

### 4.2 Keep project rules distinct from orchestration

The replacement `AGENTS.md` should retain **durable StreetFlux constraints** (e.g. evidence versus speculation, curated record provenance, no unlicensed reproduction of plans, public UI accessibility, app commands, architectural boundaries). It should **stop commanding** the old coordinator/per-task-review/manual-commit workflow. Let upstream skills provide the orchestration.

In particular, for the controlled experiment:

- Replace “the agent must never commit” with a rule permitting the upstream workflow's **local commits on experiment branches**. Still prohibit unapproved pushes/deployment and direct changes to `main`.
- Remove mandatory fresh task reviewers/final reviewer as an additional StreetFlux layer; let `/implement` and `/implement-spec` invoke the upstream review procedures.
- Remove redundant feature-plan ceremony as a mandatory parallel tracker. The old plans remain historical records.
- Leave the **upstream skill files unmodified** during the baseline trial.
- Keep user inspection as an **acceptance gate before merging into `main`**, rather than an instruction that breaks upstream `implement` before its commit.

### 4.3 Reconcile the integrity checker

The existing `scripts/check_harness.py` and `skills-lock.json` are designed to verify the copied skills, not the plugin. After migrating, either retire those checks, or change them to verify only still-relevant repository docs/invariants. Do **not** blindly update hashes to make removed skill files appear present, or claim the old checker validates plugin execution.

### 4.4 Suggested setup-only prompt (copy into a new cloud Codex session)

```text
We are migrating StreetFlux's development harness to Matt Pocock's official
Codex plugin as a controlled experiment. This is SETUP ONLY; do not implement
application features or modify src/, curated data, or application tests.

1. Inspect AGENTS.md, docs/workflow.md, docs/harness.md, the existing
   .agents/skills/, skill integrity manifest/checker, README and docs/plans/.
2. Preserve product context, legal/evidence safeguards, architecture,
   historical plans, and existing verification commands.
3. Identify conflicting old orchestration instructions and duplicate skills.
4. Propose a small, reviewable migration diff using the plugin as the skill
   source of truth. Let upstream /implement and /implement-spec control commits
   and review on experiment branches; no pushes or deployment.
5. Preserve old harness history and do not invent a new custom framework.
6. Stop after a migration proposal so I can inspect it.
```

Inspect the proposed diff, then allow the setup changes on the experimental branch. Record the harness migration as its own commit/checkpoint.

**Phase 2 exit:** product code untouched, no active contradictory orchestration, historical files preserved, README/doc links consistent, and migration diff reviewed.

---

## 5. Phase 3 — run upstream one-time setup

Open StreetFlux in the Codex interface in which you installed the plugin and **explicitly invoke**:

```text
/setup-matt-pocock-skills
```

This is a prompt-driven skill: it should discover existing project context, suggest configuration, and ask for confirmation before writing it. The official description says it records configuration under `docs/agents/`:

- `docs/agents/issue-tracker.md`
- `docs/agents/domain.md`
- `docs/agents/triage-labels.md` when the triage skill is installed
- An `## Agent skills` block in `AGENTS.md` or equivalent active instruction file.

### Choose an issue tracker

**For the first fully reproducible upstream orchestration test, I recommend GitHub Issues**, because StreetFlux already has a GitHub repository and the ticket graph remains visible across separate worktrees/sessions. Ensure you have permission and have authenticated GitHub CLI if the setup needs it:

```powershell
gh --version
gh auth status
gh repo view
```

If you prefer **local Markdown tickets**, upstream supports that too. Check that the configured storage and context pointers are accessible to all subagents and worktrees, particularly if tickets are placed in an ignored `.scratch/` directory. Preserve the spec and tickets outside ephemeral sessions; otherwise the orchestration test may be invalid. **Use one tracker consistently throughout a single benchmark.**

### Confirm existing domain files

Point `domain.md` to the real existing glossary/ADR locations. Do not create duplicate `GLOSSARY.md` files or move source material without reason. The setup should not overwrite the existing glossary or invent missing design decisions.

### Inspect setup output

```powershell
git status --short
git diff -- AGENTS.md docs/agents
```

Confirm tracker read/write operations, labels and issue closure conventions are valid. Commit this setup as a separate migration checkpoint after review.

**Phase 3 exit:** upstream setup files exist, skills can read tracker configuration, and no duplicate domain documentation was created.

---

## 6. Phase 4 — verify prerequisites and smoke-test the skills

Before attempting a large spec, make sure your **chosen Codex runtime** supports the workflow's required features.

### 6.1 Minimum verification

1. In a fresh Codex session, check that `/ask-matt` and `/to-spec` can be discovered.
2. Check that `/setup-matt-pocock-skills` configuration is recognised; do not rerun setup needlessly.
3. Test that the agent can read/write the selected tracker through its documented mechanism.
4. Verify Git branch and worktree operations are permitted in this environment.
5. For `/implement-spec`, verify the runtime can spawn **background subagents each with their own Git worktree**. The skill documents this as a prerequisite; a sequential fallback does not demonstrate its intended benefit.
6. Confirm the agent can execute `npm.cmd`/Node, TypeScript and Vitest. On Windows, prefer PowerShell-compatible invocations over unsupported Bash helpers.
7. Make sure background agents have access to tracked test fixtures, data and required tools. Gitignored files do not automatically appear in worktrees.
8. Disable or carefully isolate any other active coding agent that might edit the same checkout concurrently.

### 6.2 Handle missing concurrency honestly

If your Codex environment cannot run separate subagents/worktrees, do **not** describe a sequential `/implement-spec` run as a faithful parallel test. Use `/implement` for the sequential upstream experience, or perform the parallel benchmark in a compatible environment. Do not start multiple `/implement` sessions in one shared working directory.

**Phase 4 exit:** prerequisites evidenced (not merely assumed), or blockers recorded clearly.

---

## 7. Phase 5 — build a real StreetFlux spec and tickets

The public README says interactive **time/status filters** were deferred. They are a candidate for the next experiment, but their semantics are not fully settled: source status, date of evidence, anticipated dates and hypothetical futures must remain distinguishable.

### 7.1 Resolve only unresolved product questions

Suggested entry prompt:

```text
/grill-with-docs

Context: StreetFlux's first Reading map/list exploration slice is already built.
I want to investigate the next genuinely unfinished feature, potentially
status/time filtering. Read the existing project brief, GLOSSARY.md,
architecture, curated data and first development plan. Reuse settled decisions;
focus questions on unresolved resident-facing semantics, evidence and tests.
Do not redo the original product discovery or start implementation yet.
```

Clarify, as relevant: *What is a planning status versus a prediction? Which date does a control filter? How does a resident know which records are tentative? Does map filtering also update the equivalent list and accessibility state?* Do not fake answers to outstanding council/data questions.

### 7.2 Publish the specification

After decisions are made, invoke:

```text
/to-spec
```

Review the resulting specification for: user outcome, accepted examples, scope and exclusions, evidence uncertainty, architectural seams, accessibility, testable behaviours and unresolved assumptions. Ensure it targets **new work only**.

### 7.3 Create dependency-aware tickets

Invoke:

```text
/to-tickets
```

Check that tickets are genuinely small vertical slices, that each can fit a fresh context window, and that blocking edges reflect real dependencies. Do not manufacture parallelism by splitting an inseparable change into conflicting worktrees. For example, independent domain preparation and accessible control work *might* proceed concurrently if their boundaries are truly agreed, followed by integration; let the actual spec/code determine this.

**Phase 5 exit:** a usable specification and clear ticket graph in the configured tracker, without redoing previous StreetFlux work.

---

## 8. Phase 6 — experiment A: full cloud-based upstream implementation

**Freeze the experimental variables:** one hosted model configuration, a documented upstream plugin version, chosen tracker, baseline code commit, one real spec, and standard checks. Do not introduce local-model routing yet.

### 8.1 First calibrate single-ticket `/implement` (optional but useful)

Choose one independently testable, small ticket or calibration issue. Create/use an experiment branch. In a fresh context, invoke:

```text
/implement

Implement only <ticket ID or link>. Use the upstream skill and project
configuration as written. Report checks and commit SHA. Do not push or deploy.
```

The official `/implement` documentation says it **commits on the current branch**; it does not create a branch for you. Check your active branch *before invocation*. It drives TDD at agreed public seams, runs focused checks and a complete suite, invokes code review and commits. Review the actual implementation and commit afterward.

**Known upstream caveats:** the `/implement` documentation warns that it does not necessarily close tickets/update acceptance boxes itself; it also documents cases where pre-commit code-review diff detection misses uncommitted changes. Record whether these behaviours occur; don't silently redesign the skill during baseline. If the review scope is empty, run an explicit fresh review against a real base commit after the agent's commit, labelling this as an **extra diagnostic step**, not upstream's original internal review.

### 8.2 Run a real multi-ticket `/implement-spec` benchmark

Use a **separate experiment branch or integration branch**, not `main`, and a spec with genuine dependency edges. From a fresh Codex context:

```text
/implement-spec

Use the configured tracker and <spec ID or path> with its linked tickets.
Follow the installed upstream skill as written. Do not push or deploy.
At completion, report the integration branch, ticket outcomes, subagent/worktree
activity, verification results, review issues and final commit SHAs.
```

Upstream behaviour to observe:

1. Reads the spec and tickets as a **dependency graph**.
2. Creates **one integration branch**.
3. Starts ready tickets in **fresh background implementers**, each in its own Git worktree.
4. Implementers use `/tdd` and merge the integration tip before finishing.
5. A merger subagent integrates completed branches; newly unblocked tickets begin.
6. Runs `/code-review` on the integrated result; a fresh implementer addresses findings.
7. Resolves tickets according to tracker conventions, reports the integration branch and cleans up temporary worktrees.

**Important:** no parallelism is possible if every ticket depends on the previous one. Measure that honestly. If the run cannot create independent worktrees, stop and record it as an environment limitation.

### 8.3 Verify the resulting application

```powershell
git status --short
git log --oneline --max-count=15
git worktree list
npm.cmd test
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run validate:data
npm.cmd run build
npm.cmd run test:browser
npm.cmd run test:built
```

For browser checks, ensure required build and browser setup are present and ports are free. Review diffs and behaviour yourself. Do not merge the integration branch into `main` merely because agents reported success.

**Phase 6 exit:** concrete code and logs from an upstream run; final branch identified; all reported checks independently assessed; no unapproved push/deploy.

---

## 9. Phase 7 — observe and assess the baseline

Record metrics *at the level of each phase or ticket*, not just the whole run:

| Metric | What to collect |
|---|---|
| Environment | Codex CLI/app version, OS, plugin release/commit, tracker, baseline SHA |
| Model | Hosted model name and effort setting; any changes during run |
| Cloud usage | Input/output/cached tokens **if exposed by Codex**; otherwise mark unavailable |
| Elapsed time | Start/end for spec, tickets, implementation, checks, fixes |
| Delegation | Number of implementers/reviewers; actual overlap; worktree count |
| TDD | Evidence of a failing test before implementation, green run, refactor/check |
| Review | Findings, severity, fix rounds and whether any findings were missed |
| Quality | Tests, browser behaviour, code readability, architecture boundaries |
| Human effort | Minutes reading docs/diffs, corrections requested, confidence in result |

Capture usage from a trustworthy Codex session counter or logs if available, rather than asking a model to guess the tokens it consumed. Record **token usage separately from billing/quota consumption**; cached tokens and plan limits may differ. Store raw logs or screenshots where appropriate, without secrets. Note auto-update versions for reproducibility.

**Interpretation:** a lower token number is not automatically better if you spend more time correcting it. A higher token number is not automatically better if review overhead adds no value. Keep the first baseline unchanged long enough to learn its real failure modes.

---

## 10. Phase 8 — prepare a local Codex model

This is **experiment B setup**, only after the upstream cloud baseline has been measured.

### 10.1 Hardware expectations

Your NVIDIA GeForce **RTX 5070 Ti Laptop GPU** has a standard **12 GB VRAM** configuration. A quantised approximately 7–8B tool-capable model is a reasonable starting *class* for a laptop experiment, subject to actual model/context memory use. Larger models may spill to RAM/CPU or run slowly.

**Critical context limitation:** Ollama's current docs say coding agents should use **at least ~64K context**, while its default context allocation for devices below 24 GiB VRAM may be only **4K**. Raising context consumes more memory. A small local model may fit but still fail at a useful 64K window. Don't assume a model's advertised maximum context fits on your GPU or that an older coding model supports robust tool calls.

### 10.2 Install or verify tooling

```powershell
nvidia-smi
ollama --version
codex --version
```

Install Ollama from its official site if necessary and update Codex to a version compatible with the documented Ollama integration. Select a **tool-capable** model from the current Ollama catalogue that supports sufficient context and can actually follow Codex edit/test commands. Check the exact tag before pulling:

```powershell
$ModelTag = 'REPLACE_WITH_AN_ACTUAL_TOOL_CAPABLE_MODEL_TAG'
ollama pull $ModelTag
ollama list
```

For a first *compatibility* probe, an older small code model such as `qwen2.5-coder:7b` may be easy to download, but do **not** assume it meets Codex's recommended 64K context and tool-use requirements. Prefer a more suitable current small model if available. Keep model choice as an explicit recorded experiment parameter.

### 10.3 Launch Codex through Ollama

Official quick-start:

```powershell
ollama launch codex
```

Ollama documents a Codex profile for this launch. Inside Codex, use `/model` to choose among installed **tool-capable** models. Official diagnostic/configuration commands:

```powershell
ollama launch codex --config
ollama ps
```

`ollama ps` shows effective context and the GPU/CPU allocation. The official docs also describe `codex --oss` for manual use and `ollama launch codex --restore` to remove the Ollama launch profile. Avoid editing your hosted Codex configuration blindly; save a copy if you change it. Check that you can still launch your original cloud model session separately.

Set the context through the Ollama app settings if possible. Ollama documents `OLLAMA_CONTEXT_LENGTH=64000` for server-based configuration, but **changing the server environment requires restarting the relevant Ollama process** and must fit available VRAM. Windows PowerShell environment-variable syntax differs from the shell snippet on its Linux-oriented documentation. Verify the actual resulting context with `ollama ps`; don't just trust a setting.

### 10.4 Local-model capability smoke test

In a **disposable worktree or sample repo**, test that the model can:

1. Read a TypeScript file and identify its test seam.
2. Create one failing test, run it, implement a small change and rerun it.
3. Apply an edit without replacing unrelated files.
4. Call the shell tools properly, interpret exit codes and stop when checks fail.
5. Respect repo `AGENTS.md` and invoke the installed upstream skill in that runtime, if it is actually available.

Do not proceed to the real ticket if tool calling is unreliable, context frequently truncates, or model offloading becomes impractical. Distinguish **local inference** from Ollama-provided cloud models; a model tagged `-cloud` is not a zero-cloud experiment.

**Phase 8 exit:** verified fully local inference, working tool use, measured context/GPU allocation, and separately functioning hosted Codex session.

---

## 11. Phase 9 — experiment B: local model on a small ticket

Run this experiment separately from Experiment A's integration branch. Use a fresh branch/worktree so the local agent cannot accidentally edit or amend the cloud agent's work. Create the worktree from the **intended baseline commit**, not from a half-completed integration branch.

Example (adjust the branch/base to your local situation):

```powershell
# From your original StreetFlux checkout, after saving all changes:
$BaselineSha = 'REPLACE_WITH_PHASE_0_COMMIT_SHA'
git worktree add -b experiment/local-smalltask ..\street-flux-local $BaselineSha
cd ..\street-flux-local
git branch --show-current
git status --short
```

Install dependencies in the local worktree if needed (`npm.cmd ci --cache .npm-cache`). Launch Codex with Ollama **from this worktree** and check that the plugin skills are still visible. Then:

```text
/implement

Implement only <small independent ticket>. Follow the upstream TDD and review
process; report every verification command and resulting commit. Do not push,
deploy, or change other tickets. If tool use or context length prevents a safe
implementation, stop and report the failure rather than guessing.
```

**Choose a safe ticket:** a bounded presentation or accessibility behaviour with clear acceptance criteria and pre-existing test seams. Avoid uncertain planning-data interpretation, architecture redesign, copyright-sensitive drawings, wide refactors or undocumented geometry changes.

After completion, run tests and inspect the diff independently. Use a **hosted cloud model in a separate fresh session** for a review of the committed change against the baseline SHA; that review is an **additional hybrid experiment step**, not a claim that the local model executed all upstream procedures flawlessly.

When comparing local versus hosted models, run the same small ticket (or similarly sized tickets) on **independent branches from the same starting commit**. Do not compare a local model's second attempt that already has access to the hosted model's completed code and call it a fair test.

Record GPU usage, generation time, failed tool calls, context truncation, tests, cloud review fixes, and **total cloud-token reduction after review**. Local inference has no hosted-token fee for the local model itself, but it has compute/electricity costs and may cause additional hosted review or rework.

**Phase 9 exit:** a repeatable comparison of one bounded ticket, not just a model successfully writing code once.

---

## 12. Phase 10 — experiment C: optional cloud/local orchestration

**This is an extension, not a default Matt Pocock feature.** His `implement-spec` skill defines how subagents and branches are coordinated; it does **not** itself configure per-subagent routing between hosted GPT and a local Ollama model. A Codex environment may not be able to launch a hosted orchestrator with local-model implementers automatically. Verify support before writing routing glue.

### 12.1 Suggested routing policy (only after experiments A and B)

| Work | Candidate model | Reason |
|---|---|---|
| `/grill-with-docs`, architecture, unclear planning semantics | Strong hosted | Cross-cutting reasoning, ambiguity and source interpretation |
| `/to-spec`, `/to-tickets` | Hosted initially | Shared domain context and good dependency decomposition |
| Small isolated `/implement` tickets | Local if proven reliable | Bounded scope and testable output |
| Complex debugging / integration conflicts | Hosted | Higher reasoning and broader context |
| Final cross-ticket `/code-review` | Strong hosted | Independent reasoning over integrated changes |

### 12.2 Safe first hybrid topology

- Hosted session creates and agrees the spec/tickets.
- Local session works **one ticket** in an independent worktree, using `/implement` if the environment supports the skill.
- Hosted session reviews that committed branch, checks architecture and integrates it.
- Continue using the tracker to reflect ticket state accurately.

This is **human-dispatched hybrid work**, not yet automatic `implement-spec` routing. It tests the idea without hiding unverified orchestration complexity.

### 12.3 Optional automated routing later

If you eventually want the cloud orchestrator to select local models based on ticket difficulty, investigate a *supported* agent launcher or custom orchestration layer that can pass model/provider configuration **per subagent**, preserve worktree isolation and maintain the same ticket graph semantics. That customization should be a separate branch/experiment, not silently treated as Matt's upstream implementation.

Avoid concurrently loading multiple GPU-heavy local implementers on a single 12 GB laptop GPU until you've measured VRAM use. A powerful cloud orchestrator **does not** automatically solve local tool-use or context limitations.

---

## 13. Results template, troubleshooting and rollback

### 13.1 Experiment record template

Copy this for each run, for example under a non-sensitive `docs/experiments/` folder or your notes:

```markdown
# Experiment <ID>: <description>
- Date:
- Branch / starting SHA / final SHA:
- Codex runtime and version:
- Matt skills plugin version or upstream commit:
- Tracker, spec ID, ticket IDs:
- Model(s), effort levels, local/cloud distinction:
- Local hardware, model tag, quantisation, effective context, GPU/CPU split:
- Workflow: /implement or /implement-spec
- Number of spawned implementers/reviewers:
- Actual parallelism/worktrees observed:
- Cloud input tokens / output tokens / cache tokens (or 'unavailable'):
- Wall-clock time:
- TDD red/green evidence:
- Tests / typecheck / lint / build / browser results:
- Review findings and repair rounds:
- Human review time and corrections:
- Unexpected failures or workarounds:
- Result quality (examples and concrete observations):
- What this experiment *does* and *does not* establish:
- Keep upstream unchanged for another run? Why?
```

### 13.2 Common problems

| Symptom | Likely check |
|---|---|
| A skill appears twice | Plugin + `.agents/skills/` both active; deactivate one source |
| `implement-spec` runs serially | Check background-agent/worktree support; check whether dependency graph has any parallel frontier |
| Agents cannot find tickets | Check `docs/agents/issue-tracker.md` and whether local tickets are visible across sessions/worktrees |
| Review says no changes | Inspect fixed-point diff behavior and commits; record upstream issue, run explicit post-commit review as separate diagnostic |
| Agent writes to `main` | Stop; correct active branch and local agent permissions, do not push |
| Old harness checker fails | It may still expect removed vendored skills; reconcile instead of masking the result |
| Local agent repeatedly fails shell calls | Check tool-calling model support, Codex integration, shell permissions and actual context |
| Local model is very slow | Check `ollama ps` for CPU offload; context/VRAM budget; reduce scope or try a smaller tool-capable model |
| Token use is unexpectedly high | Separate spec/ticket/implementation/review usage; check repeated exploration, huge tickets, review/fix loops, and extra subagent contexts |
| Gitignored fixture missing in worktree | Worktrees only contain tracked files by default; adjust test strategy without copying secrets into the repo |

### 13.3 Rollback plan

1. Preserve any completed experiment branches, records, and useful application commits.
2. Stop all running agents and check `git worktree list`; clean up **only** disposable worktrees after verifying they contain no unsaved work.
3. Return to the preserved pre-migration branch or baseline commit with normal `git switch`, rather than destructive resets.
4. Restore the earlier project-local skills and old `AGENTS.md`/workflow **from Git history** if you decide to revert.
5. If necessary, use the Codex plugin manager to disable/uninstall the global plugin (the exact command/UI depends on your installed Codex version). Plugin installation itself is separate from the repo's Git history.
6. Check no duplicate skills remain active and rerun application tests.

Never remove completed feature code simply because you dislike the agent workflow that produced it; separately decide whether that code meets your standards.

---

## 14. Reference links and execution checklist

### Official upstream

- Matt Pocock skills README and Codex installation: https://github.com/mattpocock/skills/blob/main/README.md
- One-time setup: https://github.com/mattpocock/skills/blob/main/docs/engineering/setup-matt-pocock-skills.md
- Spec: https://github.com/mattpocock/skills/blob/main/docs/engineering/to-spec.md
- Tickets: https://github.com/mattpocock/skills/blob/main/docs/engineering/to-tickets.md
- Sequential implementation: https://github.com/mattpocock/skills/blob/main/docs/engineering/implement.md
- Parallel orchestration: https://github.com/mattpocock/skills/blob/main/docs/engineering/implement-spec.md
- Executable orchestration instructions: https://github.com/mattpocock/skills/blob/main/skills/engineering/implement-spec/SKILL.md
- Ollama's official Codex guide: https://docs.ollama.com/integrations/codex
- Ollama context requirements: https://docs.ollama.com/context-length
- NVIDIA RTX laptop GPU specification: https://www.nvidia.com/en-gb/geforce/laptops/50-series/

### Current StreetFlux references

- Repository: https://github.com/justinvic19/street-flux
- Current instructions: https://github.com/justinvic19/street-flux/blob/main/AGENTS.md
- Existing harness provenance: https://github.com/justinvic19/street-flux/blob/main/docs/harness.md
- Existing development workflow: https://github.com/justinvic19/street-flux/blob/main/docs/workflow.md
- Application commands: https://github.com/justinvic19/street-flux/blob/main/README.md
- Existing first slice: https://github.com/justinvic19/street-flux/blob/main/docs/plans/0001-first-development.md

### Master checklist

- [ ] **0. Protect:** verify local state, save work, record baseline SHA and checks, create experiment branch.
- [ ] **1. Install:** official Codex plugin; confirm command/skill discovery; no duplicates.
- [ ] **2. Migrate:** retire conflicting old orchestration and vendored-skill validation; preserve project facts/history; no app edits.
- [ ] **3. Configure:** run `/setup-matt-pocock-skills`, select tracker, verify `docs/agents/` files.
- [ ] **4. Smoke-test:** confirm tracker and Git tool access, Windows verification commands, and **real background subagent worktrees**.
- [ ] **5. Specify:** choose genuinely unfinished StreetFlux work; `/grill-with-docs` as needed → `/to-spec` → `/to-tickets`.
- [ ] **6. Cloud baseline:** try `/implement` on one small ticket and `/implement-spec` on a suitable multi-ticket graph.
- [ ] **7. Assess:** record tokens, time, agent activity, checks, quality, and your inspection experience.
- [ ] **8. Local setup:** verify Ollama/Codex, tool-capable model, real context window and GPU offload.
- [ ] **9. Local experiment:** run a bounded `/implement` ticket in an independent worktree; hosted review, compare fairly.
- [ ] **10. Hybrid extension:** only if justified, experiment with cloud coordination and local implementation; label custom routing honestly.
- [ ] **Decision:** keep upstream, adapt it, or revert—based on documented experiments rather than assumptions.

**Suggested initial stopping point:** complete Phases 0–4, inspect the harness-only diff, and confirm the plugin plus worktree prerequisites **before** asking agents to implement new StreetFlux features.

---

*Scope note: public repositories and vendor documentation were checked on 22 November 2026. Your personal Codex installation, local Windows environment, working-tree state, subscription entitlements and actual subagent permissions were not inspected; all environment-dependent checks must be verified on your machine.*
