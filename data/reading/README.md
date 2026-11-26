# Reading curation

`catalogue.json` transcribes the checked content specification of 2026-11-01, reviewed by Codex against that specification during implementation on 2026-11-02. This is not a new source audit or independent corroboration. Source check dates remain 2026-11-01. S7's two linked publications have separate source IDs. No source documents/images are bundled.

The mall's location explanation adds the targeted 2026-11-26 text check of S2, PDF p.12, section 2.2 (cover counted as page 1). Its claim-specific check date is separate from the source-wide 1 November check and the geometry's 1 November check; it does not refresh permission or delivery evidence. The officer report supports the southern location, not rectangle coordinates. The existing rectangle matches the recorded editorial bounds and OSM mall/Queens Walk/Düsseldorf Way anchors; no coordinates were changed or official boundary traced. Exact placement and scheme extent remain unverified. See [ticket #3](https://github.com/justinvic19/street-flux/issues/3).

Location explanations belong to records independently of geometry, so documentary location evidence remains readable when a shape is unavailable. The other two cases retain their existing presentation pending their separate tickets.

The composition module joins editorial IDs to the existing indicative GeoJSON, preserving its provenance. Canonical geometry remains in `docs/design/`; the build serves the same bytes as downloadable assets. No coordinates were redrawn during implementation. The original OSM object/node versions remain in the reference download. These approximate locations do not establish application, demolition or impact boundaries.

Updates: inspect the evidence, append a dated source observation and history/revision, record relationships and conflicts, validate, then inspect the rendered difference. Do not overwrite earlier events to create a current label. Correct transcription mistakes explicitly; a changed source position needs a new observation. See the active plan for unresolved source and publication gaps.
