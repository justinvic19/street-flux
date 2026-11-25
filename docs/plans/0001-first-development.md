# First resident experience: discover and understand possible change

Current status (2026-11-25): first local pilot slice accepted by the user after technical close-out. Whole-slice Standards and Spec reviews found no actionable findings; the three earlier fixes are confirmed and relevant application checks pass. No additional application change was needed. Acceptance retains the explicit pilot limitations below; it does not establish public-release readiness, resident validation or accessibility conformance. Filters, fuller basemap, geometry-provenance enhancement, new coverage and deployment remain outside this slice.

### Close-out review (2026-11-23 to 2026-11-25)

- Starting checkout: clean `experiment/matt-pocock-harness` at `57fee17`; the user's `eebb52e` commit contains the three earlier fixes. Harness migration is complete and is not evidence of application acceptance.
- Review fixed point: `470d7975333acd225b7c1b993955fb44ae996688`, immediately before the first application commit. `git diff 470d797...HEAD` covers the complete implemented slice and fixes. Product review excludes the separately accepted harness migration as feature scope.
- Accepted criteria: three-case map/list equivalence, dated evidence/history, independent permission/delivery meaning, timing uncertainty, contextual participation, inferred geometry labels, keyboard access, narrow enlarged-text reading and usable map-failure fallback. The implementation checkpoint and acceptance table below narrow the earlier design specification; its deferred filters are not missing first-slice requirements.
- Upstream `code-review` applied with separate fresh read-only reviewers: `/root/slice_standards` for repository standards and `/root/slice_spec` for accepted behaviour. Both initially stopped at a usage limit on 23 November; neither incomplete attempt was counted as passed. Both resumed and returned final reports on 25 November. Coordinator `/root` performed executable checks and visual inspection separately. No claim of an `/implement-spec` benchmark or retrospective TDD evidence for work not observed.
- Acceptance: on 25 November the user accepted the current slice. This closes its delivery loop with the documented limitations retained. Future slices may revise its implementation and presentation through separately agreed outcomes.
- Next action: commit the close-out documentation checkpoint if desired, then discuss the next resident-facing outcome using the existing product context and feedback. No next feature, commit, push or deployment was performed in this close-out.

#### Delivered outcome and resolved defects

Residents can select Friar Street, Broad Street Mall and Hexagon Studio Theatre through the same map/list experience; read dated evidence, history, uncertainty and source references; and find contextual official participation links. Geometry is visibly approximate and coverage incomplete. The list/evidence remains usable if the map fails.

| Earlier finding | Current resolution and evidence |
| --- | --- |
| R1: theatre summary implied live construction | `eebb52e` attributes the progress and opening target to the October 2026 report. The 2028 browser regression passes; Standards reviewer independently probed the dated wording and outcome-unverified notice. |
| R2: malformed polygons threw during safeParse | `eebb52e` leaves missing/empty coordinates to base-schema diagnostics. Both regression cases pass; Standards reviewer additionally probed five malformed inputs and observed structured validation errors without throws. |
| R3: enlarged-text test did not enlarge text; real layout overflowed | `eebb52e` corrects selector specificity and narrow layout. Browser test asserts the actual 32px root and document width no greater than 320px. Current viewport capture independently measured root 32px / document width 320px. |

#### Standards

`/root/slice_standards`: no actionable documented-standard violations or code-smell findings across application modules, curation, unit/browser tests, validation/dependency scripts and configuration. Shared rules remain independent of Reading curation and Leaflet; evidence dates, conflicts, history, uncertainty and missing geometry are preserved. The reviewer confirmed the existing fixes and rejected invalid viewing dates with direct probes. One probe first failed due to PowerShell encoding a middle dot as `?`; the Unicode-escaped probe passed. No refactor was warranted solely for this review. The reviewer did not run browser suites or inspect screenshots.

#### Spec

`/root/slice_spec`: no actionable missing accepted requirement, incorrect transcription against the checked specification or application scope creep. The reviewer checked application modules, curation/catalogue, indicative geometry, validation and test definitions. Permission/delivery, dated evidence/current status, unknown timing/seasonal targets, approximate locations/verified boundaries, history/conflicts, participation, incomplete coverage and equivalent list access remain distinct. The reviewer did not execute browser suites, inspect screenshots or conduct a fresh external-source audit.

Review totals: Standards 0 actionable findings; Spec 0 actionable findings. No unresolved implementation blocker was identified against the accepted local-pilot scope.

#### Verification and limits

