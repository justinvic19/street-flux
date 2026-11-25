# Development workflow

StreetFlux uses the official Matt Pocock Codex plugin's workflow. [AGENTS.md](../AGENTS.md) supplies project constraints; upstream skills supply orchestration. Keep upstream skill files unmodified during the baseline experiment.

## Current position

As of 2026-11-25, the user accepted the first local pilot slice after technical close-out. The [first-slice record](plans/0001-first-development.md) records the completed Standards/Spec reviews, resolved defects, passing checks and retained pilot limitations. Its delivery loop is closed; the next step is discussing a new bounded outcome using existing product context and feedback. No new feature implementation or deployment has started.

The [migration runbook](../.agents/StreetFlux-Matt-Pocock-Harness-Migration-and-Hybrid-Model-Runbook.md) setup through Phase 4 is committed in `57fee17`; GitHub Issues is configured. The [migration record](plans/0003-matt-pocock-migration.md) preserves setup evidence and runtime limitations. The subsequent application close-out is separate from the migration and does not authorise a real implementation benchmark or local/hybrid model experiments.

The first Reading map/list slice already exists. Its [plan](plans/0001-first-development.md), [design checkpoint](design/2026-11-01-three-case-specification.md) and [technology research](research/2026-11-01-technology-options.md) retain decisions and evidence. Their dated progress and authorisation statements do not resume that work. Filters, further geometry work, resident validation and unresolved source questions require their own current scope decision.

The [previous workflow](workflow-legacy-2026-11-22.md) preserves the complete pre-migration text, including previously uncommitted work. The [2026-11-08 process proposal](plans/0002-harness-workflow.md) and [old plan template](plans/TEMPLATE.md) are historical records, not active orchestration requirements.

## Upstream route

Use existing knowledge and the user's request to choose the relevant entry point. Do not repeat settled discovery or create documentation merely to fill a process stage.

| Need | Upstream skill and outcome |
| --- | --- |
| Unresolved product or design questions | `/grill-with-docs` uses existing documents to resolve consequential uncertainty. |
| Agreed work to specify | `/to-spec` captures an inspectable outcome, scope and observable acceptance examples. |
| Work to divide | `/to-tickets` records bounded tickets and their dependencies in the configured tracker. |
| One authorised ticket | `/implement` uses TDD, review and a local commit on the experiment branch. |
| An authorised multi-ticket spec | `/implement-spec` manages the dependency graph with fresh implementers in separate worktrees and merges to an integration branch. |
| Workflow guidance | `/ask-matt` explains upstream practice. |

The setup skill writes configuration under `docs/agents/`; [harness notes](harness.md) explain installation and readiness checks. A skill present on disk is not proof it is discoverable or executable in the intended runtime. Do not describe sequential execution as a successful parallel orchestration test.

GitHub Issues is the new spec/ticket tracker. Keep progress, verification, unresolved findings and next actions with that work instead of duplicating it in mandatory local feature plans. Use repository research, glossary and ADR files as context pointers. Existing plans remain useful evidence; the migration record is a bounded setup record, not a new parallel tracking framework.

Upstream local commits and integration-branch merges can proceed within authorised experiment work. Preserve pre-existing work and use separate worktrees for concurrent writers. Human inspection and explicit approval are required before merging into `main`; pushes, direct changes to `main` and deployment also require explicit approval. Migration authorisation ended at Phase 4; the subsequent first-slice close-out ends at human inspection, not another feature.

## Evidence, design and verification

Before implementation, establish the outcome, scope boundary, decisive evidence/unknowns, design choice and independently specified acceptance examples. Reuse accepted decisions; return unresolved material choices to the user. During planning, do not implement application code.

Research should answer a precise question that could change the decision. Inspect relevant repository code, tests and downstream behaviour. Prefer primary sources and record source URL or file/section, date/version, what was inspected, findings and limits. Distinguish checked facts, source assertions, interpretations, user decisions and synthetic examples. Seek counterexamples; for consequential conclusions, use an independent reading or reproduction when appropriate. Keep gaps and contradictions visible rather than converting unsupported claims into requirements.

Use simple interfaces that hide relevant complexity. Keep Reading/source interpretation and map details outside shared domain rules. Test meaningful behaviour through public interfaces, observe a relevant failure, and refactor with tests green. Expected results come from accepted examples or checked evidence, not the implementation itself. Synthetic tests do not establish source truth. Avoid speculative abstractions and process-only tests or documents.

Run relevant commands from [README](../README.md), inspect changed UI in a browser where applicable, and review correctness, domain/source invariants, understandable interfaces, accessibility and scope. Record actual execution and material gaps, including which agents reviewed what. Do not describe self-review as independent review or an unrun check as passed. Upstream review does not replace human acceptance or resident validation.

Keep domain meanings in [GLOSSARY.md](../GLOSSARY.md), significant costly-to-reverse decisions in `docs/adr/`, and evidence in [research](research/). Judge the experiment by useful outcomes, escaped defects, rework, token/time evidence and the user's ability to follow the changes. Do not add another custom coordinator/reviewer loop or modify upstream skills during the baseline trial.
