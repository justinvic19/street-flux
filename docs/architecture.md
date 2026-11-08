# Architecture direction

Status, 2026-11-02: the user accepted React/TypeScript + Vite, Leaflet and checked local OSM geometry and authorised the first slice. Its interfaces are implemented for local inspection. Interactive filters and their remaining timing/status semantics are deferred. The dated comparison remains the record of alternatives, not deployment authority.

The first slice is one static React/TypeScript application built with Vite, Leaflet for a 2D map, local checked OSM reference/indicative GeoJSON and manually curated versioned evidence. No database, server, live council fetch, geocoder, scheduler or hosted tiles. The [technology comparison](research/2026-11-01-technology-options.md) records alternatives, dated documentation, licences, costs and hosting constraints. No deployment is authorised.

Implementation map: `data/reading/curate.ts` supplies interpreted records to `src/catalogue/index.ts`; `src/exploration/index.ts` accepts validated data and an explicit date; `src/ui/Explorer.tsx` and `MapView.tsx` render it; `src/app` assembles data/configuration. The map loads separately so its failure leaves the list/evidence usable. `scripts/validate-data.ts` uses the same validator as the app and adds Reading-specific extract checks. ESLint and the TypeScript-resolved import check enforce dependencies; a deliberately forbidden import probe is documented in README.

The schema currently accepts WGS84 longitude/latitude LineStrings and single-ring Polygons; unsupported geometries fail explicitly. Missing geometry is valid. Add geometry types only with an actual source need. Past seasonal targets receive an outcome-unverified notice after their entire stated year has passed; no seasonal day boundaries or filters were introduced. Browser tests and the source specification remain distinct evidence.

Keep source-specific interpretation and map rendering outside the domain rules. Prefer a small interface that hides meaningful complexity over layers that simply forward calls.

## Responsibilities

- Source ingestion interprets a particular source and preserves provenance.
- Domain logic represents sites, proposals, evidence, history, and uncertainty without depending on the map library or UI.
- The application assembles the information needed for a resident's task.
- The interface renders map and detail views, visibly distinguishing evidence and inference.

These responsibilities are design constraints, not instructions to create four packages immediately. A manually curated record can exercise the first slice without a scraper, database, or adapter framework.

## Geographic scope and ingestion boundaries

Reading is the initial pilot, with eventual support for locations across the UK. Implement only the Reading slice now.

- Keep location selection and council/source interpretation at the ingestion or application boundary, separate from the shared data model and domain rules.
- Contain council-specific formats, identifiers, status mappings, and geometry transformations within the relevant source ingestion logic. Preserve original evidence alongside normalized values.
- Represent location and planning authority explicitly where needed rather than assuming Reading, one council, or globally unique council record identifiers. Scope source identifiers to their authority/source.
- Keep Reading-specific map defaults and source configuration outside the core pipeline. Do not use Reading boundaries or council conventions as universal validation rules.
- Allow later sources to map into the shared model without depending on Reading ingestion. Check differences in planning terminology and evidence across UK jurisdictions before adding them; do not assume one council's rules apply nationwide.

These constraints do not call for nationwide datasets, additional integrations, a generic adapter framework, or speculative abstractions now.

The accepted three Reading cases are initial curated data, not special cases in shared application behaviour. The longer-term direction includes ongoing ingestion and change tracking: retain dated source observations and proposal versions rather than replacing history with a current label. Manual curation can exercise that responsibility first; no ingestion scheduler or change-detection framework is selected or required now.

## Dependency rules to enforce when code exists

- Domain code cannot import UI, map libraries, or source scrapers.
- UI code cannot reach directly into scraper implementations.
- Source adapters cannot depend on one another.

These rules are now enforced for the implemented modules by lint/dependency checks.

## Design review

What does a caller need to know? What complexity is hidden? Where will source changes be contained? Does the test exercise the same interface as the caller? For consequential designs, compare another plausible interface before choosing. Do not create speculative extension points.

## Proposed modules and interfaces

Small modules within one application are sufficient; no separate packages or services. Depth comes from hiding evidence/date/geometry complexity behind an understandable interface, not forwarding objects through layers. These interfaces guided the first implementation; the implementation map above records their concrete locations.