| Check | Actual close-out result |
| --- | --- |
| `npm.cmd test` | 23 November: 9 tests passed across 2 files. |
| `npm.cmd run lint` / `npm.cmd run typecheck` | 23 November: passed; dependency rules cover 7 modules. |
| `npm.cmd run validate:data` / `npm.cmd run build` | 23 November: passed; 3 records, 17 reference and 3 indicative features. Validation checks structure, not source truth. |
| `npm.cmd run test:browser` | 23 November: 8 Chrome tests passed, including keyboard/focus, axe, real enlarged-text reflow, every-case map/list selection, overlaps, map fallback and 2028 staleness. The fallback test deliberately aborts the map import and logs the expected error. |
| `npm.cmd run test:built` | 25 November: 1 Chrome three-case map/list test passed against the existing successful build. Application source was unchanged between runs. |
| Visual inspection | 25 November: coordinator inspected desktop, mobile, selected evidence/history, site-scale and monochrome captures from the passing browser run. Preserved them under ignored `.local/first-slice-closeout-2026-11-25/` before the built test cleared test output. The 27,425px full-page enlarged-text capture visibly repeated content, so it was not relied on for complete visual evidence; separate live 320×800 viewport captures of history, participation and sources were inspected. DOM probe confirmed one main/title, 32px text and 320px document width. |
| Documentation and final diff | 25 November: `git diff --check` and supplementary Node link checking passed (22 authored Markdown files). `python scripts/check_harness.py` could not start because Python is unavailable. Final application/data/test/dependency/public-asset diff against HEAD is empty; only this record, README and current workflow documentation changed during close-out. |

These checks support local acceptance, not broader browser/device or assistive-technology conformance. Source checks remain dated 1 November 2026; this close-out did not re-audit council sources or submit a consultation response.

#### Explicitly deferred and acceptance boundary

- **Before public release or stronger factual claims:** refresh time-sensitive source/rights/participation checks; verify mall issued permission/delivery, theatre issued variation/current conditions and response-form operation. Current UI retains the agreed unverified wording and invitation fallback.
- **Further validation:** resident comprehension/usefulness, human screen-reader use, browser-UI zoom, other engines and physical touch devices remain untested. Automated Chrome checks are partial accessibility evidence.
- **Future feature decisions:** direct documentary geometry traceability, fuller street-map context, time/status filtering and broader coverage. User feedback recommends discussing traceability first; no next feature is selected or authorised by closing this slice.
- **Human acceptance:** inspect selection through map/list, theatre dated wording/history, mall uncertainty, approximation labels and participation wording. Acceptance may retain these explicit pilot limitations; it does not authorise publication or start the next feature automatically.

Previous checkpoint (2026-11-08): the user inspected the first slice and reports that it generally looks good, with follow-up concerns about street-map context, Reading town-centre specificity and the document basis for inferred geometry. The user subsequently authorised independent review and fixes within the existing slice; this work was in progress below. Local commits `6d0501e` and `c5c9fef` predated that review. The following dated entries preserve the earlier evidence and authorisation; the current close-out above supersedes their pending status.

### Independent review and scoped fixes (2026-11-08)

- Working tree initially contained only the user's feedback record in this plan and `docs/workflow.md`; saved copies under ignored `.local/first-slice-review-baseline/` and preserved those notes.
- Independent reviewer `/root/slice_review` inspected the accepted specification, architecture, data, validation/exploration, UI and tests. It reported two reproduced defects below and found no transcription mismatch against the checked specification. Its turn then ended with a usage-limit error before a final report; this is partial review evidence, not a completed whole-slice approval or fresh council-source audit.
- **R1 (P2), dated theatre summary:** `data/reading/catalogue.json` says a studio "is being added" even for a synthetic viewing date in 2028. This implies current work despite the dated 2026 report and past-target notice. Fix the summary to attribute the report and target to its source date; do not infer a current outcome.
- **R2 (P3), malformed geometry diagnostics:** the exported `shapeSchema.safeParse` throws for Polygon `coordinates: []` or `[[]]` rather than returning validation issues. `validateCatalogue` already rejects these inputs before this refinement, so the affected path is direct geometry checking in `scripts/validate-data.ts`, not the current three-case page.
- **R3 (P2), real enlarged-text reflow and verification gap:** the coordinator reproduced that the existing browser test's `html { font-size: 200% }` loses to the stylesheet's `:root` selector; the computed root remains 16px. Actual 32px root text overflows at 320px viewport width. The earlier reported 200% text result did not establish enlarged-text accessibility; its narrower ordinary-size reflow and other browser checks remain separate evidence. Correct the test, observe the overflow failure, then fix the layout.
- Baseline: all 7 existing browser checks passed against the user's running server using ignored `.local/review.playwright.config.ts`. The normal `npm.cmd run test:browser` first refused occupied port 5173; no server was stopped. The review configuration disables server startup/teardown and otherwise reuses the project's tests. Screenshots inspected in Chrome output revealed no additional baseline issue; the enlarged-text defect was established with computed-size and overflow checks.
- R3 implementer `/root/fix_reflow` corrected the test first and observed the overflow failure. Baseline replay measured 32px root / 378px document / 320px viewport; fixed layout measured 32px / 320px / 320px. Narrow grids shrink, long words wrap, nested padding stays usable and narrow map controls occupy normal flow. Targeted check and all 3 accessibility tests passed, including axe, keyboard focus and map fallback. The implementer inspected before/after screenshots. Independent `/root/fix_review` reviewed the diff and list/map/participation screenshots with no actionable findings; history/evidence artifacts were cleared by a subsequent test before that reviewer could inspect them. These are Chrome text-scaling checks, not proof for every browser or browser-UI zoom mode.
- Remaining implementation, independent fix review and final verification: in progress. Geometry-provenance improvements, fuller street-map context, filters and expanded coverage remain excluded.

