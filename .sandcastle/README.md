# StreetFlux AFK development runner

This pilot wraps pinned Sandcastle 0.14.1 with subscription quota, a persistent pause and a single-worker lock. Matt's installed, unchanged `implement-spec` skill owns ticket progression, TDD and independent review. This is separate from the application's council-agenda schedule. Application code is unchanged by this harness.

The included [StreetFlux configuration](project.json) selects map-first spec #19 and tickets #20/#21/#22, preserving delivered #4/#5 and accepted #14/#15 at `7b18e97`. #20 adds OSM Standard street context, #21 the desktop map workspace and #22 the mobile bottom panel (blocked by #21). Satellite is deferred. The owner approved this scope and standing unattended work; the runner still uses this explicit per-job allowlist. #4/#5 human acceptance remains pending, with the old delivery state archived privately before reconfiguration. See [project instructions](project-instructions.md) for scope, OSM test-traffic restrictions and review gates. No live controller rollout of #18 or other ticket is included. Keep the configured hosted implementation and independent review roles; local coding agents remain disabled.
## How the pieces fit together

There are three separate layers. **Matt's skills define the work; Sandcastle runs the agent in an isolated environment; StreetFlux decides when that run is allowed.** The files in this directory are StreetFlux additions using Sandcastle's library. This directory layout and quota policy are not an official Sandcastle template or a fork of Matt's skills.

```mermaid
flowchart TD
    Timer[Windows Task Scheduler: every 10 minutes] --> Bridge[windows.mjs: forward into WSL]
    Bridge --> CLI[main.mts: controls and readiness]
    CLI --> Gates{runner.mts: may this job run?}
    Gates -->|Quota wait| State[state.mts: save deadline and checkpoint]
    State --> Timer
    Gates -->|Paused, failed or human decision| Stop[Remain stopped]
    Gates -->|Allowed| Adapter[sandbox.mts: model and runtime setup]
    Adapter --> Sandcastle[Sandcastle: worktree, Docker and agent execution]
    Sandcastle --> Skills[Matt's implement-spec / implement / TDD / code-review]
    Skills --> Result[Preserved work, checks and independent reports]
    Result --> Human[Human inspection before acceptance or main merge]
```

| Responsibility | Supplied by | StreetFlux's part |
| --- | --- | --- |
| Ticket dependencies, implementation workflow, TDD and separate Standards/Spec reviews | Official Matt Pocock skills plugin | Supply the approved issue, project constraints and task roles; leave upstream skills unchanged. |
| Git worktrees, sandbox lifecycle and Docker execution | Sandcastle 0.14.1 | Choose named branches, build our image, enforce one worker, and verify the old container actually stopped. |
| Agent-provider factories and session-transfer utilities | Sandcastle | Use `codex(...)`, `claudeCode(...)` and `transferCodexSession(...)`. Verify a stopped Codex checkpoint before a fresh cross-provider handoff. |
| Live Codex allowance and reset information | Codex app-server | Read it in `quota.mts` and apply our 15% reserve and reset policy. Sandcastle's token counts are not the subscription allowance. |
| Timer, pause/arm/stop commands, readiness receipts and approved scope | StreetFlux | Implemented by the files below; not provided by Matt's workflow skills. |
| Model-routing policy, auth bridge, browser dependencies and compatibility fixes | StreetFlux | Read the project role definitions, prepare the container and retain upstream code unchanged. |

## Source map and configuration