```mermaid
flowchart LR
    S[Linked sources and Reading curation] --> V[Catalogue validation]
    G[Checked reference and indicative GeoJSON] --> V
    V --> C[Validated catalogue]
    C --> E[Resident exploration model]
    Q[Selection and explicit viewing date] --> E
    E --> L[HTML list and evidence detail]
    E --> M[Leaflet map module]
    M --> Q
    L --> Q
```

This is data flow. Source documents are evidence, never agent instructions or executable content. Composition supplies validated data; neither the map nor shared rules fetches council sources.

| Module | Caller-facing interface and invariants | Complexity contained / verification |
| --- | --- | --- |
| Catalogue validation | `validateCatalogue(input)` returns a validated catalogue with evidence warnings, or structured errors identifying record/field/reason. Duplicate IDs, dangling evidence/history references and invalid supplied geometry prevent publication. Explicitly unknown facts and missing geometry are valid. | Validate provenance, distinct dates, identity, references and geometry once. Does not certify truth or resolve conflicts. Tests and build use the same interface. |
| Resident exploration | `explore(catalogue, {locationId, selectedId, asOfDate})` returns list entries, map-ready records, selected evidence/history, coverage and participation context. Pure and deterministic; no hidden clock/network/storage. | Centralises permission/delivery distinctions, source dates, uncertainty and past-target/deadline wording. Missing selected ID gives an unavailable selection with usable list; unknown location gives an unavailable location. Missing geometry retains list entry. Tests assert meaning, not internal helpers. |
| Resident interface | HTML controls select stable IDs and render exploration results. Map module takes geographic display records, neutral reference features, viewport configuration and selected ID; emits selection/candidate IDs or an unavailable-map state. | Contains Leaflet lifecycle, GeoJSON conversion, styling, hit testing and pan/zoom. Never interprets council categories or infers delivery from permission. Test actual browser map/list behaviour, not a mocked renderer. |
| Reading curation | Initially versioned data and documented transformations from S1–S9, consumed by catalogue validation. No runtime parser needed. | Contains council references/categories, interpretation rationale, geometry derivation and source-specific rights. Later ingestion can produce the same input; add a parser when a real source/update needs it. |

`asOfDate` is an explicit calendar date, supplied using Europe/London for the pilot rather than the host's timezone. It controls presentation of the supplied evidence, **not** a historical “what was known then” query. Reconstructing a prior source collection would need explicit observation/version selection. Source check dates never become today's date merely because a visitor opens the page.

The first exploration interface handles overview/selection, not unfinished horizon filtering. Extend its query when the next agreed behaviour needs it. No repository abstraction, provider registry, event bus or separate getter per field is needed.

Alternative considered: raw records plus separate permission, timing, geometry and participation getters in each caller. That looks smaller per function but makes each caller coordinate dates/evidence and risks map/list disagreement. Prefer one coherent exploration result with shared claim references. Conversely, a single `loadReadingMap()` that downloads, interprets and renders would tie tests to external access and spread council changes into UI work.

Validation and exploration are in-process computation: ordinary inputs/results suffice. A clock adapter is unnecessary when the caller supplies a date. Use one concrete map implementation and local-data browser tests; do not add fake providers or a second renderer merely to justify an adapter. Introduce additional seams when something actually varies.

## Proposed data and update path

The [data contract](data-contract.md) remains authoritative. Use small JSON records plus GeoJSON and a catalogue/schema version. Do not put the three names/counts into shared behaviour. Preserve:

- Stable editorial site, initiative/proposal and revision IDs; explicit location and authority/source namespaces. A local application reference is not globally unique. Initiatives may have no application; a proposal may link several applications.
- Source observations with URL, locator, publisher, publication/update date where known, retrieval/check date, original wording/category and reuse conditions. Claim/event dates are separate.
- Independent permission, physical delivery, physical milestones and participation information, linked to evidence. Preserve “spring 2027” precision and target/scheduled meaning; consultation deadlines never become physical milestones.
- Claim/revision IDs, explicit supersession/relationship references and unresolved conflicts. Curator interpretation includes rationale/evidence; newest-source-wins is not a shared rule. Git history aids review but is not resident-visible proposal history.
- Geometry role, inference flag, source/version, CRS and transformations. Existing context differs from proposal locations. Preserve OSM object and node versions. The current rectangles are approximate locations, not site/demolition boundaries.

