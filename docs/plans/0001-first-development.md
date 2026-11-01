# First resident experience: discover and understand possible change

Status: resident outcome agreed; focused feasibility check completed with explicit gaps; concrete scope recommended for review. Implementation has not started.

Planning status (2026-11-01): the combined resident outcome, early-initiative evidence threshold and curated multi-change coverage are agreed. The three-case recommendation below is not yet a user decision. The earlier one-development scope is superseded. No stack selected.

## Outcome and scope

Agreed outcome: help regular town-centre users discover possible changes to familiar places, understand what is proposed, source-supported timing and uncertainty, and form an informed view with a clear route to participate where one exists. People who already know about a proposal can enter at the understanding stage. Participation need not be the outcome of every visit.

Early planning initiatives should be visible even when detail is limited, with richer presentation where published plans support it. Inventing detailed plausible futures is unnecessary for this first experience. An early initiative requires a dated, attributable source identifying that place for consideration or investigation; only supported detail and geographic precision should be shown. What is documented is described separately from progress towards delivery, without one overall confidence score.

Agreed visual direction: stronger fill follows evidence-supported progress towards delivery, not the amount of published detail. The user proposes pale colour for early initiatives and solid fill or diagonal hatching as possible distinctions. Red for demolition remains a candidate, not an agreed semantic rule. Exact stage mapping, palette, patterns and demolition thresholds await cartographic research and readability checks; no universal convention has been established here.

Agreed coverage: a small, explicitly curated selection of changes across a recognisable part of Reading town centre, with contrasting delivery stages, subject to source feasibility. Coverage is incomplete and must be labelled accordingly: an unmarked place does not imply no planned change. Exact area, cases and record count remain open. This supersedes the isolated one-development scope; ingestion method, accounts, 3D and exact interactions remain scope decisions.

Reading is the pilot for eventual UK support. Keep Reading/location and council-specific ingestion logic separate from the shared model and core pipeline. Nationwide coverage and additional council integrations are outside this slice.

Agreed participation scope: explain what input is requested, by whom, any verified deadline and how to respond through the official route. StreetFlux does not collect comments in this first experience. Distinguish closed opportunities from unverified or unfound routes.

Timing direction from the user: explore a forward window from now to a selected horizon, combined with status filters; this is an idea open to better alternatives, not an approved control design. Do not require a reconstructed future map. Time horizon and delivery status must remain distinguishable: an initiative and a permitted proposal with the same distant target should not appear equivalent. Exact filter rules and status vocabulary remain unresolved.

Agreed time-filter meaning: a source-stated physical-change milestone or period overlaps the selected now-to-horizon window; show which milestone matched and whether its timing is a target or scheduled. Consultation deadlines do not count as physical-change timing. Undated initiatives remain accessible in a separate Timing unknown group, enabled initially, without implying that they fall within the selected window. Permission and delivery progress are separate facts, not one exclusive status ladder. Preserve source categories without silently translating Committed into funded or scheduled. Presets, ongoing work, stale dates and precise status controls remain open.

## Acceptance examples

Spatial scope: Q12 accepted, following the user's preference for the lower-to-medium-risk schematic approach described in the [recovered rights research](../research/StreetFlux-planning-data-and-visualisation-rights-research-2026-11-01.md). Prefer independently generated, evidence-linked indicative areas, connections and simplified forms over faithful architectural reproduction. Describe approximations and assumptions visibly. Detailed layouts and 3D are not prerequisites for this slice. Risk bands are the handoff's contextual assessments, not permissions; source-specific reuse and exact output review remain part of case feasibility. The handoff's disclaimer is draft wording, not approved legal text. No blanket ban on geometry or automatic clearance through a disclaimer is inferred.

History scope agreed: include earlier versions and alternatives where needed to explain a selected change, preserving evidence and supersession relationships without requiring a comprehensive historical map. Distinguish superseded designs from current documented options.

Proposed observable examples for the concrete scope below; not yet implemented or tested:

- From either the map or equivalent list, select each of the three changes and reach its dated evidence, geographic uncertainty and participation context by keyboard and in a narrow viewport.
- Friar Street remains discoverable with Timing unknown enabled; the Vision's 2040 title and consultation deadline do not become a construction date or a fixed pedestrianisation design.
- Broad Street Mall's dated conditional committee resolution is not displayed as verified current permission or construction. Its earlier lapsed permission remains in history; the whole mall is not shaded as scheduled for demolition.
- The theatre's reported construction and spring 2027 opening target are separate claims. Opening is not guaranteed and does not establish a precise construction-completion date.
- Changing a horizon explains the matched milestone. Undated records and past targets with unverified outcomes are visibly separate from positive time matches. Permission and delivery filters remain independent, including Unknown.
- Approximate areas remain labelled approximate even for work underway. Overlap cannot make two early records appear to have stronger delivery evidence. Missing geometry remains missing.
- The Vision invitation explains who seeks which input and its advertised deadline; it is not represented as an open application-comment window for all three cases. An inaccessible/unverified route is not labelled closed.
- A resident can explain an uncertainty, distinguish the shapes from verified site/demolition boundaries, and identify a relevant question or view and the appropriate official route where checked.

## Concrete first-slice recommendation (awaiting review)

Recommend **three curated changes across western/central Reading town centre, from The Hexagon/Broad Street Mall to Friar Street**. The initial viewport frames those places; it is not an official neighbourhood boundary, impact area or assertion of complete coverage. Inclusion is an explicit three-record list, not every proposal inside a drawn box.

| Record | Why include it | First representation |
| --- | --- | --- |
| Friar Street enhancements | Named early initiative and participation context | Indicative street corridor; unresolved scheme limits and physical timing |
| Broad Street Mall, PL/24/0173 | Developed proposal, conditional decision and earlier permission history | Approximate southern-mall location area; current permission and delivery explicitly unverified |
| Hexagon Studio Theatre | Dated evidence of construction and an opening target | Approximate extension location; optional indicative Queen's Walk connection after geographic checking |

The [feasibility note](../research/2026-11-01-source-visualisation-feasibility.md) records primary sources, dates/locators, reuse findings, conflicts, alternative candidates and access failures. The Delivery Plan categories differ across these cases; keep them with their document-specific definitions rather than treating them as a universal permission ladder. No detailed design, source-map tracing or faithful 3D is necessary for the recommended outputs.

Recommend one working vertical slice: manually curated evidence records → selectable 2D map and equivalent list → readable explanation/history → contextual official participation route. Include a small horizon control and independent permission/delivery filters. Default to all selected changes; propose next-year/next-five-years/all-known-future presets, with Timing unknown initially enabled. Past unresolved targets remain visible in a separately labelled group. Opening-to-use is proposed as a relevant milestone, explicitly distinct from construction completion; retain seasonal precision.

Retain stronger fill for supported delivery, with readable outlines and labels. Permission does not increase fill strength by itself. Approximation uses separate wording/edge treatment. Defer exact palette, hatch choice and red demolition semantics until a visual check. Do not let overlapping transparency imply greater progress.

Proposed exclusions for this slice: accounts, internal comments, broad scraping/API ingestion, automatic document extraction, route/shadow simulation, street-level/3D reconstruction, and a comprehensive historic map. Contextual history and meaningful areas remain included. No implementation or provider choice is implied.

Publication prerequisites: check reference geography and each generated extent; retain source-specific rights/attribution; inspect the official participation destination; recheck time-sensitive claims. Broad Street Mall may remain in the scope with an honestly dated last-known position if its current notice cannot be obtained; it must not acquire a guessed status. Do not convert the advertised consultation closing date into an unagreed launch deadline.

Proposed resident validation: 3–5 regular town-centre users attempt the acceptance examples. Record misconceptions and whether they can form an evidence-backed question/view. Repeated confusion about delivery, geography or participation triggers revision; this is formative feedback, not proof of demand.

## Proposed test interfaces

These interfaces are candidates, not previously approved implementation decisions.

- Record validation/normalization: catches lost provenance, invalid status interpretation, and geometry metadata omissions; does not prove that a source is true.
- Resident-facing map/detail interaction: catches selection and evidence-display regressions; does not establish coordinate accuracy by itself.
- Timing/status selection: fixed as-of date, supported precision, unknown/stale groups, and independent permission/delivery facts; expected matches come from the stated rules and manually checked records.
- Participation presentation: invitation versus application comments, advertised deadline versus physical milestone, and closed versus unverified routes.

Resolve the actual interface shape alongside stack selection. Expected records should be independently checked against the source.

## Next steps

