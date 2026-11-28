# StreetFlux AFK development runner

This pilot wraps pinned Sandcastle 0.14.1 with subscription quota, a persistent pause and a single-worker lock. Matt's installed, unchanged `implement-spec` skill owns ticket progression, TDD and independent review. This is separate from the application's council-agenda schedule. Application code is unchanged by this harness.

The only configured application scope is spec #12, tickets #13–#15. Ticket #13 already exists in base commit `aae146a`; dispatch stops for human acceptance and tracker reconciliation while that issue remains open. The harness does not accept, close or repeat it. Implementation uses the existing hosted implementation role; fresh independent reviews use the review role. Local coding agents remain disabled.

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

For direct WSL use, the equivalent environment variables are `STREETFLUX_CODEX_BIN`, `STREETFLUX_HOST_CODEX_HOME` and `STREETFLUX_HOST_GH_BIN`. Run `node .sandcastle/main.mts COMMAND`. Keep Windows and Linux harness sources aligned; any readiness fingerprint change requires a new probe.

## Commands

| Command | Effect |
| --- | --- |
| `status` | Read saved status; never starts an agent. |
| `quota` | Read live subscription allowance and the dispatch decision. |
| `configure --spec 12 --base aae146a --context-root /mnt/c/Code/street-flux` | Set the approved scope; leave it unarmed and retain a user pause. |
| `probe` | Run real authentication, skills, application tests/browser checks, routed fresh reviews and recovery checks on a disposable named branch. Uses subscription quota. Disable and resume first. |
| `check-ready` | Confirm the receipt matches this harness, image, routing and job. |
| `arm` | Explicitly permit bounded dispatch after matching readiness and live quota. Does not clear a pause. |
| `tick` | At most one upstream invocation, on `afk/spec-12`, with a 45-minute limit. |
| `pause` | Persist a pause; a running job observes it approximately every two seconds. |
| `resume` | Clear only the user-pause flag. Does not arm, accept work or clear material blockers. |
| `disable` | Disarm; an active job observes it and stops. |

Windows Task Scheduler can invoke the wrapper every ten minutes. `powershell -File .sandcastle/schedule.ps1 register` requires matching readiness and registers an **initially disabled**, current-user, least-privilege task. After explicitly arming/resuming, use `enable`. `disable` disarms and disables that task; `remove` disarms and removes only the owned task. It refuses to overwrite an unrelated task. The owner must remain logged in and the laptop awake, with Docker available. No password, automatic login or wake timer is configured.

## Stop and recovery behaviour

The five-hour reserve is **15%**: 85% used or more blocks dispatch. Weekly exhaustion also blocks. Unknown windows, account type, allowance or errors never authorise inference. Quota waits use the latest blocking reset timestamp plus 30 seconds; a later timer tick rechecks actual quota. No paid fallback or automatic reset redemption exists. During a job, quota is checked roughly every minute; in-flight work and other sessions can overshoot the reserve. This is a checkpoint policy, not a billing ceiling.

Only quota waits automatically retry. A user pause survives ticks. Normal agent return, a time limit, an unresolved decision or a failure stops for inspection. A completion phrase never establishes verified delivery or human acceptance. Review the branch, actual check results and independent review reports before continuing or merging. No push, deployment or main merge is authorised.

Private `runtime/` holds state, attempt/model/session identities, logs and a branch/worktree checkpoint. Sandcastle preserves dirty worktrees and named branches. A usable captured session may resume; otherwise the next quota retry inspects preserved work and makes a fresh handoff. The readiness experiment proves resuming the **last successfully captured session** after an interrupted run; it does not prove that every interruption captures that interrupted conversation.

The exclusive worker lock is deliberately not reclaimed automatically after a crash: a Docker agent might still be alive. Inspect `worker.json` and `active-sandbox.json`, the controller PID, Docker container and branch/worktree first. Stop any surviving owned container, then remove only the stale lock. A saved `running` phase subsequently stops for human inspection. Never delete worktrees or reset branches to recover. Short metadata-lock leftovers also require inspection.

## Verification

From `.sandcastle`, run `npm test` and `npm run typecheck`. CLI tests cover saved pause, reserve/reset decisions, unknown quota, scope/readiness gates and the uninstalled Windows entry point. Synthetic quota is accepted only by read-only `quota --input FILE`; it cannot arm or tick. A separate live `probe` is mandatory before unattended dispatch. Its fixture review and recovery are capability evidence, not delivery of application tickets or proof of resident usefulness.

Specification and execution evidence: [issue #16](https://github.com/justinvic19/street-flux/issues/16). APIs: [Sandcastle](https://github.com/mattpocock/sandcastle), [Codex app-server](https://developers.openai.com/codex/app-server/).