### User inspection and follow-up (2026-11-08)

- **Map context:** the user expects a recognisable street map. The current display uses 17 selected local OSM reference features, not a complete street basemap. This reflects the agreed local reference scope, but the feedback identifies an orientation/usability limitation. A fuller street-map treatment needs a separately scoped design, including data/service and attribution choices; no provider selected or service authorised here.
- **Geographic scope:** the user notes the strong Reading town-centre focus. It remains the deliberate pilot and curated coverage, with UK expansion the longer-term direction. Separating shared rules from Reading curation supports later work; it does not establish usable coverage elsewhere. No additional location is selected.
- **Geometry provenance:** the user wants to know which document supports each approximate shape. The current geometry panel exposes method/limits but its `source` is the filename `reading-reference.geojson`; references to an officer report in the method text are not directly tied to a document/page in that panel. This is a traceability/presentation gap even though the design specification records the derivation.
- **Recorded derivation, not a fresh source audit:** Friar Street follows selected OSM street segments; the Draft Delivery Plan (S1, p.18) supports the initiative, not those endpoints or an affected width. The mall rectangle uses OSM anchors and the southern-side description in the officer report (S2, section 2.2; recorded source locator pp.12–14, sections 2–3). The theatre rectangle uses OSM anchors and the north-side description in the variation report's appended original report (S6, pp.15–17). Both rectangles are editorial vicinity shapes, not traced official drawings. See [geometry provenance and review](../design/2026-11-01-three-case-specification.md#geometry-provenance-and-review).
- **Meaning to preserve:** these shapes indicate approximate locations, not established affected areas. A future geometry explanation should distinguish the documentary location claim, coordinate/reference source and our drawing method, with direct document/page links and the unresolved extent clearly stated. It must not imply an approved footprint or impact boundary that has not been checked.
- **Recommended next discussion, not authorised implementation:** prioritise geometry traceability before time/status filters; consider fuller street-map context as its own small slice and broader coverage later. Confirm scope and observable examples through a short plan before coding. Independent review of the existing application remains a separate outstanding check.
- **Verification of this feedback record:** inspected the current UI, curation code, local GeoJSON metadata and checked design specification as repository text. `git diff --check` and supplementary `node .local/check-harness.mjs` passed (21 pinned files, 6 skill entrypoints, 24 Markdown files). No fresh council-source audit, browser session, application change or new application verification in this round. The Python harness was not rerun.

Status (2026-11-02): first working slice implemented and verified for local user inspection. The user accepted React + TypeScript + Vite, Leaflet and checked local OSM reference geometry. Stop here; filters, services, deployment, commits and pushes have not begun. The committed checkpoints and pre-existing uncommitted workflow/stage audit are retained and advanced below.

Workflow follow-up (2026-11-08): the [process proposal](0002-harness-workflow.md) adds smaller human review plans and explicit subagent review/refactoring loops for future work. This first slice's existing evidence and stage/skill audit remain intact; no independent code review has been performed retrospectively and no further application slice is started.

### Implementation checkpoint (2026-11-02)

- Accepted scope: all three cases via map and accessible list, evidence/history, source-stated timing, uncertainty, contextual official participation and visible approximate geometry/incomplete coverage. Interactive time/status filters are deferred to a separate slice. No services, deployment, commits or pushes.
- Initial working tree: only this plan and `docs/workflow.md` modified. Existing uncommitted workflow position and stage/skill audit inspected and preserved; dated historical entries below are not present-tense blockers.
- Skills actually used: local `tdd` (including tests/mocking references) for incremental public-interface failure → implementation → verification; `codebase-design` for catalogue/exploration/map interfaces; `diagnosing-bugs` for map presentation and Windows test-server teardown defects; `sites:sites` local-only workflow/preview reference; `computer-use:computer-use` guidance for attempted native Chrome inspection. No delegation, domain-term changes or architecture survey.
- Interfaces under test: `validateCatalogue(unknown)` for structural/provenance/geometry safety; `explore(catalogue, query)` for data-driven dated presentation; real browser map/list/detail for resident interaction. Validation cannot verify source truth; synthetic examples cannot resolve checked evidence gaps.
- Implementation choices: pinned Node 24.19.0 and exact dependency versions/lockfile; local data with source links, no council documents or remote tiles. Seasonal text remains intact; stale seasonal targets can be identified after the entire stated year without inventing seasonal day boundaries.
- Completed: checked content → validation → deterministic exploration → real Leaflet map/equivalent list → evidence/history and contextual participation for all three cases. Reading interpretation and viewport/label configuration stay outside shared rules. Original GeoJSON bytes/provenance remain downloadable; no council documents/images bundled.
- Presentation: opaque delivery fills, dashed approximation, independent selection/focus, live selection announcement, keyboard map shapes, overlap choices, list-only fallback, selected-location zoom and responsive numeric labels. No horizon/status controls. Approximation remains visible at site scale.

