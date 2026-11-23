> Historical record, archived 2026-11-22. This preserves the pre-migration workflow, including its then-current progress and authorisation statements; it is not active instruction or fresh authorisation. See [the current workflow](workflow.md) and [migration record](plans/0003-matt-pocock-migration.md).

# Development workflow

This is the project-wide orientation for StreetFlux. [AGENTS.md](../AGENTS.md) governs how work is performed; each feature plan holds its decisions, progress, verification evidence and unresolved questions. Update the current position when the stage changes, not after every discussion.

## Apply with judgment

The stages below are a guide, not mandatory gates or a fixed sequence. Start from the current request, existing decisions, available evidence and actual uncertainty. Combine, skip or revisit stages when useful; do not repeat settled discovery or invent work merely to complete the table. This flexibility does not waive explicit user instructions or the requirements in AGENTS.md.

Scale the process to the change. A documentation correction may need only an edit and a link check. A defect in agreed behaviour may need diagnosis, a regression test, a fix and relevant verification, without new product discovery or architecture comparison. A substantial feature with uncertain data may need feasibility work before design. Use the subagent loop below for substantial planned implementation; small corrections do not need a team. The user may choose inline execution. Research and design depth follow uncertainty and the cost of being wrong.

Make routine, reversible process choices without seeking permission to skip a stage. Explain consequential changes of direction briefly in the active plan when one exists. Create no extra plan, ADR, interview or review solely to satisfy this workflow.

## Current position

Workflow update (2026-11-08): a [concise process proposal](plans/0002-harness-workflow.md) is being reviewed. It adapts task-level subagent reviews to StreetFlux's existing stop-after-slice rule. The user's preferred checkpoint granularity remains under discussion. This documentation work does not start another application slice or retrospectively establish independent review of the first slice.

As of 2026-11-08: **first authorised working slice implemented and inspected by the user; independent review and scoped fixes now authorised and in progress.** Feedback about fuller street-map context, Reading-specific coverage and clearer document-to-geometry provenance remains recorded for later planning. The active plan records review findings, test evidence and fixes. The application and workflow were committed locally at the user's explicit request before that inspection; this review round must stop for inspection without commits or pushes.

- Project foundations and initial research are recorded.
- The first resident experience has an agreed outcome and main scope decisions; resident demand has not been validated.
- Friar Street enhancements, Broad Street Mall and the Hexagon Studio Theatre are accepted as initial data, subject to evidence limitations.
- The user confirmed review and commit of the [design checkpoint](design/2026-11-01-three-case-specification.md). This does not settle recommended control/timing semantics or resolve mall status, theatre issued variation, form operation, precise geometry, rights or interactive/resident checks.
- The [technology comparison](research/2026-11-01-technology-options.md) and [architecture](architecture.md) recommend React/TypeScript, Vite, Leaflet and local reference data, with source interpretation separate from shared rules. Multiple UK locations and ongoing ingestion/history remain the direction; no national framework is proposed now.
- The user confirmed committing the architecture/technology and first-slice planning documents. The proposed first slice covers all three cases through map/list, evidence/history and participation; interactive filters follow after remaining semantics are agreed. Committing the recommendations does not turn every proposed detail into an accepted rule.
- The user has now accepted React + TypeScript + Vite, Leaflet and checked local OSM geometry, and authorised the three-case first slice. Interactive time/status filters follow in a separate slice; the earlier planning-only constraint has ended for this slice.
- The first slice is implemented: three-case map/list, evidence/history/timing/uncertainty, approximate geometry and participation. Verification and remaining evidence/accessibility gaps are in the active plan. Python remains unavailable; supplementary checks do not replace its execution.
- Next: complete verification and independent recheck of confirmed defects within the existing slice, then stop for user inspection. Do not start the geometry-provenance slice, filters, new services or deployment. The user's one-off request for the two existing local commits does not change the default manual-commit rule.
- Active tracker: [First resident experience plan](plans/0001-first-development.md).
- Confirmed and prospective skill use is recorded in the plan's [stage and skill audit](plans/0001-first-development.md#stage-and-skill-audit-2026-11-02). Skills are selected for the task, not required mechanically at every stage.

## Stages