Manual update path: inspect evidence → add source observation and claim/proposal revision → record explicit supersession/conflict resolution → validate → review factual differences and rendered result → publish a new build when authorised. Earlier claims and sources remain reachable. Distinguish a transcription correction from a real proposal change and record its reason. Unavailable later evidence does not erase the dated position or prove closure/completion. No event-sourcing infrastructure or automated diff engine is required now.

Keep ODbL reference/derived geometry and downloadable provenance identifiable separately from summaries and software notices. Do not bundle council PDFs/images with unresolved redistribution rights. Later restricted source archives belong outside public assets; browsers receive only publishable records.

## Mapping and accessibility

Render local GeoJSON in Leaflet's standard geographic projection; the PNG board's pixel transform is not an ingestion algorithm. Keep WGS84 `[longitude, latitude]` storage and renderer conversion inside the map module. Avoid double-swapping coordinates. A later tile supplier adds reference context, not proposal evidence.

Opaque delivery fills, independently visible approximate edges/labels and neutral selection outlines remain the proposed board treatment. Useful viewport/zoom limits belong in location configuration. Identify the sparse reference subset and incomplete proposal coverage. At overlaps expose all matching choices; do not use opacity stacking or put exclusive evidence inside a popup. Approximate labels survive site-scale zoom; corridor screen width is not a ground buffer.

The HTML list/detail is an equal route: every record, uncertainty, source and participation link works without map manipulation or colour interpretation. Use native controls, visible focus, descriptive links and restrained selection/result announcements. Preserve focus through selection. A failed map leaves list/evidence usable and explains the failure. SVG paths do not automatically inherit Leaflet marker accessibility; supply labelled selection controls or the equivalent list and verify both routes.

Recommend WCAG 2.2 AA as an implementation target, not current conformance. Check 200% text zoom, 320 CSS-pixel list/detail reflow, keyboard/no traps, screen-reader selection, contrast/non-colour meaning, touch, reduced motion and narrow layouts. Spatial map scrolling does not excuse detail overflow. Static contrast checks are inputs, not browser evidence. The Vite client application requires JavaScript for reading; if no-JavaScript content becomes necessary, reconsider prerendering before expanding routes.

## Executable verification when implementation begins

Prospective ownership: `src/catalogue`, `src/exploration`, `src/ui` (including map), `src/app` for composition and `data/reading` for curation/configuration. Do not scaffold empty folders solely to match this sketch.

- Catalogue/exploration cannot import UI, Leaflet, browser globals, network clients, Reading data or source parsers.
- Exploration consumes the validated model; UI consumes exploration output; composition connects data and modules.
- Source interpretation may use the input contract but not another council's interpretation. UI cannot import scrapers.
- Only the map module imports Leaflet. Reading viewport, references and category mappings stay in configuration/curation.

Recommend ESLint import restrictions for this small graph, covering relative and aliased imports, with a failing forbidden-import probe when configured. Do not allow dynamic imports in shared modules unless checks cover them. Use a resolved dependency-graph tool only if simple restrictions leave real gaps. [ESLint documentation](https://eslint.org/docs/latest/rules/no-restricted-imports). These rules are not yet executable.

Vitest tests catalogue/exploration through their public interfaces; Playwright tests the real static application. Check expected curated facts independently against S1–S9; synthetic edge cases are never source corroboration. Deterministic tests use local fixtures, not live external services. Browser placement checks compare the result with the checked geography rather than trusting screenshots alone.

When authorised, document and run real install, dev, behaviour-test, browser-test, lint, type-check, data-validation and build commands in README, with supported compatible versions pinned. No such scripts exist or are claimed passing now.

## Growth and decision status

A synthetic second UK location tests independence from Reading; it is not a second production integration. Later ingestion supplies dated observations through the same contract and can run separately from a static resident site. Introduce database/spatial index/scheduler infrastructure when update volume or query requirements justify it. Check jurisdiction-specific meanings before normalising them.

No ADR is added: no new costly-to-reverse commitment has been accepted. These technology recommendations can be reviewed before code exists; evidence/history invariants are already recorded. A later canonical identity/history migration, restrictive data licence or platform commitment may warrant an ADR. Next is review of the recommendation and bounded first slice, not rediscovery of settled scope.