#### Failure and verification evidence (2026-11-02)

Observed failures before the relevant implementation: unknown/missing-geometry acceptance; dangling evidence/history references; invalid geometry/identity/undated delivery rejection; theatre discovery/dated target presentation; synthetic passage-of-time notices; browser three-case selection; synthetic overlap choices; selected-location zoom. Checked expected facts were manually transcribed from the specification, not recomputed from transformation code. Synthetic fixtures are labelled and cannot establish approved-but-unbuilt source evidence or current council status.

Visual inspection exposed Leaflet CSS overriding neutral reference labels/background and resizing leaving geometry outside the narrow viewport. A browser regression reproduced both; stronger CSS selectors and refitting on resize fixed them. Reduced reference-label density, numeric narrow-map labels and pale corridor interior restored the board's evidence meaning. No coordinates were redrawn. The seasonal-staleness rule marks a target past only after its entire stated year, without inventing seasonal boundaries.

Windows browser-runner teardown initially stalled after passing assertions: its spawned Vite process did not close through Playwright's process-tree termination in this sandbox. Closing the known owned process released the runner. Test setup now owns Vite in-process and closes it normally; the final seven-test command exits in about nine seconds, and the built-output check in about two seconds. The passing map-failure test deliberately logs a lazy-import fetch error; ordinary presentation has no page errors or external requests.

| Check | Result and limits |
| --- | --- |
| Install | `npm.cmd ci --cache .npm-cache --fetch-retries=0` passed from the lockfile: 190 packages installed, npm audit 0 vulnerabilities. Registry access used sandbox escalation; no account/service provisioned. Lint-only `minimatch` 11.0.1 override resolves the reported advisory; lint rechecked. |
| Development | Actual Vite dev command served the application on loopback port 5173 and was exercised in Chrome. README records the Windows `npm.cmd` command. Owned test servers closed. |
| Public-interface tests | `npm.cmd test`: 7 passed. Checked-source transcription tests remain distinct from synthetic date/history/missing-geometry/other-authority rules. |
| Browser | `npm.cmd run test:browser`: 7 passed in installed Chrome. Every-case map/list equivalence, keyboard focus/pressed state/live-region text, overlap choices, map fallback, 320px reflow with 200% text, resize, selected site-scale view, reduced motion and monochrome capture. Targeted axe A/AA checks: no violations in the exercised selected view. |
| Lint/types/dependencies | `npm.cmd run lint` and `npm.cmd run typecheck` passed. Import rules cover 7 application/curation modules. `node scripts/check-dependencies.mjs --probe` intentionally exited 1 for Leaflet/UI/Reading imports into shared code. |
| Data | `npm.cmd run validate:data` passed: 3 records, 17 reference and 3 indicative features. References, dates, provenance, supported geometry validity/closure, OSM versions and Reading coordinate bounds checked. This is not fact checking. |
| Build/preview | `npm.cmd run build` passed; separate map chunk, unchanged GeoJSON downloads and runtime licence notices in `dist/`. `npm.cmd run test:built` passed the same three-case acceptance test against the static output on port 4173. Nothing deployed. |
| Visual inspection | Chrome-generated desktop, mobile, evidence detail, site-scale and monochrome screenshots in ignored `test-results/` inspected; 200% reflow screenshot also captured. Browser connector unavailable and native Chrome app access timed out. Real headless Chrome interaction and screenshot inspection succeeded. |
| Harness/docs | `python scripts/check_harness.py` and `py scripts/check_harness.py` could not start: neither interpreter on PATH. Supplementary Node checks passed for all 21 pinned files, 6 skill entrypoints and local links in 22 Markdown files. `git diff --check` passed. Python harness is not claimed passed. |

#### Remaining gaps and next action

- Mall current issued decision/delivery, theatre issued variation/current conditions and participation form operation/questions/account/submission availability remain unverified. Source check dates remain 2026-11-01; no new source audit, form submission or login. Official-link destinations are checked against the recorded specification.
- Geometry is vicinity-level desk checking, not a survey. Current footprints, walkway alignment and demolition/impact boundaries remain absent. Source/reuse limitations remain; publication needs the recorded fresh source/rights/participation checks.
- Human screen-reader use, browser-UI zoom controls, physical touch devices, other browser engines and resident comprehension remain untested. Focus/live-region/axe/reflow/monochrome checks do not establish conformance or usefulness. The 200% check is text scaling, not a manual browser-zoom session.
- The schema supports LineStrings and single-ring Polygons; unsupported geometry fails explicitly, missing geometry stays valid. Exact seasonal boundaries and filtering remain deferred. No glossary change or ADR needed.
- **Next action: user inspection of this slice and manual commit if desired.** Do not start the filter slice automatically. No service provisioning, deployment, commit or push occurred.

Earlier planning status, proposals and audit entries below are historical context. This checkpoint records the transition authorised by the user; filter semantics and source gaps remain unresolved.

