# Architecture direction

Status, 2026-12-05: the user accepted the local Reading app, including committee observation history/scheduling, the map workspace and source-backed design context. React/TypeScript + Vite, Leaflet and checked local OSM geometry remain the implemented stack. Interactive filters and their remaining timing/status semantics are deferred. The dated comparison remains the record of alternatives, not deployment authority.

The resident interface is a Vite-built React/TypeScript application with a Leaflet 2D map, local checked reference/indicative GeoJSON and manually curated versioned evidence. The browser requests OSM Standard street tiles directly; those tiles are context, not proposal evidence. A separate local Node checker and scheduler fetch committee HTML and preserve source snapshots and observation history outside the public build. Vite dev/preview middleware serves interpreted local discovery reports to the app. A static build alone does not run those checks or provide that local report endpoint. No database, geocoder or production service is configured. The [technology comparison](research/2026-11-01-technology-options.md) records alternatives, dated documentation, licences, costs and hosting constraints. No deployment is authorised.

Implementation map: `data/reading/curate.ts` supplies interpreted records to `src/catalogue/index.ts`; `src/exploration/index.ts` accepts validated data and an explicit date; `src/ui/Explorer.tsx` and `MapView.tsx` render it; `src/app` assembles data/configuration and validates any packaged design images. `scripts/reading-discovery` owns the committee checker, local report storage, history and schedule. `src/exploration/agenda-observations.ts` validates their display contract; `src/ui/AgendaEvidence.tsx` renders that evidence. `vite.config.ts` connects the local report endpoint to `src/app/main.tsx`. The map loads separately so its failure leaves the list/evidence usable. `scripts/validate-data.ts` uses the same catalogue validator as the app and adds Reading-specific extract checks. ESLint and the TypeScript-resolved import check enforce the covered dependency boundaries; a deliberately forbidden import probe is documented in README.