| Stage | Work and intended outcome |
| --- | --- |
| 1. Project foundations and initial research | Establish the brief, working instructions, glossary, evidence rules and initial research. Separate user decisions from hypotheses. |
| 2. Product discovery and feature scoping | Agree who the experience serves, their problem, intended outcome and scope boundaries. Preserve settled preferences. |
| 3. Research and feasibility | Inspect relevant code paths, tests, real examples, source availability/reuse and geometry. Record evidence, contradictions and unknowns using the research criteria below; then define observable acceptance examples. |
| 4. Architecture and technology | Compare realistic approaches for maintenance, testability, provenance and cost. Reuse an existing stack where appropriate; otherwise select the smallest suitable one. Update architecture documentation; create an ADR only for significant, costly-to-reverse trade-offs. |
| 5. Discuss design and plan one slice | Present the short human review section of the plan. Discuss consequential alternatives and assumptions before implementation. Define one inspectable outcome, acceptance examples, task interfaces and verification. Reuse prior decisions and authorisation. |
| 6. Implement one slice using TDD | Observe a meaningful failure through a public interface, implement the behaviour, then refactor with tests green. Use independently specified or checked expected results. |
| 7. Inspect the application and code | Inspect browser behaviour where applicable, accessibility, evidence presentation, code quality and fit with the intended resident experience. |
| 8. Fix defects or revise requirements | Diagnose defects and add meaningful regression coverage. For requirement changes, update scope and acceptance examples before adjusting implementation; revisit earlier stages when necessary. |
| 9. Independent review | Review each implementation task for specification compliance and code quality, then use a fresh reviewer for the whole slice. Resolve material findings through stage 8 and verify fixes. Reviews complement executable checks and browser inspection. |
| 10. Final verification and manual commit | Run relevant checks after fixes, record outcomes and material gaps, then stop for the user's inspection. The user commits manually; the agent does not commit or push. |
| 11. Resident validation and iteration | Check whether residents understand changes, uncertainty and participation routes. Begin with an early prototype where useful; feed findings back into discovery and scope. |

## Working loop

A **slice** delivers one working outcome the user can inspect. A **task** is a bounded implementation step within it, with its own observable acceptance check; it need not be useful alone. For example, a slice could let a resident select a proposal from a list and read its evidence. Tasks could validate its data, build selection, and integrate the evidence view. This is an illustration, not a new StreetFlux scope decision. The smaller test cycles inside a task are not human review checkpoints.

The recommended human checkpoints are agreement on the short design/plan and inspection of each working slice. The existing stop-after-slice rule stays in force while the user considers whether to inspect every task instead. Split a proposed slice before implementation if it combines independently useful outcomes or would be hard to explain and inspect in one sitting. Separate generated dependency/data volume from authored behaviour when assessing review effort; a line count alone is not the boundary.

1. **Coordinator prepares the task.** Read the accepted plan and inspect the working tree. Preserve existing changes. Before the implementer starts, capture the task's starting file state, including untracked files, so reviewers can distinguish its changes from pre-existing work. Never manufacture commits or discard changes to obtain a clean review diff. Give the implementer the task outcome, accepted examples, source/fixture references, relevant modules and interfaces, allowed edit scope, dependencies, commands and stop conditions. Use a fresh context with these references, rather than the entire conversation. Include unresolved evidence gaps and prior task decisions.
2. **Implementer owns tests, code and refactoring.** Read local `tdd` and relevant design guidance. Observe a meaningful failure through the agreed public interface, implement just enough, then simplify with tests green. Repeat for the task's behaviours. Do not write all tests for the slice in advance or derive expected facts from the implementation. Return changed files, failure/pass evidence, decisions, concerns and a self-review.
3. **Independent task reviewer checks two things.** First, compliance with the accepted examples, source evidence and scope; second, correctness, readable design and maintainability. Inspect the actual changes, tests and relevant surrounding code, not only the implementer's report. Both checks may be done by one fresh reviewer. Findings identify a location, observable problem, severity and required verification; preferences without a concrete benefit are not blocking defects.
4. **Implementer fixes; reviewer rechecks.** Route valid findings back to the implementer, adding a failing regression example for a behavioural defect and rerunning affected checks. Do not weaken accepted expectations to obtain a pass. The coordinator records the disposition of each finding and verifies the reviewer's response. If two repair rounds do not resolve a finding, diagnose the underlying cause or task design before continuing; do not silently waive material issues or loop indefinitely. Ask the user only when a material choice or scope change is needed.
5. **Coordinator records the task and continues within this slice.** Record concise progress in the active plan, including who implemented/reviewed, checks and unresolved findings. A new implementer gets the next bounded task with updated context. Keep writers sequential in the shared tree; independent read-only research can run in parallel when useful.
6. **Fresh final reviewer examines the whole slice.** Review interactions across tasks, domain/source invariants, maintainability, accessibility evidence and omissions against the accepted plan. Give this reviewer the full slice change set, acceptance criteria, source references and verification record, including pre-existing changes on which the slice depends. Route fixes through the same test/refactor/recheck process. A final review is not a summary of earlier approvals.
7. **Verify, record and stop.** Run relevant final checks after fixes, inspect changed UI, and present what works, key design decisions, review findings resolved or open, commands/results, limitations and a short inspection order. Stop for user inspection and manual commit. Do not advance to another slice, publish, commit or push.