Planning status (2026-11-01): the user confirmed review and commit of the feasibility/design checkpoint and authorised architecture/technology planning. Friar Street enhancements, Broad Street Mall and Hexagon Studio Theatre remain accepted initial data, with the agreed resident outcome, evidence threshold and curated coverage. Review does not resolve evidence gaps or approve detailed recommended controls/timing semantics. React/TypeScript, Vite, Leaflet and local reference data are now recommended, not accepted selections. The earlier one-development scope is superseded.

## Outcome and scope

Agreed outcome: help regular town-centre users discover possible changes to familiar places, understand what is proposed, source-supported timing and uncertainty, and form an informed view with a clear route to participate where one exists. People who already know about a proposal can enter at the understanding stage. Participation need not be the outcome of every visit.

Early planning initiatives should be visible even when detail is limited, with richer presentation where published plans support it. Inventing detailed plausible futures is unnecessary for this first experience. An early initiative requires a dated, attributable source identifying that place for consideration or investigation; only supported detail and geographic precision should be shown. What is documented is described separately from progress towards delivery, without one overall confidence score.

Agreed visual direction: stronger fill follows evidence-supported progress towards delivery, not the amount of published detail. The user proposes pale colour for early initiatives and solid fill or diagonal hatching as possible distinctions. Red for demolition remains a candidate, not an agreed semantic rule. Exact stage mapping, palette, patterns and demolition thresholds await cartographic research and readability checks; no universal convention has been established here.

Agreed coverage: the three accepted cases across western/central Reading town centre, with contrasting delivery evidence and explicit source limitations. Coverage is incomplete and must be labelled accordingly: an unmarked place does not imply no planned change. Inclusion is a curated list, not every proposal in a viewport. This supersedes the isolated one-development scope; detailed interaction and implementation choices remain proposals.

Reading is the pilot for eventual UK support, ongoing ingestion and change tracking. Treat these three proposals as initial data, not hardcoded application behaviour. Keep Reading/location and council-specific ingestion logic separate from the shared model and core pipeline. Retain evidence and proposal versions as observations change. Nationwide coverage, additional council integrations and a generic ingestion framework are outside this slice.

Agreed participation scope: explain what input is requested, by whom, any verified deadline and how to respond through the official route. StreetFlux does not collect comments in this first experience. Distinguish closed opportunities from unverified or unfound routes.

Timing direction from the user: explore a forward window from now to a selected horizon, combined with status filters; this is an idea open to better alternatives, not an approved control design. Do not require a reconstructed future map. Time horizon and delivery status must remain distinguishable: an initiative and a permitted proposal with the same distant target should not appear equivalent. Exact filter rules and status vocabulary remain unresolved.

Agreed time-filter meaning: a source-stated physical-change milestone or period overlaps the selected now-to-horizon window; show which milestone matched and whether its timing is a target or scheduled. Consultation deadlines do not count as physical-change timing. Undated initiatives remain accessible in a separate Timing unknown group, enabled initially, without implying that they fall within the selected window. Permission and delivery progress are separate facts, not one exclusive status ladder. Preserve source categories without silently translating Committed into funded or scheduled. Presets, ongoing work, stale dates and precise status controls remain open.

## Acceptance examples

Spatial scope: Q12 accepted, following the user's preference for the lower-to-medium-risk schematic approach described in the [recovered rights research](../research/StreetFlux-planning-data-and-visualisation-rights-research-2026-11-01.md). Prefer independently generated, evidence-linked indicative areas, connections and simplified forms over faithful architectural reproduction. Describe approximations and assumptions visibly. Detailed layouts and 3D are not prerequisites for this slice. Risk bands are the handoff's contextual assessments, not permissions; source-specific reuse and exact output review remain part of case feasibility. The handoff's disclaimer is draft wording, not approved legal text. No blanket ban on geometry or automatic clearance through a disclaimer is inferred.

History scope agreed: include earlier versions and alternatives where needed to explain a selected change, preserving evidence and supersession relationships without requiring a comprehensive historical map. Distinguish superseded designs from current documented options.