Successful live council discovery remains unverified because requests returned HTTP 403; [#13](https://github.com/justinvic19/street-flux/issues/13) stays open. Deterministic fixture checks establish application behaviour, not live source access or reuse rights. Raw source snapshots and private runtime state stay in ignored `.local` folders. Current council design-image candidates remain descriptive external links; permitted-image display is verified with synthetic fixtures, not permission to redistribute council illustrations.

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

The accepted three Reading cases are initial curated data, not special cases in shared domain rules. The longer-term direction includes ongoing ingestion and change tracking: retain dated source observations and proposal versions rather than replacing history with a current label. The local committee checker and scheduler exercise this responsibility alongside curation; their bounded committee coverage does not establish comprehensive development discovery or nationwide source support.

## Dependency rules and current enforcement

- Domain code cannot import UI, map libraries, or source scrapers.
- UI code cannot reach directly into scraper implementations.
- Source adapters cannot depend on one another.

Lint and dependency checks cover the implemented `src` and `data` modules. The TypeScript-resolved checker currently does not walk `scripts/reading-discovery`; extending that enforcement is a recorded follow-up, not an existing guarantee. Some agenda UI wording remains specific to the Reading pilot and must be revisited before another location is added.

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
| Reading curation and committee discovery | Versioned curation and documented transformations from S1–S9 feed catalogue validation. Separately, the local committee HTML checker produces validated, dated agenda observations and display reports. | Contains council references/categories, interpretation rationale, geometry derivation and source-specific rights. Discovery snapshots and request outcomes remain distinct from curated facts and never imply verified permission, delivery or works boundaries. |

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
- Geometry role, inference flag, source/version, CRS and transformations. Existing context differs from proposal locations. Preserve OSM object and node versions. The current Mall and theatre outlines are existing building references; Friar Street is an indicative corridor. None supplies an application-site, demolition or impact boundary. The Mall's exact proposed boundary remains unresolved under [#3](https://github.com/justinvic19/street-flux/issues/3).

Manual update path: inspect evidence → add source observation and claim/proposal revision → record explicit supersession/conflict resolution → validate → review factual differences and rendered result → publish a new build when authorised. Earlier claims and sources remain reachable. Distinguish a transcription correction from a real proposal change and record its reason. Unavailable later evidence does not erase the dated position or prove closure/completion. No event-sourcing infrastructure or automated diff engine is required now.

Keep ODbL reference/derived geometry and downloadable provenance identifiable separately from summaries and software notices. Do not bundle council PDFs/images with unresolved redistribution rights. Later restricted source archives belong outside public assets; browsers receive only publishable records.

## Mapping and accessibility

Render local GeoJSON in Leaflet's standard geographic projection; the PNG board's pixel transform is not an ingestion algorithm. Keep WGS84 `[longitude, latitude]` storage and renderer conversion inside the map module. Avoid double-swapping coordinates. OSM Standard tiles add reference context, not proposal evidence. Tile failure leaves the overlays and list usable; total map failure leaves the list route.

The implemented map uses translucent fills with visibly distinct selection/hover states, existing-reference outlines and a zoom-dependent indicative corridor width. Useful viewport/zoom limits belong in location configuration. Identify the sparse reference subset and incomplete proposal coverage. At overlaps expose all matching choices; do not use opacity stacking or put exclusive evidence inside a popup. Approximate labels survive site-scale zoom; corridor screen width is not a ground buffer. Desktop uses a shared collapsible list/detail panel and mobile an expandable bottom panel, preserving equivalent evidence access.

The HTML list/detail is an equal route: every record, uncertainty, source and participation link works without map manipulation or colour interpretation. Use native controls, visible focus, descriptive links and restrained selection/result announcements. Preserve focus through selection. A failed map leaves list/evidence usable and explains the failure. SVG paths do not automatically inherit Leaflet marker accessibility; supply labelled selection controls or the equivalent list and verify both routes.

Recommend WCAG 2.2 AA as an implementation target, not current conformance. Check 200% text zoom, 320 CSS-pixel list/detail reflow, keyboard/no traps, screen-reader selection, contrast/non-colour meaning, touch, reduced motion and narrow layouts. Spatial map scrolling does not excuse detail overflow. Static contrast checks are inputs, not browser evidence. The Vite client application requires JavaScript for reading; if no-JavaScript content becomes necessary, reconsider prerendering before expanding routes.

## Executable verification

Implemented ownership: `src/catalogue`, `src/exploration`, `src/ui` (including map), `src/app` for composition, `data/reading` for curation/configuration and `scripts/reading-discovery` for the local committee pipeline. Do not scaffold empty folders solely to match this sketch.

- Catalogue/exploration cannot import UI, Leaflet, browser globals, network clients, Reading data or source parsers.
- Exploration consumes the validated model; UI consumes exploration output; composition connects data and modules.
- Source interpretation may use the input contract but not another council's interpretation. UI cannot import scrapers.
- Only the map module imports Leaflet. Reading viewport, references and category mappings stay in configuration/curation.

ESLint import restrictions and `scripts/check-dependencies.mjs` check the covered graph, including a deliberate forbidden-import probe. Do not allow dynamic imports in shared modules unless checks cover them. The script-adapter coverage gap is stated above; passing lint does not establish enforcement beyond that coverage.

Vitest tests catalogue/exploration and scheduling through public interfaces; Playwright tests the real dev and built applications. Check expected curated facts independently against S1–S9; synthetic edge cases are never source corroboration. Deterministic tests intercept all remote tile traffic before navigation with synthetic tiles and block other external source/image requests. Browser placement checks compare the result with the checked geography rather than trusting screenshots alone.

README records executable install, dev, unit/browser/built-browser, lint, type-check, data-validation and build commands with pinned compatible versions. Run relevant checks for each change and record actual outcomes; their existence does not claim that an unrun command passed.

## Growth and decision status

A synthetic second UK location tests independence from Reading; it is not a second production integration. Further ingestion can supply dated observations separately from a static resident site. Introduce a database, spatial index or production scheduling service only when an agreed update/query need justifies it; the current local scheduler does not establish such a service. Check jurisdiction-specific meanings before normalising them.

This update records accepted implementation rather than a new costly-to-reverse decision, so it adds no ADR. A later canonical identity/history migration, restrictive data licence or platform commitment may warrant one. Live council access, exact proposal geometry and real-image reuse remain separate evidence gaps; accepting or merging the local app does not resolve them or authorise deployment.