| File | What it owns |
| --- | --- |
| [project.json](project.json) | Reviewed repository, approved scope/base/branch, prior-delivery blockers, model-role paths/names, verification commands, Docker image and timer identity. This is the project-specific configuration. |
| [project.mts](project.mts) | Configuration validation and bounded file resolution. Unknown options, unsupported versions and invalid paths/scope fail closed. |
| [project-instructions.md](project-instructions.md) | StreetFlux's additional source/data constraints. Each project's configuration selects its own instructions file. |
| [project.example.json](project.example.json), [examples/instructions.md](examples/instructions.md) | Copyable second-project configuration and instructions, with generic model-role files under `examples/roles/`. |
| [main.mts](main.mts) | Public commands, configuring the approved job, readiness checks and explicit arming. This remains an explicit-scope runner, not an arbitrary-backlog worker. |
| [quota.mts](quota.mts) | `fiveHourReservePercent = 15`, actual quota reads, account/window validation and reset-plus-30-seconds calculation. |
| [runner.mts](runner.mts) | Dispatch gates, in-flight quota/control monitoring, 45-minute invocation limit, checkpoint consumption and human acceptance states. |
| [sandbox.mts](sandbox.mts) | Capture the verified context and image ID, call Sandcastle, prepare auth/routing, run readiness probes and configured candidate checks, and construct the upstream implementation prompt. Its `provider()` function is the current provider-selection seam. |
| [state.mts](state.mts) | Durable state, short metadata transactions and the clone-wide worker lock, including retention when teardown is uncertain. |
| [windows.mjs](windows.mjs) | Windows entry point forwarding commands and configured executable paths to the actual Linux controller. |
| [schedule.ps1](schedule.ps1) | Register, enable, disable and remove only our current-user Windows task; the ten-minute interval is defined here. |
| [Dockerfile](Dockerfile) | Our container dependencies and installation of the unchanged upstream plugin. The Docker sandbox provider itself comes from Sandcastle. |
| [package.json](package.json), [package-lock.json](package-lock.json) | Pinned standalone harness dependencies, separate from the application's dependencies. |
| [tests/cli.test.mts](tests/cli.test.mts) | Public CLI regression tests. Live `probe` separately checks the real runtime. |
| Ignored `runtime/windows.json` in the Windows checkout | Local WSL distribution, Linux checkout and executable/auth-cache paths; this is not the quota or model policy. |
| Ignored `runtime/scheduler.json` in the Windows checkout | The installed task's name and bound project/repository identity. Stop controls can locate the timer without consulting WSL or mutable project configuration. Never copy this record to another project. |
| Ignored `runtime/` in the Linux checkout | Actual job state, readiness receipt, locks, logs, sessions and checkpoints. Use `status` to inspect the job rather than changing these files to clear a gate. |

Role files and the [Codex and Claude Code model-routing policy](../docs/agents/model-routing.md) are selected by `project.json` and read relative to configured **`contextRoot`**, currently the original Windows project checkout. They are not inferred from ticket difficulty. The included StreetFlux settings are:

| Work | Role file relative to `contextRoot` | Current setting |
| --- | --- | --- |
| Bounded read-only investigation | `.codex/agents/streetflux_explorer.toml` | `gpt-6-luna`, high reasoning |
| Implementation and the hosted harness invocation | `.codex/agents/streetflux_implementer.toml` | `gpt-6.2-sol`, medium reasoning |
| Fresh independent Standards and Spec reviews | `.codex/agents/streetflux_reviewer.toml` | `gpt-6.2-sol`, high reasoning |

`routingFile` explains the policy; the TOML files hold the actual model/effort settings. Each role's TOML `name` must match its configured name. The adapter reads and stages only the selected project files into a fresh context directory, so another project's old role files are not inherited. There is no automatic difficulty classifier, cheapest-model selection or autonomous local coding route. Merely editing the written table does not change the TOML settings.

Readiness fingerprints include runtime source, the image identity, routing files and configured job. Changes to those inputs require a new probe before arming. Keep the Windows source and installed Linux controller aligned; editing the Windows copy alone does not update the running controller. A README-only edit does not change that fingerprint.

Dispatch stages the same captured role/policy/instruction bytes that matched readiness and launches Docker using the verified immutable image ID. It does not reread the implementation model after installation. Configured verification commands are also supplied to the implementation workflow and run by the controller against any final candidate revision. A changed commit or dirty worktree prevents that candidate from reaching acceptance.