Observable examples for the accepted scope; not yet implemented or behaviour-tested. The [checked specification](../design/2026-11-01-three-case-specification.md#observable-acceptance-examples) supplies dated expected results and edge cases; detailed control rules are still design recommendations:

- From either the map or equivalent list, select each of the three changes and reach its dated evidence, geographic uncertainty and participation context by keyboard and in a narrow viewport.
- Friar Street remains discoverable with Timing unknown enabled; the Vision's 2040 title and consultation deadline do not become a construction date or a fixed pedestrianisation design.
- Broad Street Mall's dated conditional committee resolution is not displayed as verified current permission or construction. Its earlier lapsed permission remains in history; the whole mall is not shaded as scheduled for demolition.
- The theatre's reported construction and spring 2027 opening target are separate claims. Opening is not guaranteed and does not establish a precise construction-completion date.
- Changing a horizon explains the matched milestone. Undated records and past targets with unverified outcomes are visibly separate from positive time matches. Permission and delivery filters remain independent, including Unknown.
- Approximate areas remain labelled approximate even for work underway. Overlap cannot make two early records appear to have stronger delivery evidence. Missing geometry remains missing.
- The Vision invitation explains who seeks which input and its advertised deadline; it is not represented as an open application-comment window for all three cases. An inaccessible/unverified route is not labelled closed.
- A resident can explain an uncertainty, distinguish the shapes from verified site/demolition boundaries, and identify a relevant question or view and the appropriate official route where checked.

## Accepted initial scope and proposed first slice

Accepted **three curated changes across western/central Reading town centre, from The Hexagon/Broad Street Mall to Friar Street**, subject to evidence limitations. The initial viewport frames those places; it is not an official neighbourhood boundary, impact area or assertion of complete coverage. Inclusion is initial data in an explicit three-record list, not every proposal inside a drawn box or a fixed application limit.

| Record | Why include it | First representation |
| --- | --- | --- |
| Friar Street enhancements | Named early initiative and participation context | Indicative street corridor; unresolved scheme limits and physical timing |
| Broad Street Mall, PL/24/0173 | Developed proposal, conditional decision and earlier permission history | Approximate southern-mall location area; current permission and delivery explicitly unverified |
| Hexagon Studio Theatre | Dated evidence of construction and an opening target | Approximate north-side extension location; walkway retained as text while alignment remains unchecked |

The [feasibility note](../research/2026-11-01-source-visualisation-feasibility.md) records the earlier checks. The [content/geometry specification](../design/2026-11-01-three-case-specification.md) and [visual board](../design/reading-experience-board.png) record this checkpoint's source rechecks, design candidates and remaining gaps. The Delivery Plan categories differ across these cases; keep their document-specific meanings rather than treating them as a universal permission ladder. No source-map tracing or faithful 3D is necessary.

Recommend the first working vertical slice: manually curated evidence records → selectable 2D map and equivalent list → readable explanation/history → contextual official participation route, for all three cases. Start with all selected changes, displaying source-stated timing and unknowns without an interactive horizon/status filter. This is a proposed delivery order, not a reduction of the accepted experience: the next slice adds horizon and independent permission/delivery filtering once their remaining semantics are agreed. Next-year/next-five-years/all-known-future presets, past-target grouping and opening-to-use matching remain recommendations. Preserve seasonal wording in the first slice without inventing day boundaries.

Retain stronger fill for supported delivery, with readable outlines and labels. Permission does not increase fill strength by itself. The visual board proposes opaque pale/strong teal fills, dashed approximate edges and a neutral selection outline; demolition stays in text. Static rendering and contrast checks are recorded, while browser/interaction and resident checks remain outstanding. No overlapping transparency implies greater progress.

Proposed exclusions for this slice: accounts, internal comments, broad scraping/API ingestion, automatic document extraction, route/shadow simulation, street-level/3D reconstruction, comprehensive historic mapping and interactive timing/status filters. Contextual history, meaningful areas and timing explanations remain included. No implementation or provider choice is accepted by this recommendation.

Publication prerequisites: check reference geography and each generated extent; retain source-specific rights/attribution; inspect the official participation destination; recheck time-sensitive claims. Broad Street Mall may remain in the scope with an honestly dated last-known position if its current notice cannot be obtained; it must not acquire a guessed status. Do not convert the advertised consultation closing date into an unagreed launch deadline.

Proposed resident validation: 3–5 regular town-centre users attempt the acceptance examples. Record misconceptions and whether they can form an evidence-backed question/view. Repeated confusion about delivery, geography or participation triggers revision; this is formative feedback, not proof of demand.

## Proposed test interfaces

See [architecture interfaces](../architecture.md#proposed-modules-and-interfaces). Recommendations, not approved implementation:

- `validateCatalogue(input)`: accepted unknown/missing geometry versus invalid supplied data; namespaced identity, evidence/history references and provenance. Returns structured issues; never verifies source truth.
- `explore(catalogue, {locationId, selectedId, asOfDate})`: consistent list/map/detail claims, dated delivery, uncertainty, history and participation presentation. Explicit viewing date; no hidden clock or external calls. This does not reconstruct historical knowledge from a newer catalogue.
- Actual browser interface: select by map and native HTML list controls, read equivalent evidence/history and follow clearly named official links; failure of the map does not lose the list. Test real Leaflet integration rather than mocking renderer internals.

Expected values come from the checked specification/source register, reviewed independently of transformation code. Keep actual-source fixtures and synthetic edge cases separate. No verified approved-but-unbuilt source case has been established; synthetic cases can test that rule but cannot fill the evidence gap.

### First-slice observable examples

Use **2026-11-01, Europe/London** as the fixed baseline. These are unrun acceptance specifications, not new claims of source verification.

| Example | Expected observation / interface |
| --- | --- |
| All initial records | Three list entries and three labelled map locations; incomplete-coverage notice. Selecting each by either route exposes the same dated claims, sources, uncertainty, history and participation context. Count derives from data. |
| Friar Street | Early initiative, physical timing unknown and indicative corridor. No fixed pedestrianisation layout, 2040 construction date or consultation-as-construction date. |
| Mall | Conditional committee resolution dated 2025-04-30; current issued permission and delivery unverified. Lapsed 182137 and withdrawn PL/24/0174 remain distinct history; conflicting affordable-housing figures remain in evidence notes. No whole-mall demolition polygon. |
| Theatre | Work reported 2026-10-07 and opening target spring 2027, with no invented day/completion claim. Original/revised design history and unverified issued variation are readable. Approximate area stays distinct from the existing auditorium. |
| Passage of time | At synthetic 2028-01-01 without new evidence, the spring 2027 target is past with outcome unverified; the 2026 work report remains dated, not a claim that work is currently underway. At 2026-12-01 the advertised consultation deadline is past, extension unverified; do not claim the form is closed. This recommends copy behaviour, not a freshness TTL or seasonal matching convention. |
| Participation | Organiser, requested town-centre priorities, advertised 2026-11-30 deadline, check date and official invitation are shown. Form operation remains unverified and there is no verified scheme-specific comment route. StreetFlux collects no response. |
| Geometry/failure | Synthetic missing geometry retains a list/detail record. Invalid supplied geometry yields a validation error rather than silent plotting. Synthetic overlaps offer every matching choice without darkening fill. Renderer failure leaves readable list/evidence. |
| Reuse/history | A clearly synthetic other-authority record can share a local application reference with Reading without identity collision. Add a dated revision without losing earlier evidence/history. No shared rule branches on case name, authority or count. |
| Independent status | A synthetic issued-permission claim with unknown delivery remains unknown delivery and receives no stronger delivery fill. An unmapped source category remains uninterpreted; a Reading label is not a UK-wide status rule. |
| Accessible reading | Keyboard can reach every record/source/link; selection remains understandable with screen reader, colour disabled, 200% text zoom and narrow list/detail layout. Approximation, coverage and attribution remain visible in overview, selected and site-scale map states. |

Full-year filtering examples in the [design specification](../design/2026-11-01-three-case-specification.md#observable-acceptance-examples) remain targets for the subsequent timing/filter slice. Seasonal boundary comparison, ongoing-work matching, exact presets, filter vocabulary and default past-target grouping require agreement before executable tests fix them as behaviour. No silent calendar convention is selected here.

## Next steps

1. Review the [technology comparison](../research/2026-11-01-technology-options.md), architecture interfaces and proposed first-slice delivery order. No need to re-approve the three-case scope. No further product answer blocks completion of this planning checkpoint.
2. When implementation is requested with a chosen stack/slice, prepare permitted checked fixtures and observe a relevant failing test through the public interface before implementing that behaviour. Progress through the same slice with green-test refactoring.
3. Document/run actual install, dev, test, browser-test, lint, type-check, data-validation, dependency and build commands in README. Inspect map/list/evidence and accessibility in a browser. Record failures and material gaps honestly.
4. Update this plan and stop for user inspection after this one working slice. The user commits; do not commit/push or begin another slice automatically.
5. Subsequently agree timing/filter details and implement that slice separately. Before public release, recheck time-sensitive evidence, source rights, participation destination and geographic readability; resident validation remains outstanding. No hosting account or paid provider is required for local inspection.

## Decisions and evidence

The UK expansion goal, Reading pilot, combined resident outcome, three-case initial data scope, early-initiative evidence threshold and separation of documented detail from delivery progress are agreed. The user explicitly reiterated future multi-location ingestion and change tracking. Detailed visual encoding and interaction remain proposals; evidence access failures are not product decisions. Planning changes documentation/design data only; application implementation begins with an agreed slice.

## Progress and verification

- Updated the working preferences, project brief, and architecture direction to record the Reading pilot, eventual UK support, and ingestion boundaries.
- Application implementation has not started. No application checks or resident validation have been performed.
- Documentation harness verification: `python scripts/check_harness.py` passed on 2026-11-01 (6 skills, 21 pinned files, 14 Markdown files checked). This validates the harness, not application behaviour.

## Unresolved issues and next action

The scope and reviewed checkpoint are recorded; resident demand is not validated. Current mall permission/delivery, issued theatre variation notice and response-form operation remain unverified. Reference geography/candidates are checked only at vicinity level; exact footprints/walkway remain absent. User design review does not establish survey accuracy, rights clearance or interactive accessibility. Browser/resident checks are outstanding. Seasonal boundaries, exact controls and the proposed slice ordering remain recommendations. Architecture, stack and provider recommendations await review; no choice has been accepted.

Next action: when the user requests implementation, record the chosen stack and first-slice scope and begin stage 6. The planning checkpoint is committed; do not repeat its review as an automatic gate. Preserve settled decisions and evidence gaps. Until that transition, planning only: no application code, dependencies, services, commits or pushes.

### Stage and skill audit (2026-11-02)

The original audit recorded the user's committed architecture/technology and slice-planning checkpoint, with stage 6 next. The user subsequently authorised the first slice and accepted its stack; this audit is now advanced to local inspection after stages 6–10. This does not approve deferred timing/control details. Earlier dated entries remain historical records.

| Stage | Current position | Confirmed skill use / prospective use |
| --- | --- | --- |
| 1. Foundations/research | Initial work complete | Skills installed and documented; installation is not evidence of use. No complete historical skill-use log. |
| 2. Discovery/scope | Resident outcome and three cases agreed; demand unvalidated | No explicit skill-use record for these rounds. Use `domain-modeling` for future domain-term changes; `grilling` only for a requested stress-test or applicable survey workflow. |
| 3. Feasibility/design | Checkpoint reviewed/committed; evidence gaps remain | Source research, geometry checks and static board inspection recorded; no named skill invocation confirmed by the log. |
| 4. Architecture/technology | Comparison/interfaces prepared and committed | Confirmed: `codebase-design` and its deepening reference, recorded in the architecture checkpoint below. |
| 5. Deliverable slices | First slice accepted and implemented; filters deferred | Public interfaces informed by `codebase-design`; subsequent TDD execution recorded above. |
| 6. Implementation | First authorised slice implemented | Confirmed: local `tdd`, `codebase-design`, Sites local-only workflow. No new domain terms. |
| 7. Application/code inspection | Chrome tests/screenshots and code review completed; limits above | Keyboard/axe/reflow and visual inspection. Computer-use guidance applied to native attempt, which timed out; headless screenshot inspection succeeded. |
| 8. Defects/requirements | Map readability and test-server teardown defects fixed | Confirmed: `diagnosing-bugs` and `tdd`. No filter-scope expansion. |
| 9. Independent review | Optional; not performed | Separate agent only when explicitly requested. `improve-codebase-architecture` is a distinct, explicitly requested architecture survey, not the default review step. |
| 10. Final verification/commit | Application checks passed as recorded; awaiting inspection | Python harness unavailable; supplementary checks passed. User commits manually; no commit/push performed. |
| 11. Resident validation | Not started | Resident tasks and feedback; no dedicated local skill. Can begin with an early working prototype. |

Future progress entries should name skills actually used and their purpose; distinguish intended use from completed use. Do not reconstruct missing historical invocations from the presence of a glossary, tests or installed skills. The original audit had documentation/link checks only; subsequent application verification is recorded in the implementation checkpoint above.

### Architecture and technology planning checkpoint (2026-11-01)

- Recorded the user's confirmation that the feasibility/design checkpoint was reviewed and committed. Advanced workflow to architecture/technology and deliverable-slice planning; detailed recommended semantics were not promoted to decisions.
- Read the requested documents, local codebase-design skill and deepening reference; inspected the actual PNG, GeoJSON metadata and relevant research handoffs.
- Compared three application stacks, Leaflet/MapLibre, local OSM/MapTiler/OS geography options and static hosting constraints using current official sources. Recommended React/TypeScript + Vite + Leaflet with local checked reference data and no runtime provider dependency. No ADR: no costly-to-reverse choice is accepted.
- Defined catalogue validation and resident exploration interfaces, manual source-update/history flow, source-specific interpretation, renderer isolation and executable dependency-check direction. Refined the first vertical slice and separated remaining timing/filter recommendations.
- Verification: `git diff --check` passed. Separate Node-based checks passed for local links across 21 Markdown files (including six skill entrypoints) and verified all 21 pinned skill files unchanged. `python scripts/check_harness.py` and `py scripts/check_harness.py` could not start because neither launcher is available; the Python harness is not claimed passed. Reviewed the document diff and new comparison for scope, source attribution, interface clarity and decision status. No application install, test, build, browser or resident check ran; no application exists.

### Scope acceptance and design checkpoint (2026-11-01)

- Recorded the user's acceptance of Friar Street enhancements, Broad Street Mall and Hexagon Studio Theatre, subject to evidence limitations. These are initial data; shared behaviour must support later locations and evidence updates without hardcoded case names, counts or council status rules.
- Prepared the checked specification, source register, three indicative geometry candidates, 17-feature OSM reference subset and a static map/list/detail/narrow-view board. Retained ODbL provenance and attribution; no source drawings or council images redistributed.
- Resolved direct access to the October theatre article and confirmed the council's actual consultation link. Added original/revised theatre design history and checked its north-side location. The consultation destination returns a JavaScript shell; HTTP success does not establish a working form. Mall live register extraction remains unusable.
- Refined observable examples for unknown timing, seasonal targets, stale evidence, independent permission/delivery filters, history/conflicts, missing/overlapping geometry, participation deadlines and later location data. The examples are a specification, not passing application tests.
- Rendered and visually inspected the 1480 × 1120 board. Checked colour contrast and coordinate order/ranges, polygon closure and corridor joins. No interactive UI or resident validation performed. Browser fallback ended on URL-identification failure.
- Verification: `git diff --check` passed; local Markdown link check passed across 20 files. Both `python scripts/check_harness.py` and `py scripts/check_harness.py` failed to start because the launchers are unavailable; the harness is not claimed passed for this checkpoint. All 20 reference/candidate features passed coordinate-order/range checks and polygon closure checks; the two indicative rectangles have nonzero area and all five corridor joins match exactly. Contrast calculations and static image inspection are detailed in the specification. No application test, build or interactive browser check ran.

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
