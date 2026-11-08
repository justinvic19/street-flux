# Development workflow

This is the project-wide orientation for StreetFlux. [AGENTS.md](../AGENTS.md) governs how work is performed; each feature plan holds its decisions, progress, verification evidence and unresolved questions. Update the current position when the stage changes, not after every discussion.

## Apply with judgment

The stages below are a guide, not mandatory gates or a fixed sequence. Start from the current request, existing decisions, available evidence and actual uncertainty. Combine, skip or revisit stages when useful; do not repeat settled discovery or invent work merely to complete the table. This flexibility does not waive explicit user instructions or the requirements in AGENTS.md.

Scale the process to the change. A documentation correction may need only an edit and a link check. A defect in agreed behaviour may need diagnosis, a regression test, a fix and relevant verification, without new product discovery or architecture comparison. A substantial feature with uncertain data may need feasibility work before design. Compare architectures only when there is a meaningful design choice; request independent review only when warranted and explicitly authorised.

Make routine, reversible process choices without seeking permission to skip a stage. Explain consequential changes of direction briefly in the active plan when one exists. Create no extra plan, ADR, interview or review solely to satisfy this workflow.

## Current position

As of 2026-11-02: **first authorised working slice implemented and locally verified (stages 6–10); stopped for user inspection and manual commit.**

- Project foundations and initial research are recorded.
- The first resident experience has an agreed outcome and main scope decisions; resident demand has not been validated.
- Friar Street enhancements, Broad Street Mall and the Hexagon Studio Theatre are accepted as initial data, subject to evidence limitations.
- The user confirmed review and commit of the [design checkpoint](design/2026-11-01-three-case-specification.md). This does not settle recommended control/timing semantics or resolve mall status, theatre issued variation, form operation, precise geometry, rights or interactive/resident checks.
- The [technology comparison](research/2026-11-01-technology-options.md) and [architecture](architecture.md) recommend React/TypeScript, Vite, Leaflet and local reference data, with source interpretation separate from shared rules. Multiple UK locations and ongoing ingestion/history remain the direction; no national framework is proposed now.
- The user confirmed committing the architecture/technology and first-slice planning documents. The proposed first slice covers all three cases through map/list, evidence/history and participation; interactive filters follow after remaining semantics are agreed. Committing the recommendations does not turn every proposed detail into an accepted rule.
- The user has now accepted React + TypeScript + Vite, Leaflet and checked local OSM geometry, and authorised the three-case first slice. Interactive time/status filters follow in a separate slice; the earlier planning-only constraint has ended for this slice.
- The first slice is implemented: three-case map/list, evidence/history/timing/uncertainty, approximate geometry and participation. Verification and remaining evidence/accessibility gaps are in the active plan. Python remains unavailable; supplementary checks do not replace its execution.
- Next: user inspection. Do not begin filters or provision/deploy services. No commits or pushes performed; the user commits manually.
- Active tracker: [First resident experience plan](plans/0001-first-development.md).
- Confirmed and prospective skill use is recorded in the plan's [stage and skill audit](plans/0001-first-development.md#stage-and-skill-audit-2026-11-02). Skills are selected for the task, not required mechanically at every stage.

## Stages

| Stage | Work and intended outcome |
| --- | --- |
| 1. Project foundations and initial research | Establish the brief, working instructions, glossary, evidence rules and initial research. Separate user decisions from hypotheses. |
| 2. Product discovery and feature scoping | Agree who the experience serves, their problem, intended outcome and scope boundaries. Preserve settled preferences. |
| 3. Feasibility and concrete scope | Check real examples, source availability and reuse, geometry and visual conventions. Define concrete coverage and observable acceptance examples. |
| 4. Architecture and technology | Compare realistic approaches for maintenance, testability, provenance and cost. Reuse an existing stack where appropriate; otherwise select the smallest suitable one. Update architecture documentation; create an ADR only for significant, costly-to-reverse trade-offs. |
| 5. Plan deliverable slices | Refine the active plan into small working vertical slices with acceptance examples, test interfaces and verification. Architecture and slice planning may inform each other. |
| 6. Implement one slice using TDD | Observe a meaningful failure through a public interface, implement the behaviour, then refactor with tests green. Use independently specified or checked expected results. |
| 7. Inspect the application and code | Inspect browser behaviour where applicable, accessibility, evidence presentation, code quality and fit with the intended resident experience. |
| 8. Fix defects or revise requirements | Diagnose defects and add meaningful regression coverage. For requirement changes, update scope and acceptance examples before adjusting implementation; revisit earlier stages when necessary. |
| 9. Independent review | When explicitly requested, use a separate review agent to examine correctness, evidence handling, maintainability and scope. Resolve material findings through stage 8. This complements tests and inspection. |
| 10. Final verification and manual commit | Run relevant checks after fixes, record outcomes and material gaps, then stop for the user's inspection. The user commits manually; the agent does not commit or push. |
| 11. Resident validation and iteration | Check whether residents understand changes, uncertainty and participation routes. Begin with an early prototype where useful; feed findings back into discovery and scope. |

## Working loop

For implementation, use the relevant parts of stages **6–10 for each agreed slice**, stopping for the user's inspection before starting another as required by AGENTS.md. Fixes are needed when defects or changed requirements arise; independent agent review is optional and explicitly requested, not automatically spawned. Return to discovery, feasibility or design when new evidence warrants it, rather than restarting the whole workflow.

Verification happens throughout the work. Passing technical checks does not establish resident usefulness; resident validation need not wait until every feature is complete. Documentation checkpoints can be reviewed and committed between any stages.

## Where progress belongs

- This file: reusable stages, current position and the active-plan link.
- [Feature plans](plans/): feature decisions, completed work, verification evidence, unresolved issues and next actions.
- [Research](research/): findings, source references and evidence limitations.
- [Glossary](../GLOSSARY.md): settled domain meanings only.
- [Architecture](architecture.md): current design direction; significant trade-off records belong in `docs/adr/` when needed.

Keep detailed progress in the active plan rather than duplicating it in a second project log.