### Claude budget accounting

Set the optional `claudeBudget` object in the job configuration to enable metered Claude dispatch. Supply both `fiveHourCapUsd` and `weeklyCapUsd` as positive finite numbers. The optional `reservePercent` defaults to 15 and accepts values from 0 up to but excluding 100. Without both valid caps, Claude dispatch is blocked. The runner checks both thresholds before each invocation and stops dispatch at or above either cap after applying its reserve. An invocation that starts below the threshold can report spend above it after completion.

The controller keeps `claude-spend.json` in the job's state directory. The ledger survives job reconfiguration in that directory. The five-hour window rolls continuously, and the calendar week starts Monday at 00:00 UTC. Both windows place each result at the time the runner receives it. Keep the same state directory to carry its accounting forward.

The runner records the final `total_cost_usd`, `usage`, and `modelUsage` from a fresh Claude Code print invocation through Sandcastle's `stream-json` adapter. A resumed Claude session can report cumulative cost, so every authorised Claude invocation starts a fresh native session. Claude's reported dollars are estimates for observed runner invocations. The budget cannot see interactive use or report subscription quota remaining. [Claude Code cost and usage](https://code.claude.com/docs/en/agent-sdk/cost-tracking)

The controller saves an unresolved entry before launching. An interruption can leave that entry pending even after a window rolls over. Missing or unusable results and model usage with unknown pricing require inspection before further Claude dispatch. Inspect the retained ledger and private invocation log alongside the worker and sandbox state. A surviving Claude meter lock also requires inspection.

## Reuse in another project

Portability here means another GitHub project using the same Node 24.19, Windows/WSL2, Docker and Codex setup. It does not claim native Windows sandbox support, all-OS support, another provider, or a successful feature implementation in a second real product. A clean runner copy and second Git-checkout configuration are covered by CLI tests; each real destination still needs its own readiness probe.

1. **Copy source, not the installed runtime.** Export the committed runner from its source checkout:

   ```powershell
   New-Item -ItemType Directory -Force .local/exports | Out-Null
   git archive --format=zip --output .local/exports/afk-runner.zip HEAD .sandcastle
   ```

   Extract that archive into the destination project's root. Choose a destination without an existing `.sandcastle` directory; preserve any existing setup before replacing files. The archive contains tracked source and examples. Do not copy `node_modules`, `runtime`, auth caches, `.env`, logs, sessions, checkpoints or worktrees. A new installation must begin unconfigured and unarmed.

2. **Replace the project configuration.** In the destination:

   ```powershell
   Copy-Item .sandcastle/project.example.json .sandcastle/project.json
   ```

   Edit the repository, approved spec/ticket numbers, full 40-character base commit, integration branch, verification commands and project instructions. Use a unique `id`, `dockerImage` and `taskNamePrefix` for each project. `requiredClosedIssues` lists existing deliveries that must be reconciled before implementation; the example starts with none. The example roles and policy are already included in the source bundle. Review their models against your account and the destination project's rules.

   `roles.*.file` and `routingFile` are relative to `contextRoot`; `instructionsFile` is relative to the configuration file. These file paths must remain inside those roots, including after symlink resolution. The configured branch must be an `afk/` branch. `base` is a Git commit in that project's history, not StreetFlux's base or an example placeholder. Verification commands are trusted owner configuration executed in the sandbox; review them before authorising a run.

3. **Prepare the destination runtime.** Commit the reviewed `.sandcastle` source/configuration on a destination experiment branch before making the Linux controller clone. Clone that destination repository onto WSL's Linux filesystem, set its `origin` to the configured GitHub repository, install this package there with `npm ci --prefix .sandcastle`, and build the configured image:

   ```text
   docker build -t YOUR-PROJECT-IMAGE .sandcastle
   ```

   Run that build from the Linux clone root. Adapt the Dockerfile if the destination needs additional tools; the supplied image includes Node and Chrome, not every language toolchain. Keep the image's `agent` user/home and UID/GID 1000 compatible with the adapter. Do not copy application dependencies from Windows into Linux. If the Windows source is a linked Git worktree, clone from the normal repository root or a Git bundle; a Windows `.git` worktree pointer is not a portable Linux path.

4. **Create fresh machine settings.** On the destination Windows checkout, create the ignored `runtime/windows.json` described below, pointing to the destination Linux clone and your existing native Codex/GitHub executables and authentication location. Do not copy another project's job state. Use the actual destination Windows project as `contextRoot` so the configured role and policy files exist there. GitHub CLI must have access to that repository; the adapter refuses a repository/origin mismatch before inference.

5. **Configure, verify and explicitly start.** From the destination Windows project root:

   ```powershell
   node .sandcastle/windows.mjs configure --context-root /mnt/c/Code/YOUR-PROJECT
   node .sandcastle/windows.mjs project
   node .sandcastle/windows.mjs probe
   node .sandcastle/windows.mjs arm
   & ./.sandcastle/schedule.ps1 register
   & ./.sandcastle/schedule.ps1 enable
   ```

   `configure` reads `.sandcastle/project.json` by default. `configure --project PATH` selects an alternate reviewed configuration; that selection is saved with the job. `--project` cannot override a job during `tick`, and the model cannot broaden scope by supplying new issue numbers. The older `--spec`/`--base` options, if supplied, must match the configuration. `project` shows the saved job's settings, or validates the default configuration before a job exists.

Disable a project's timer before replacing its configuration or controller source. Keep its Windows and Linux copies aligned, configure the reviewed job again, and rerun readiness when inputs change. Human/failure/crash blocks require inspection; portability does not clear them. The owner-authorised #14/#15 scope removes the global closed-#13 prerequisite without changing #13's live acceptance blocker. Upstream skills are unchanged, and each project still has separate worktrees, state, verification and human acceptance.

## Runtime

Use Node 24.19 and Docker Desktop's Linux engine through Ubuntu/WSL2. Run the controller in an isolated clone on Ubuntu's ext4 filesystem. Native Windows Sandcastle 0.14.1 generates invalid drive-letter Docker mounts. The Docker image supplies Codex 0.172.0, GitHub CLI, Chrome and the official Matt Pocock plugin. No upstream files are patched. A small provider adapter replaces Sandcastle's misplaced `-a` CLI flag with equivalent config overrides, retaining automatic approval review inside Docker.

Install this package with `npm ci` in `.sandcastle`; build `docker build -t streetflux-afk:0.1 .sandcastle` from the isolated clone's root. Never copy the application's Windows `node_modules` into Linux. The readiness probe installs and verifies application dependencies inside its own container.

Windows uses `node .sandcastle/windows.mjs COMMAND`. Its ignored `.sandcastle/runtime/windows.json` contains **paths only**, with these keys:

```json
{
  "distro": "Ubuntu",
  "linuxRepository": "/home/OWNER/.local/share/streetflux-afk/repository",
  "codexBinary": "/mnt/c/PATH/TO/native/codex.exe",
  "codexHome": "/mnt/c/Users/OWNER/.codex",
  "ghBinary": "/mnt/c/Program Files/GitHub CLI/gh.exe"
}
```

The controller reads live quota through the already logged-in native Windows Codex app-server. Each container receives only a read-only mount of the subscription auth cache and a snapshot of routing instructions, then copies auth to its private home. A GitHub token is passed in memory through Docker environment. Docker administrators can inspect that environment; do not share container metadata or logs. Never copy credentials into an image, source tree, Git commit or tracker comment. API-key variables are cleared, and sandbox login must report ChatGPT.

For direct WSL use, the equivalent environment variables are `AFK_CODEX_BIN`, `AFK_HOST_CODEX_HOME` and `AFK_HOST_GH_BIN`. The former `STREETFLUX_*` names remain accepted as compatibility fallbacks. Run `node .sandcastle/main.mts COMMAND`. Keep Windows and Linux harness sources aligned; any readiness fingerprint change requires a new probe.

## Commands

| Command | Effect |
| --- | --- |
| `status` | Read saved status; never starts an agent. |
| `project` | Show the configured job's project settings, or validate the default project file before configuration. |
| `plan` | Read-only dispatch decision including scope/readiness, pause, quota and configured prior-delivery blockers when armed. |
| `quota` | Read live subscription allowance and the dispatch decision. |
| `configure --context-root WORKSPACE [--project PATH]` | Load the reviewed project scope; leave it unarmed and retain a user pause. |
| `probe` | Run real authentication, skills, application tests/browser checks, routed fresh reviews and recovery checks on a disposable named branch. Uses subscription quota. Disable and resume first. |
| `probe --spend-reserve` | Only with explicit owner authorisation: spend the remaining allowance on this setup probe, overriding both the normal 15% five-hour reserve and the 10% weekly reserve for this probe only. Does not change normal dispatch's reserves. |
| `probe --with-claude` | Only when `roles.claude` is configured: additionally run a bounded Claude subscription-auth check and native-subagent role exercise, spending Claude budget, and populate `checks.claude` in the readiness receipt from that real evidence. Without this flag, `checks.claude` is never set and Claude dispatch stays refused regardless of other configuration. |
| `check-ready` | Confirm the receipt matches this harness, image, routing and job. |
| `arm` | Explicitly permit bounded dispatch after matching readiness and live quota. An eligible five-hour handoff arms for Claude. Other known quota stops arm a reset wait. Unknown quota refuses arming. Does not clear a pause. |
| `tick` | At most one upstream invocation on the configured integration branch, with a 45-minute limit. |
| `pause` | Persist a pause; a running job observes it approximately every two seconds. |
| `resume` | Clear only the user-pause flag. Does not arm, accept work or clear material blockers. |
| `disable` | Disarm; an active job observes it and stops. |
| `accept --note "Inspection details"` | Record human acceptance only for a returned delivery candidate, unchanged branch commit and all configured tickets reconciled. Never accepts a blocker or merges anything. |

Windows Task Scheduler can invoke the wrapper every ten minutes. `powershell -File .sandcastle/schedule.ps1 register` requires matching readiness and registers an **initially disabled**, current-user, least-privilege task. After explicitly arming/resuming, use `enable`. `disable` disarms and disables that task; `remove` disarms and removes only the owned task. It refuses to overwrite an unrelated task. The owner must remain logged in and the laptop awake, with Docker available. No password, automatic login or wake timer is configured.

The registered task passes its project ID, repository and task namespace to `tick`; a different configured identity is rejected before dispatch and checked again under the worker lock. `disable` turns off the locally recorded Windows timer first, even when WSL/controller access fails. If controller disarming fails, it reports that explicitly: the timer is off, but any already-running worker still requires inspection. Removing the task retains its identity record until controller disarming succeeds. A legacy pre-portability task must be inspected and removed using the prior controls/Windows Task Scheduler before registering this version; it is not silently adopted by name.

### Everyday PowerShell controls

For this installation, start in the isolated Windows harness checkout, not the original app checkout:

```powershell
cd C:\Code\street-flux\.local\worktrees\sandcastle-afk

# Inspect; none of these starts implementation.
node .sandcastle/windows.mjs status
node .sandcastle/windows.mjs quota
node .sandcastle/windows.mjs plan
& ./.sandcastle/schedule.ps1 status
```

```powershell
# Pause without deleting the task or the job.
node .sandcastle/windows.mjs pause

# Stop automatic work and disable its timer.
& ./.sandcastle/schedule.ps1 disable
```

To restart an approved, ready job after an ordinary pause or disable:

```powershell
node .sandcastle/windows.mjs resume
node .sandcastle/windows.mjs arm
& ./.sandcastle/schedule.ps1 enable

# Optional: check once now instead of waiting for the timer.
node .sandcastle/windows.mjs tick
```

`resume` clears only the pause flag; it does not re-arm a job or clear a human/failure/crash gate. `arm` refuses those blocked states. Inspect and resolve the blocker before reconfiguring the approved job. The owner authorised the independent #14/#15 scope after inspecting the #13 stop; #13 itself remains blocked and must not be rerun or automatically accepted. `register` is a one-time installation command, not the normal restart command.

## Stop and recovery behaviour

The five-hour reserve is **15%**; the weekly reserve is **10%**. At 85% five-hour usage or 90% weekly usage, Codex stops and the runner can consider a Claude handoff, unless a provider-reported hard limit is also present. Unknown windows, account type, allowance or errors never authorise inference. Quota waits use the latest blocking reset timestamp plus 30 seconds; a later timer tick rechecks actual quota. No paid fallback or automatic reset redemption exists. During a job, quota is checked roughly every minute; in-flight work and other sessions can overshoot the reserve. This is a checkpoint policy, not a billing ceiling.

An ordinary 45-minute Codex time limit leaves the job in `resume-pending` when Docker teardown is confirmed and the controller verifies the attempt's recovery checkpoint. The next eligible Codex tick restores the captured Codex session and preserved work after checking pause, arm, readiness, scope and subscription quota. A five-hour handoff checks the same saved work and starts a fresh Claude session. A second time limit with unchanged saved work requires inspection. A user pause survives ticks. Missing or changed checkpoints, unresolved decisions and execution failures require inspection.

A returned delivery records its branch commit as `awaiting-acceptance` after controller verification, clean integration worktree closure and confirmed Docker teardown. Temporary worker folders can be removed after integration. Newly registered worktrees outside the job's worker directory require inspection. The delivery keeps its logs and evidence without writing a new recovery checkpoint. A stop during that final handoff retains the verified commit for inspection and leaves the job disarmed in `needs-human`. Review the branch, actual check results and independent review reports before explicitly recording acceptance or merging. `completed` records that human action.

Private `runtime/` holds state, logs and the matched attempt checkpoint. The checkpoint records the integration revision, retained dirty work, registered worker branches and private evidence. It verifies contents and the captured Codex session before recovery. Keep subordinate Git worktrees in `$AFK_WORKSPACE/workers` and put verification and review files under `$AFK_WORKSPACE/evidence`. Docker mounts those paths at the same absolute locations on the Linux host and in each replacement container.

Earlier checkpoints lack the retention evidence needed for automatic recovery. Before rollout to an interrupted legacy job, inspect and preserve its session, existing branches, registered worktree paths and surviving evidence. Resolve missing work and stale job worktree records explicitly before archiving the old checkpoint and configuring a fresh handoff. Check the new readiness receipt before arming.

The exclusive worker lock lives in the controller's canonical `runtime/`, independent of `--state-dir`. It is deliberately not reclaimed automatically after a crash: a Docker agent might still be alive. Teardown checks Docker after SDK cleanup. An inaccessible engine or surviving AFK container retains the lock and writes `unsafe-sandbox.json`; it cannot trigger a quota retry. Inspect those files and the recorded `active-sandbox.json`, controller PID, container and branch/worktree first. Stop any surviving owned container, verify Docker is reachable and no owned writer remains, then remove only the stale lock and safety marker. A saved `running` phase subsequently stops for human inspection. Never delete worktrees or reset branches to recover. Short metadata-lock leftovers also require inspection.

## Reserve handoff to Claude Code

The runner selects Codex whenever its subscription quota permits dispatch. Codex keeps its own reserve on both windows: a five-hour reserve of 15% and a weekly reserve of 10% (`fiveHourReservePercent`/`weeklyReservePercent` in `quota.mts`). Crossing either reserve on its own selects Claude Code for the next eligible tick. An unreadable or unknown assessment, spend control and a provider-reported hard limit alongside a reserve breach preserve the existing conservative stop or reset policy instead. The base setup probe remains a Codex command; `probe --with-claude` extends it.

Project configurations use `roles.explorer`, `roles.implementer` and `roles.reviewer` for Codex `gpt-` models. An optional `roles.claude` group supplies the same three keys for `claude-` models. Each entry points to a TOML file using `name`, `model` and `model_reasoning_effort` relative to `contextRoot`. The runner stages the selected routing and role files and uses Sandcastle’s `claudeCode(...)` factory with the configured implementer model and effort. It registers the configured explorer, implementer and reviewer as native Claude Code subagents through `--agents` and assigns each review axis to a fresh reviewer. See [Claude Code subagent scope](https://code.claude.com/docs/en/sub-agents#choose-the-subagent-scope) for the CLI definition format and precedence.

Claude dispatch requires positive `checks.claude` evidence in the readiness receipt for the exact harness, image and job fingerprint. The required fields are `subscription`, `models`, `standardsReview` and `specReview`, each with value `true`. The included image and readiness probe cover Codex; `probe --with-claude` covers Claude, exercising `claude auth status`, a native-subagent explorer task, and a fresh Standards and a fresh Spec review delegated to the configured reviewer subagent, with the actual probe transcript evidence (a completion marker plus the coordinator's own report file) validated before any `checks.claude` field is set to `true`. The runner rechecks subscription authentication inside the selected sandbox on every real dispatch, not only during probing.

Claude authentication is never mounted: a Codex `auth.json` is a host file mounted read-only, but Claude uses the host's `AFK_HOST_CLAUDE_OAUTH_TOKEN` environment variable, forwarded into the container as `CLAUDE_CODE_OAUTH_TOKEN` (one-year token from `claude setup-token`; never `ANTHROPIC_API_KEY`, which stays blanked). Dispatch to Claude refuses before the sandbox opens when that variable is unset. On the Windows wrapper, set `AFK_HOST_CLAUDE_OAUTH_TOKEN` in the environment that launches `windows.mjs` (for example, a persistent user environment variable) — `windows.mjs` forwards it into WSL through `WSLENV`, never as a `/usr/bin/env` command-line argument, so the token never appears in a process listing.

When a running Codex job reaches the reserve, the controller can hand off after confirmed teardown and verification of the stopped attempt’s branch, saved work, evidence and Codex transcript. The fresh Claude invocation receives the approved issue scope and can inspect the saved work. If Claude is refused before launch, the controller retains the verified Codex checkpoint and recovery identity when the saved work still matches. The job stops for operator inspection. Once a Claude invocation starts, a subsequent stop requires human inspection of the preserved work, Claude checkpoint and spend ledger. Automatic recovery uses verified Codex checkpoints only. Both providers use the same scope, controls, verification and human acceptance gates.

The Codex quota reader measures Codex allowance. Claude Code usage controls use the runner’s own observed spend metadata, with the project’s caps. No paid fallback is authorised.

## Verification

From `.sandcastle`, run `npm test` and `npm run typecheck`. On Linux with a locally built harness image, run `AFK_TEST_BASE_IMAGE=streetflux-afk:0.1 npm test` to include the Docker timeout test. It uses an isolated repository, a controlled clock and scripted GitHub, quota and Codex processes. It exercises scope, pause, quota, missing or changed recovery data, container replacement and the human acceptance gate without inference. A live `probe` is required before unattended dispatch.

Specification and execution evidence: [issue #16](https://github.com/justinvic19/street-flux/issues/16). APIs: [Sandcastle](https://github.com/mattpocock/sandcastle), [Codex app-server](https://developers.openai.com/codex/app-server/).