The coordinator remains responsible for integration and evidence; spawning a reviewer is not proof of correctness. If independent agents are unavailable, record that limitation and present the work as self-reviewed, with independent review outstanding. Do not mark it independently reviewed or silently skip the agreed review requirement.

Verification happens throughout the work. Passing technical checks does not establish resident usefulness; resident validation need not wait until every feature is complete. Documentation checkpoints can be reviewed and committed between any stages.

## Research that supports a decision

Research already exists in stages 1 and 3 and in `docs/research/`. Use it to answer the uncertainties that could change the chosen outcome, design or test expectations. Reuse checked work while checking whether its dates and scope still apply. For a substantial uncertainty:

- Start with a precise question and what decision it affects. Inspect relevant repository instructions, code paths, dependencies and tests before proposing a replacement design. Trace beyond the first matching file when downstream behaviour matters.
- Prefer primary evidence. Record a source URL or file/section, relevant version/date, what was actually inspected, the finding and its limits. Distinguish checked facts, source assertions, interpretations, user decisions and synthetic examples.
- Look for counterexamples and conflicting evidence. For a consequential conclusion, have a separate reader challenge it against the original evidence, or independently reproduce it. Agreement between agents reading the same unsupported summary is not corroboration.
- Keep missing evidence visible. State how uncertainty changes scope or presentation, and which uncertainty must be resolved before implementation. More sources do not automatically mean better research.
- Finish with a compact decision brief: question; findings with locators; contradictions/unknowns; recommendation and alternatives; what would change the recommendation. Link supporting detail instead of copying raw search logs into the plan.

Research is sufficient when the next slice has defensible expected behaviour and no unresolved uncertainty that could materially invalidate its approach. An explicitly accepted, visibly labelled evidence gap can remain; an invented fact cannot. Show the user the pivotal findings and assumptions before they become a design commitment. Revisit research when reviews or experiments contradict them. These practices increase the chance of useful research; they do not guarantee it.

## Design discussion and the human plan

Use the [short plan template](plans/TEMPLATE.md). Keep the human review section roughly one screen to one page: outcome, included/excluded scope, decisive evidence/unknowns, recommended design and why, observable acceptance examples, and the next inspection point. Put detailed research elsewhere and execution records below it. Keep current status and next action easy to find; preserve historical decisions without presenting them as current blockers.

Before implementation, discuss consequential choices in small rounds, normally one to three questions at a time. Describe the resident experience in plain language; use a small sketch or example where it clarifies behaviour. Compare plausible alternatives when there is a real choice, explain their costs, and update the proposal as the user responds. Thoroughness means resolving important uncertainty, not a mandatory long interview or revisiting settled preferences. Record acceptance separately from recommendations; plan agreement does not by itself authorise deployment or a further slice.

For module design, use local `codebase-design`: describe what callers must know, what complexity the module hides, and where likely changes will concentrate. Explore another interface when that exposes a meaningful trade-off. Keep Reading/source interpretation and map details out of shared rules. Tests exercise the public interface; synthetic tests do not establish source truth.

## Refactoring and maintainability

Refactoring is explicit in every green TDD cycle, in task review, and in the final slice review. The implementer checks whether names reveal intent, knowledge is duplicated, callers must coordinate hidden ordering rules, or a simple change spreads unnecessarily. Simplify the relevant design while preserving behaviour and rerun affected checks. Record a meaningful refactoring decision briefly; doing no refactoring is valid when the design is already clear.

Use `codebase-design` for deep modules and simple interfaces. Do not equate maintainability with tiny functions, many files, speculative adapters, or an arbitrary line limit. Comments should explain important intent and constraints. The installed `improve-codebase-architecture` is a separate, explicitly requested architecture survey; it is not required for routine refactoring. Broader changes outside this slice become follow-up work unless the user expands scope.

## Improve the harness from observed failures

The accepted plan, evidence and design guidance steer work before coding. Tests, data validation, lint, type/dependency checks, browser inspection and independent reviews provide feedback. Use the real commands in [README](../README.md); the Python harness checker only checks documentation and skill integrity. Prefer executable checks for rules that can be checked mechanically, with semantic reviews for judgement that tests cannot settle.

When a failure recurs, improve the relevant guidance or check and record why. Judge the process by escaped defects, unresolved review findings, rework and the user's ability to understand the result, not the number of agents or documents. This is an agent-followed workflow, not a newly installed scheduler, hook or background service.

## Where progress belongs

- This file: reusable stages, current position and the active-plan link.
- [Feature plans](plans/): feature decisions, completed work, verification evidence, unresolved issues and next actions.
- [Research](research/): findings, source references and evidence limitations.
- [Glossary](../GLOSSARY.md): settled domain meanings only.
- [Architecture](architecture.md): current design direction; significant trade-off records belong in `docs/adr/` when needed.

Keep detailed progress in the active plan rather than duplicating it in a second project log.
