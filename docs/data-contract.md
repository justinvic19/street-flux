# Data contract direction

Status: initial invariants; define an executable schema with the first checked source fixture.

## Evidence and dates

- Factual claims retain source identifiers, a retrievable URL or archival reference, and a page/section locator where available.
- Distinguish source publication date, event/effective date, and retrieval date. Unknown dates stay unknown.
- Separate source wording from our normalized interpretation. Preserve conflicts rather than silently treating the newest source as correct.
- Keep source attribution and reuse conditions with collected material. Do not commit material whose redistribution is unresolved; use a permitted excerpt or reference instead.

## Proposals and history

- A proposal and a planning application are related but not interchangeable.
- Status carries evidence and an as-of date when known. Unknown status is explicit; do not infer completion from approval.
- Replaced proposals remain accessible with their relationship to later records. Do not overwrite history.
- Hypothetical scenarios are visibly labelled and never used as factual evidence.

## Geometry

- Record whether geometry describes a site boundary, building footprint, existing place reference, impact area, or approximate location. An existing place reference locates the associated change using mapped geography. Establish proposed works and their extent separately.
- Record its source, original coordinate reference system when known, any transformation, and whether it is source-provided or inferred.
- Validate coordinate order, coordinate reference system, and geometry validity before displaying imported data.
- Missing geometry is allowed as missing information. Never invent a precise polygon to fill a gap.
- Approximation and inference must remain visible in the UI, not merely in stored metadata.
- Documentary location evidence is separate from the coordinate/reference source and drawing method. An optional record-level location explanation preserves plain-language meaning, linked evidence with page/section locators and its own check date, drawing choices and unresolved extent, even when geometry is unavailable. A failed document access attempt preserves its own date and outcome without changing the recorded content check. A targeted location check does not refresh source-wide, permission, delivery or geometry checks.

## Independent fixtures

For the first slice, create a small permitted source fixture and manually checked expected record. Record who/what checked it and any unresolved uncertainty. Include cases that distinguish approval from completion and approximate geometry from a verified boundary. Synthetic examples must be labelled synthetic; they do not count as verified source evidence.
