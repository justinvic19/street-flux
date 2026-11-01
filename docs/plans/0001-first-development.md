# First development on the map

Status: proposed; implementation has not started.

Planning status (2026-11-01): reopen the first-experience scope before choosing a site or stack. The title and one-development examples below preserve a prior proposal; they do not record an agreed product decision.

## Outcome and scope

A resident selects one Reading development and understands the proposal, its evidence, and the reliability of its location. Begin with one manually checked record. Broad ingestion, accounts, 3D, and speculative imagery are outside this slice.

Reading is the pilot for eventual UK support. Keep Reading/location and council-specific ingestion logic separate from the shared model and core pipeline. Nationwide coverage and additional council integrations are outside this slice.

## Acceptance examples

- Selecting the development opens a readable detail panel with the proposal description, supported status, relevant date, and source link.
- An approved but unbuilt proposal is not presented as completed.
- An approximate location is visibly labelled; absent geometry is not silently fabricated.
- The source evidence remains reachable from the detail panel.
- The core selection and detail interaction works by keyboard and in a narrow viewport.

## Proposed test interfaces

These interfaces are candidates, not previously approved implementation decisions.

- Record validation/normalization: catches lost provenance, invalid status interpretation, and geometry metadata omissions; does not prove that a source is true.
- Resident-facing map/detail interaction: catches selection and evidence-display regressions; does not establish coordinate accuracy by itself.

Resolve the actual interface shape alongside stack selection. Expected records should be independently checked against the source.

## Next steps

1. Use the recovered research handoff and reconciliation to agree the resident problem and first-experience scope, including the participation outcome, before choosing the site/source and establishing reuse conditions.
2. Choose the smallest suitable stack and map interaction; record the reasons here.
3. Prepare the checked fixture and define the first public interface.
4. Deliver one failing behaviour test, implementation, and green-test refactoring cycle at a time.
5. Inspect the UI and run build, relevant automated tests, and dependency checks.
6. Update this plan with results and unresolved issues, then stop for the user's inspection. The user commits manually; do not commit or push.

## Decisions and evidence

The UK expansion goal and Reading pilot scope are agreed. Detailed first-slice requirements remain proposed. Planning changes documentation only; application implementation begins with an agreed slice.

## Progress and verification

- Updated the working preferences, project brief, and architecture direction to record the Reading pilot, eventual UK support, and ingestion boundaries.
- Application implementation has not started. No application checks or resident validation have been performed.
- Documentation harness verification: `python scripts/check_harness.py` passed on 2026-11-01 (6 skills, 21 pinned files, 14 Markdown files checked). This validates the harness, not application behaviour.

## Unresolved issues and next action

The resident problem, differentiation, geographic extent, first site/source, reuse conditions, application stack, and detailed interaction remain unresolved. Broad Street Mall redevelopment and Friar Street enhancements (a street/corridor case) are discussion candidates only.

Next action: brainstorm the first resident experience using the recovered handoff. Settle the primary resident problem, the role of civic participation, coverage and observable acceptance examples; then assess source feasibility. Planning only: no application code, commits, or pushes.

### Research handoff reconciliation (2026-11-01)

- Read the user-supplied [earlier discussion handoff](../research/StreetFlux-research-handoff-2026-11-01.md) and updated the [reconciliation note](../research/2026-11-01-first-experience.md). This resolves the missing-discussion blocker noted below; the original transcript and PDFs were not inspected.
- Carried forward its recorded user preferences: Town Centre Vision 2040 as the initial research case, visual exploration and civic participation equally important, resident usefulness and technical learning equally important, and interest in area-based representation.
- Identified Friar Street as street enhancements, not one of the building applications in the earlier baseline check. The two-case prototype remains a prior assistant recommendation; the first slice is still unselected.
- External source claims were not re-audited. Current participation opportunities, source rights, geometry and scheme status require targeted verification once relevant to the chosen slice.
- Verification: attempted `python scripts/check_harness.py` and fallback `py scripts/check_harness.py`; neither interpreter command is available in this shell, so the harness did not run. No application code or application checks.

### First-experience discussion (2026-11-01)

- Explicit user direction: Reading pilot, eventual UK support, separate council/location ingestion, no nationwide implementation now; revisit the first useful experience and consider geographic extents and two contrasting examples without selecting them.
- Prior proposals, not user decisions: one development, one checked record, map selection/detail panel, manual curation, and deferral of history/comparison/3D. Reassess these against the chosen resident problem.
- Hypothesis to test: residents benefit from understanding what is changing in a familiar area, what is supported by evidence, and what remains uncertain. This is not validated demand or a demonstrated competitive gap.
- Candidate interactions: explore a bounded area, select a proposal, inspect dated evidence, and distinguish documented changes from hypothetical futures. History/comparison depends on the selected problem and available evidence.
- Terminology pending: distinguish a resident's exploration area, the map's visible extent, and the area with checked coverage from a proposal's site boundary or impact area. Do not add an ambiguous generic 'extent' to the glossary yet.
- Hypothetical stress test: several unrelated proposals along one street should not become one proposal merely because they share an exploration area. A proposal crossing that area may still be relevant; inclusion rules remain open.
- Research reconciliation and limitations: see [research note](../research/2026-11-01-first-experience.md).
- Verification: `python scripts/check_harness.py` passed on 2026-11-01 after planning updates (6 skills, 21 pinned files, 15 Markdown files). Primary-source baseline checks are recorded in the research note; no application checks or resident testing ran. The missing earlier analysis prevents full reconciliation.
