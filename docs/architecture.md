# Architecture direction

Status: provisional; no application implementation or stack chosen.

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

Choose an appropriate executable dependency check with the stack. These rules are currently documented, not automatically enforced.

## Design review

What does a caller need to know? What complexity is hidden? Where will source changes be contained? Does the test exercise the same interface as the caller? For consequential designs, compare another plausible interface before choosing. Do not create speculative extension points.
