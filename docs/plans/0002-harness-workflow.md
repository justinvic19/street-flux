# Smaller reviews and a clearer implementation loop

Status (2026-11-08): documentation proposal for user inspection; no application work in this change.
Next action: inspect this proposal and settle the preferred human checkpoint granularity.

## Human review

**Outcome:** understand and influence the design before code, then inspect one manageable working result after agents have tested and reviewed it.

**Proposed loop:** targeted research → short design discussion/plan → one authorised slice → implementer and independent review for each task → fresh whole-slice review → human inspection. Tests, implementation and refactoring belong together in every task. There is no automatic advance into another slice.

**Slice versus task:** a slice is a working result, such as selecting a proposal from a list and reading its evidence. A task is a necessary step, such as validating that data or connecting selection to the evidence view. A task can be reviewed by an agent without being useful for the resident by itself.

**Recommendation:** discuss the plan first and inspect each small slice, letting agents handle its task/fix loops. Inspecting every task offers more intervention but requires reviewing internal steps and more interruptions. The user has asked about this distinction; neither option is newly recorded as accepted. The existing stop-after-slice rule remains in force.

**Research:** make pivotal claims traceable to inspected evidence, challenge contradictions, and show the unknowns that could change the design. StreetFlux already had research stages; this proposal makes their output and readiness criteria explicit. Agent agreement alone is insufficient.

**Design and refactoring:** use existing `codebase-design` for simple interfaces that hide complexity; refactor with tests green and review the whole slice for change spread, duplication and clarity. A broad architecture survey remains optional and explicitly requested.

**Scope:** update project instructions and workflow, supply a short reusable plan template, preserve prior implementation/audit records. No new orchestration framework, application changes, vendored skill modifications, services, deployment, commits or pushes.

**Acceptance:** a future agent can identify what is authorised, research a material uncertainty, hand off a bounded task, route findings back for fixes, record evidence honestly, and stop at the human checkpoint. The user can review the outcome and consequential design choices without reading a long execution diary first.

## Research and design basis

Sources inspected 2026-11-08. These are design inputs, not proof that this workflow will improve StreetFlux; upstream `main` documents may change. No upstream orchestration skill was installed or executed.

- [Superpowers subagent-driven development](https://github.com/obra/superpowers/blob/main/skills/subagent-driven-development/SKILL.md): fresh implementers, task reviews and a broader final review. StreetFlux adapts this to one authorised slice and preserves manual commits and human decisions on material ambiguity. Its continuous execution and agent commit policies do not govern this project.
- [Birgitta Böckeler, Harness engineering for coding agent users](https://martinfowler.com/articles/harness-engineering.html): combine guidance before action with feedback from checks/reviews; improve controls when failures recur. This supports using both accepted plans and executable verification rather than adding roles alone.
- [HumanLayer, Getting AI to Work in Complex Codebases](https://github.com/humanlayer/advanced-context-engineering-for-coding-agents/blob/main/ace-fca.md): research, planning and focused context handoffs place human attention before costly implementation. The article includes an unsuccessful investigation; its experience reports do not establish a guaranteed productivity improvement.
- [John Ousterhout, A Philosophy of Software Design](https://web.stanford.edu/~ouster/cgi-bin/book.php) is the book referred to in discussion. The then-local [codebase-design](https://github.com/justinvic19/street-flux/blob/eebb52e249d3eb177c72a0037b0e51d9c87e3872/.agents/skills/codebase-design/SKILL.md) supplied the concrete interface/depth vocabulary used here; it is an adaptation, not a complete implementation of the book. This pinned historical link replaces the retired local copy.

Choices: keep one coordinator and sequential implementers; a task reviewer covers both specification and quality; a fresh reviewer checks the whole slice. Separate permanent test-writing and implementation roles would split the feedback loop without a demonstrated need. Research specialists can be used for independent questions. Keep the active plan as the record rather than introduce a second ledger or external tracker.

## Progress and verification

- Inspected working tree before edits; existing first-slice implementation and documentation updates preserved. The first slice remains awaiting human inspection, with no retrospective independent code-review claim.
- Used local `codebase-design` for design/refactoring criteria; consulted local `tdd` to preserve the public-interface red/green/refactor loop. No application TDD cycle or architecture survey performed for this documentation change.
- Updated [workflow](../workflow.md), [project instructions](../../AGENTS.md) and [harness notes](../harness.md); added [plan template](TEMPLATE.md). Detailed first-slice evidence remains in [its plan](0001-first-development.md).
- Independent documentation reviewer: `/root/workflow_review`, given a fresh, bounded context; reviewed these six document scopes against the saved initial versions. No blocking findings. One low-severity improvement moved task-baseline capture before the implementer starts, making attribution of existing uncommitted work clearer. The reviewer rechecked this fix and confirmed it resolved, with no further findings. This is documentation review only, not application review or a completed implementation-loop trial.
- Verification: `git diff --check` passed; `node .local/check-harness.mjs` passed supplementary checks for 21 pinned files, 6 skill entrypoints and 24 Markdown files. `python scripts/check_harness.py` could not start because Python is unavailable; it is not claimed passed. File hashes against the initial working-tree inventory confirmed only the four intended existing documentation files changed, with the two new plans added. No application verification rerun for this documentation-only change.

Remaining gaps: checkpoint preference is still under discussion; the new implementation loop has not yet been exercised on an application task. Evaluate its review burden and usefulness on the next authorised slice before expanding it.

## Local commit handoff (2026-11-08)

- The user explicitly requested local commits for the current diff, overriding the usual manual-commit rule for this operation only. No push or further implementation was authorised.
- Separated the application and its verification records into `6d0501e` (`feat: add three-case Reading map and evidence explorer`). The workflow changes form the following documentation commit. Saved pre-workflow document versions allowed the mixed files to be split without overwriting working files or losing the earlier stage/skill audit.
- Reran `npm.cmd test` (7 passed), `npm.cmd run lint` (including dependency checks), and `npm.cmd run build` (including data validation, type-check and runtime notices); all passed. Application files matched the staged versions. Browser tests were not rerun for commit organisation; their earlier results and limitations remain in the first-slice plan.
- This commit organisation does not establish human acceptance of the application or settle the checkpoint preference. Next action remains user inspection; no further slice started.