1. Review the concrete three-case scope and acceptance examples above; source-check findings are recorded, with current-status, geometry and visual-verification gaps explicit.
2. After scope agreement, resolve the checked content/geometry specification and inspect a visual treatment; separately compare architecture/stack choices. No stack selection in this task.
3. Prepare the permitted checked fixture and define the first public interface. Preserve actual-source cases and clearly labelled synthetic edge cases separately; do not invent a verified approved-but-unbuilt case to fill a test category.
4. Deliver one failing behaviour test, implementation, and green-test refactoring cycle at a time.
5. Inspect the UI and run build, relevant automated tests, and dependency checks.
6. Update this plan with results and unresolved issues, then stop for the user's inspection. The user commits manually; do not commit or push.

## Decisions and evidence

The UK expansion goal, Reading pilot scope, combined resident outcome, curated multi-change coverage, early-initiative evidence threshold and separation of documented detail from delivery progress are agreed. Early initiatives and richer documented plans should both be representable; visual encoding, exact area and case inclusion rules remain open. Planning changes documentation only; application implementation begins with an agreed slice.

## Progress and verification

- Updated the working preferences, project brief, and architecture direction to record the Reading pilot, eventual UK support, and ingestion boundaries.
- Application implementation has not started. No application checks or resident validation have been performed.
- Documentation harness verification: `python scripts/check_harness.py` passed on 2026-11-01 (6 skills, 21 pinned files, 14 Markdown files checked). This validates the harness, not application behaviour.

## Unresolved issues and next action

The resident outcome is agreed; resident demand is not validated. The consequential product choice now is whether to accept the recommended three-case coverage and experience. Current Broad Street Mall permission/delivery, official response-form operation, actual reference geometry, output-specific reuse and visual readability remain evidence work, not questions for the user to guess. Architecture, stack and provider remain unselected.

Next action: user review of the concrete scope; then a separately authorised planning/design task addressing the remaining checks and technology comparison. Preserve all previously settled decisions. Planning only: no application code, commits, or pushes.

### Focused source and visualisation check (2026-11-01)

- Read AGENTS.md, product brief, glossary, data contract, architecture, active plan, workflow and both available research handoffs. Repaired stale links to the renamed existing-apps handoff; no glossary meaning or architecture decision changed.
- Added the [feasibility record](../research/2026-11-01-source-visualisation-feasibility.md). Checked the council's Delivery Plan text, conditional mall decision/history, theatre construction evidence, consultation announcement, mapping licences and accessibility guidance. Preserved source dates, conflicts and retrieval limitations.
- Recommended the three-case scope above, approximate geography, manual curation, independent filters and concrete acceptance examples. All new choices remain recommendations.
- Evidence limits: no current mall decision notice verified; consultation form and PDF graphics not visually inspected; no geospatial extract, generated geometry, colour treatment or resident test validated. Browser fallback was unavailable. No legal permission obtained or source document redistributed.
- Verification: `git diff --check` passed; a separate PowerShell local Markdown link check passed across 19 files. `python scripts/check_harness.py` and fallback `py scripts/check_harness.py` could not run because neither launcher is available in this shell; the full harness is not claimed passed for this update. No application tests/build/browser checks apply because no application exists.

### Rights-research reconciliation (2026-11-01)

- Read the supplied [planning-data and visualisation-rights handoff](../research/StreetFlux-planning-data-and-visualisation-rights-research-2026-11-01.md). This resolves the missing-context blocker recorded below; the shared web conversation itself remains unread.
- Preserve the user's current preference for the approach they describe as medium risk with a disclaimer. The handoff itself records no final scope or licensing approval, so the authority for this preference is the user's Q12 answer here, not an invented prior decision.
- The handoff describes approximate blocks from published dimensions, independently sketched proposed connections, and approximate public-space locations/areas as lower-to-medium relative risk. Exact irregular footprints, distinctive massing and rooflines receive a different, case-dependent assessment; faithful facades and hosted source drawings/CGIs are not covered by a blanket medium-risk designation.
- Its disclaimer explains an independent, approximate representation and disclaims official endorsement or reliable prediction; the handoff explicitly distinguishes this transparency function from obtaining source rights. Preserve that distinction without reopening the user's accepted product direction.
- Its proposed stages, single-proposal prototype, API providers and urban-impact simulation are assistant recommendations, not adopted requirements. They do not supersede the agreed curated multi-change area, add mandatory 3D, or authorise shade/route-impact claims.
- Proposed provenance categories distinguish published facts, measurements/derivations, scenario assumptions and unknowns. Apply existing evidence/inference invariants; no new domain vocabulary is settled solely by importing this research.
- Register observations, API availability, risk assessments and source conditions are recovered research, not freshly verified facts. Source-specific checks belong to candidate feasibility before use. No legal audit, licence acquisition, extraction or application implementation occurred here.

