> Retired template, 2026-11-22. Preserved for interpreting historical plans; the roles, tracking and manual-commit instructions below are not active requirements. New work uses upstream `/to-spec` and `/to-tickets` with GitHub Issues. See [the current workflow](../workflow.md). Do not create a parallel plan from this template for new upstream work.

# <One working outcome>

Status/date: draft / accepted / implementing / reviewing / awaiting human inspection.
Authorisation: what the user has agreed; what remains a recommendation.
Next action: one concrete step and who owns it.

## Human review

- **Outcome:** who can do what after this slice, and why it matters.
- **Scope:** included behaviour; explicit exclusions; the point at which work stops.
- **Evidence and unknowns:** link decisive checked findings; distinguish assumptions and synthetic examples. Say which unknowns block work and which remain visibly qualified.
- **Design:** recommended approach, why it fits, and the meaningful alternative/trade-off. Explain the experience before implementation detail.
- **Acceptance examples:** a few concrete inputs/actions and independently specified observable results, including the important failure/uncertainty case.
- **Inspection:** what the user will try and the most useful order for reviewing authored changes.
- **Open choices:** only consequential unanswered questions; record the answer here when settled. Reuse earlier acceptance and implementation authorisation.

Keep this section short enough to discuss in one sitting. Link longer research or design detail; do not turn it into a transcript.

## Tasks and verification

| Task | Behaviour/public interface and expected result | Likely edit scope/dependencies | Check and what it misses | State |
| --- | --- | --- | --- | --- |
| 1 | Specify from accepted evidence/examples | Bounded files/modules; prior task if any | Exact command or inspection | Pending |

Tasks are internal steps within the single outcome above. Use an implementer and independent task review for each, then a fresh whole-slice review. Tests, code and refactoring stay together within each task.

## Execution record

Add concise entries as work happens; never prefill success:

- **Task/date:** actual implementer/reviewer roles or IDs; scope actually changed; skills actually used and why.
- **Test evidence:** meaningful failure observed, subsequent pass, command/result and limits; distinguish checked-source and synthetic expectations.
- **Design/refactoring:** consequential decision and reason; link an ADR only if warranted.
- **Review:** finding/location, disposition, fix and recheck evidence; unresolved findings remain visible.

## Handoff

- Delivered behaviour and key design decisions.
- Final whole-slice review: who, scope, findings and resolution; state if unavailable.
- Actual final commands/inspection and results; distinguish not run from passed.
- Evidence, accessibility and other remaining gaps; blocked/deferred work and why.
- Next action: stop for human inspection; user commits manually. No next slice without authorisation.