Verification: `git diff --check` passed. Documentation reconciliation only; harness not rerun because Python launchers were unavailable in preceding attempts. No application checks or resident testing.

### Round-8 answers and missing legal-branch context (2026-11-01)

- Q12 accepted in principle, with the user's stated condition that detail follow the separate legal investigation's medium-risk-with-disclaimer approach. This records a user preference and cross-session dependency, not a legal conclusion verified in this session.
- Q13 accepted: contextual history and alternatives for selected changes; no comprehensive historical map required.
- Searched repository documentation for the named branch, medium-risk wording, disclaimers and legal/source-reuse discussion. Found only earlier handoff cautions and unresolved questions, not the branch's conclusions. Available tools did not expose a conversation-history retrieval capability.
- Needed handoff: which representations or transformations were classified medium risk, applicable source/licence conditions, disclaimer wording or purpose, and decisions/exclusions already agreed. A pasted summary or repository note is sufficient; no need to repeat the full discussion.
- User supplied the [shared legal branch](https://chatgpt.com/share/6ae75602-cc60-83eb-9a8b-5ab312e6fe37). Retrieval attempted: web fetch returned a cache-miss error; browser fallback reported that the browser access host is unavailable. Contents remain unread, so no legal findings have been imported or inferred from the link.
- No new glossary meanings settled. No application implementation or fresh legal assessment performed.

Verification: documentation only; harness not rerun because Python launchers were unavailable in preceding attempts.

### Scoped discovery round 8 — spatial detail and history (2026-11-01)

- Q10 accepted: match source-stated physical-change milestones or periods; explain the matching milestone and target/scheduled wording. Keep undated initiatives separately accessible and initially enabled. Consultation deadlines do not imply physical change in the window.
- Q11 accepted: separate permission facts from delivery progress; preserve source categories and avoid an undefined overall Committed filter.
- Added settled meaning of Delivery progress to the glossary. Filter mechanics remain in the plan.

Historical round-8 questions — Q12 accepted conditionally and Q13 accepted; see answers above:

1. Should the first experience explain where change is being considered using supported site areas, street/corridor extents or visibly approximate locations, alongside a short account of what could change, without requiring detailed future building layouts or 3D? Recommendation: yes. Prefer meaningful areas where evidence supports them; do not silently fall back to a pin-only product. Missing exact geometry must not require invented precision. Detailed published layouts can be linked where useful; rich future visualisation is not a prerequisite for this slice.
2. Should history initially explain earlier versions or alternatives where needed to understand a selected current change, without requiring a comprehensive historical map or archive? Recommendation: yes. Preserve superseded proposals and their links, but distinguish them from current proposals rather than displaying them as competing current futures by default. Concurrent documented options remain distinguishable from superseded ones.

After these decisions, assess candidate sources and area coverage before selecting cases; Broad Street Mall and Friar Street remain candidates, not mandatory targets. Remaining branches include cartographic research, filter edge cases, resident acceptance/validation and implementation-interface choices. Shared understanding is not yet complete and implementation remains unauthorised.

Verification: `git diff --check` passed. Documentation only; no source audit, application checks or resident testing. Harness not rerun because Python launchers were unavailable in preceding attempts.

### Scoped discovery round 7 — forward time window and status filters (2026-11-01)

- Q8 clarified rather than accepted verbatim: the user suggests a now-to-selected-horizon filter, possibly a range, and separate filters for committed, permitted, negotiating/planning and early initiatives. They invite alternatives. Reconstructing the place at a future date is not currently required; delivery of under-planning proposals cannot simply be assumed.
- The user wants initiatives and permitted proposals distinguishable even when both concern a ten-year horizon. Patterns are candidates; exact visual rules await research.
- Q9 accepted: contextualised participation through official routes; no internal comment collection in this first experience.

Recommendation, not yet selected: start with a few horizon presets (for example next year, five years, ten years, all known timing) and independent status filters rather than an arbitrary start/end slider. Presets do not imply that source dates are precise or that changes will occur within the window.

Historical round-7 questions — Q10 and Q11 accepted; see round 8 above:

1. Should a time match mean a source-stated physical-change milestone or period overlaps now-to-selected-horizon, with the matching milestone and target/scheduled wording shown? Recommendation: yes. Consultation deadlines should not make a physical change appear imminent. Keep undated records accessible as an explicitly separate timing-unknown group, enabled by default, rather than silently dropping early initiatives or inventing dates. Presets, ongoing work and stale/past targets need final rules after the core semantics are settled.
2. Should permission and delivery progress remain separately recorded facts rather than a single exclusive ladder of initiative, planning, permitted and committed? Recommendation: yes. Preserve source labels such as Committed without assuming they mean funded or scheduled. Use evidence-specific descriptions of delivery where available. Define any user-facing Committed filter only after its required evidence and source-category mapping are settled.

Hypothetical probes: a permitted proposal targeting ten years away should remain distinguishable from an initiative with the same target; an undated initiative remains discoverable with a one-year window but is explicitly not claimed to fall within it; a consultation closing next month does not imply construction next month. A proposal may have both a permission fact and a separate uncertain delivery position.

No new domain terms settled: horizon, milestone and committed remain proposed wording in this plan, not glossary additions. No research, implementation or future-state simulation performed.

Verification: `git diff --check` passed. Documentation only. Harness not rerun because Python launchers were unavailable in preceding attempts; no application or resident checks.

### Scoped discovery round 6 — timing and participation (2026-11-01)

- Q7 accepted: a small curated selection across a recognisable part of Reading town centre, with contrasting stages and explicitly incomplete coverage. No exact area, cases or count selected. Broad Street Mall and Friar Street remain candidates only.
- No new domain meanings settled; glossary unchanged.

Historical round-6 questions — Q8 clarified and Q9 accepted; see round 7 above:

1. Timing: should the first experience explain source-stated dates or ranges for each change, including what milestone they refer to and whether they are targets, scheduled events or unknown, without requiring a year-by-year future map? Recommendation: yes. A timeline/slider remains a possible later interaction, not automatically excluded if essential to the user's intended experience. A source's target year must not become a predicted demolition or completion date.
2. Participation: should the first experience help residents understand what is being consulted on, who is seeking input, any verified deadline and how to respond through the official route, without collecting comments itself? Recommendation: yes. Preserve equal importance with visual understanding through useful participation context, not a bare link. Clearly distinguish a closed opportunity from an unverified or unfound opportunity; absence of a verified route is not proof that influence is impossible.

Hypothetical acceptance probes: a resident can distinguish a consultation deadline from a construction target; a resident can explain what input is being requested and reach the matching official route, or recognise that no current route has been verified. These remain proposed examples until the scope is settled.

Next dependent work: select candidate coverage using source feasibility, define sufficient spatial detail and history, and agree observable resident validation. Exact visual conventions remain deferred research. No implementation authorised.

Verification: `git diff --check` passed. Documentation only. No application checks or resident testing. Harness not rerun because Python launchers were unavailable in preceding attempts.

### Scoped discovery round 5 — coverage (2026-11-01)

- Q5 accepted: visual intensity represents evidence-supported progress towards delivery rather than documentation detail.
- Q6 not settled as proposed: the user suggests solid fills or diagonal hatching as alternatives and notes that map visualisation guidance has not yet been researched. Do not treat this as agreement that red denotes demolition.
- Deferred research: consult relevant cartographic and accessibility guidance before choosing symbol meanings. Evaluate whether any convention applies to our actual meanings rather than assuming a universal status palette. Test early-stage visibility, underlying place recognition, overlapping extents, non-colour readability and the distinction between geometry uncertainty, delivery progress and change type. No research or visual validation performed yet.
- No new domain meanings are settled; glossary unchanged.

Historical round-5 question — Q7 accepted; see round 6 above:

1. Should the first experience show a small, explicitly curated selection of changes across a recognisable part of Reading town centre, with contrasting delivery stages, rather than one isolated proposal? Recommendation: yes, subject to source feasibility. This would let residents discover differences across familiar places. It is not a commitment to comprehensive town-centre coverage or a fixed record count. Make incomplete coverage explicit so an unmarked place does not imply no planned change.

The exact area, cases and record count depend on this decision and source feasibility. Participation outcomes remain a subsequent scope decision. Visual encoding remains an open research branch, not a prerequisite to selecting the resident task.

Verification: `git diff --check` passed. Documentation only; no application work, primary-source research or resident testing. Harness not rerun because Python launchers were unavailable in preceding attempts.

### Scoped discovery round 4 — visual strength and demolition (2026-11-01)

- Q3 accepted: require a dated, attributable source explicitly identifying the place for consideration or investigation. The user additionally proposes pale colour for early initiatives, stronger colour for more solid plans, and possibly a solid red overlay for almost-happening demolition.
- Q4 accepted: describe documented detail separately from progress towards delivery rather than one overall confidence level.
- Added the settled meaning of Early planning initiative to the glossary. Colour, opacity and presentation rules remain in this plan, not the glossary.

Historical round-4 questions — Q5 accepted; Q6 visual conventions deferred in round 5:

1. Should stronger fill represent source-supported progress towards delivery rather than the amount of published detail? Recommendation: yes. A detailed early concept should not look imminent because it has polished drawings. Exact stage mapping, unknown/conflicting status and overlap behaviour remain to be defined.
2. Should red mean a documented demolition component, with wording distinguishing proposed, scheduled and underway demolition, rather than mean generic certainty or urgency? Recommendation: yes. A claim of scheduled or imminent demolition needs specific dated evidence for timing; approval alone is insufficient. A whole site boundary must not imply every building within it will be demolished.

Presentation constraints for later design: retain readable basemap context, make early initiatives discoverable rather than effectively invisible, and supplement colour with readable labels/legend and a non-colour distinction. Any inferred extent remains visibly inferred even for a well-supported delivery stage. These are design recommendations requiring visual verification, not tested UI results.

Hypothetical stress tests: a richly illustrated aspiration must not appear more imminent than a sparsely documented scheduled intervention; overlapping pale initiatives must not accidentally resemble one advanced proposal; an area containing one demolition must not appear destined for wholesale clearance.

Verification: `git diff --check` passed. Documentation only; no external facts checked, application implementation or resident testing. Harness not rerun because Python launchers were unavailable in preceding attempts.

### Scoped discovery round 3 — early initiatives and published detail (2026-11-01)

Settled from the user's answers:

- Q1 accepted: discovery, understanding possible change over time, forming an informed view and participation belong to the same experience. The earlier framing was expanded, not replaced.
- Q2 clarified: detailed invented futures are unnecessary. Mark places with early planning initiatives and show more detail where published plans support it. This does not yet settle what evidence qualifies an initiative or how confidence should be expressed.

Domain clarification using the existing glossary: a documented intention to change a site is a proposal, even before a planning application. Scenario means an explicitly hypothetical future; it is not the default name for every published plan. No new term is settled and no glossary edit is needed yet. An investigation without a stated intended change may need a distinct meaning; do not force it into Proposal before that boundary is resolved.

Historical round-3 questions — accepted as Q3 and Q4; see round 4 above:

1. Should an early-initiative marker require a dated, attributable source explicitly identifying that place for consideration or investigation, with only the detail and geographic precision the source supports? Recommendation: yes; do not mark a building merely because it seems likely to change or is near an initiative.
2. Should we describe what is documented separately from progress towards delivery, rather than give one overall confidence score? Recommendation: yes; a detailed published design supports describing the design but does not by itself establish approval, funding, construction or a reliable completion date. Source-supported timing and missing information should remain explicit.

Hypothetical stress test: a detailed but superseded design and a current, loosely defined street study should not be ranked as simply high versus low confidence. Residents need to understand which information each source supports and which version is current, not infer that the more detailed design is more likely to happen.

Verification: `git diff --check` passed. Documentation only. No primary-source audit, application checks or resident testing in this round. Harness not rerun because neither Python launcher was available in preceding attempts.

### Scoped discovery round 2 — anticipating change (2026-11-01)

- User clarification: tentatively favour the regular town-centre user. The motivating concern is that familiar places can feel permanent, encouraging an assumption that there will always be another chance to experience them or engage with their future.
- Expressed desired value: help people anticipate how familiar places might change or disappear, on nearer or more distant timescales, taking account of progress and multiple possibilities. This records the user's motivation, not validated resident demand or an approved forecasting capability.
- The earlier participation-led formulation of Q1 is therefore revised, not accepted verbatim. Equal weight for visual exploration and civic participation remains a settled preference; how participation connects to anticipation is still open.
- Evidence boundary: do not turn the user's intuition about plans or expiry into a universal claim that every building or road has a documented replacement plan or known end date. A proposal is not proof of future delivery; absence of a checked proposal is not evidence of permanence. Source-stated timing, our interpretation and hypothetical timing must remain distinguishable.

Historical round-2 questions — answered and clarified in round 3 above:

1. Resident outcome: recognise that a familiar place has possible futures; explain a documented change, any source-stated timescale and its uncertainty, and what remains undecided. Connect this understanding to opportunities for participation without promising a change date or guaranteed influence.
2. Meaning of multiple possibilities: initially use documented alternatives or revisions, retaining their relationships and dates. Label any separately introduced hypothetical scenarios distinctly. Whether creating hypothetical futures is essential to the first experience remains open; do not silently select or exclude it.

Hypothetical acceptance probe, not an agreed requirement: a source describes a change aimed at a future year, but delivery is uncertain. A resident should understand the target and uncertainty rather than conclude that the current place will definitely disappear that year. Where timing is absent, the experience should leave it unknown.

Downstream questions: what spatial and temporal comparison best conveys change; whether historical alternatives are necessary; what participation action follows; how to check usefulness with residents; and which sources can support the selected experience. Audience remains tentative. No new domain definition is settled, so the glossary is unchanged. No application implementation.

Verification: `git diff --check` passed for this documentation update. Harness not rerun; neither Python launcher was available in the preceding round. No external claims were re-audited or resident testing performed.

### Scoped discovery round 1 (2026-11-01)

Read the brief, recovered handoff, reconciliation note, current plan, glossary and data contract. The recovered handoff supersedes the historical missing-analysis blocker below. External claims have not been freshly verified in this round.

Settled preferences to preserve:

- Reading pilot, starting research with Town Centre Vision 2040; eventual UK support without nationwide implementation now.
- Equal weight for visual exploration and civic participation, and for resident usefulness and technical learning.
- Explore meaningful spatial areas, not only point markers. This does not settle geometry precision or imply that a site boundary describes every impact.
- Retain interest in earlier, superseded and unrealised possibilities and street-level/3D exploration; their first-slice inclusion remains undecided.
- Broad Street Mall and Friar Street enhancements remain candidate examples, not selected requirements. Neither prior prototype recommendation is approved.
- Planning only; at most three questions per round. Record settled domain meanings in the glossary, not tentative product choices.

Historical round-1 question — expanded and resolved through rounds 2 and 3 above:

1. Should the primary resident problem be: “I use this part of Reading, but cannot connect the proposed changes to places I know or work out what I can meaningfully respond to”? Recommended outcome: the resident can locate a documented change, explain what is proposed versus uncertain, and identify an evidence-backed question or view and whether there is a verified route to raise it. This is a proposed outcome, not validated demand or a promise of influence.

Dependent branches, deliberately not decided in this round:

- Participation: what preparation and action constitute useful participation; how to handle closed, absent or unverified opportunities. A link alone may not meet the equal-weight preference.
- Spatial understanding: which everyday concern and geographic coverage serve the chosen task; what shapes mean; whether comparison or history is necessary.
- Observable success: resident comprehension and action examples, testing approach, and what would falsify usefulness.
- Feasibility: targeted primary-source checks for the selected cases, status, participation routes, geography and reuse; revise scope if evidence cannot support the intended outcome.
- Delivery: select interactions and technical learning opportunities against those outcomes, then test interfaces and stack. No implementation before shared understanding is confirmed.

Hypothetical stress test for later rounds: a familiar street has an aspirational intervention and a separately approved building proposal, but no verified open participation route. The experience must not merge their status, invent an impact boundary, or imply that either is currently open for comment.

No new domain meanings have been settled; the glossary is unchanged.

Verification for this round: `git diff --check` passed. The harness could not run because neither `python` nor `py` is available in this shell. No application code changed; no application checks or resident testing ran.

### Research handoff reconciliation (2026-11-01)

- Read the user-supplied [earlier discussion handoff](../research/StreetFlux-existing-apps-research-2026-11-01.md) and updated the [reconciliation note](../research/2026-11-01-first-experience.md). This resolves the missing-discussion blocker noted below; the original transcript and PDFs were not inspected.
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
