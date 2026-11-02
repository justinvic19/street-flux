# Reading: checked content and geometry specification

Planning/design checkpoint, 2026-11-01 (Europe/London). The user accepted Friar Street enhancements, Broad Street Mall and the Hexagon Studio Theatre as the initial three cases, subject to evidence limitations. This specification and the [visual board](reading-experience-board.png) are reviewable design proposals, not an implemented experience or publication approval. No stack or map provider has been selected.

Subsequent checkpoint review, 2026-11-01: the user confirmed review and commit of these artefacts and requested architecture/technology planning. Preserve the accepted scope and settled decisions; detailed controls and timing semantics identified below as recommendations remain proposals. Design review does not resolve the recorded source, geometry, rights, browser or resident evidence gaps. See the [active plan](../plans/0001-first-development.md) and [technology comparison](../research/2026-11-01-technology-options.md) for the current stage.

## Deliverables and scope

- [Visual board](reading-experience-board.png): map/list, selected theatre explanation, evidence, uncertainty, participation, and a narrow-view composition. Static artwork; controls and links pictured here do not operate.
- [Reference geography](reading-reference.geojson): 17 selected OpenStreetMap features, with object/node versions and source references. Existing geography only.
- [Indicative geometry](reading-indicative-geometry.geojson): three explicitly inferred design candidates. These are approximate locations, not application boundaries, demolition extents, building footprints or impact areas.

These cases are initial curated data. Their names, count, local authority, source categories, viewport and dates must not become shared application rules. Longer-term support includes multiple UK locations, ongoing ingestion and change tracking. For now, manual curation with dated evidence and retained history is sufficient; no nationwide ingestion framework is proposed.

## Source register and checks

All checks below were made by Codex on 2026-11-01. Publication/update, event and retrieval dates are distinct. PDF page numbers count the cover as page 1. Text inspection does not imply that graphics, a decision notice or the live service were inspected. Source documents and images are linked, not redistributed.

| ID | Source and locator | Source/event dates; checked result |
| --- | --- | --- |
| S1 | [Draft Delivery Plan](https://democracy.reading.gov.uk/mgConvert2PDF.aspx?ID=39924), pp.14–18; Friar Street column p.18 | Attachment to June 2026 committee material; independent publication date unknown. Extracted text rechecked. Friar Street is an investigation; document categories are Pipeline, Planned and COMMITED for the three cases respectively. Preserve these as source-specific labels, not a permission ladder. |
| S2 | [Mall officer report](https://democracy.reading.gov.uk/documents/s35462/ABB-24-0173-Broad%20Street%20Mall%20-%20APPENDIX%201.pdf), pp.12–14, sections 2–3 | 2025-04-02. Rechecked southern-mall scope, public realm, partial demolition and earlier application history. The existing shopping centre is not wholly replaced. Ground/basement extents differ. |
| S3 | [Mall committee minutes](https://democracy.reading.gov.uk/mgAi.aspx?ID=16933), item 25, minutes/resolution | Meeting 2025-10-08; records the 2025-04-30 resolution subject to a satisfactory section 106 agreement and October access amendment. Readable. This is not an issued decision notice. |
| S4 | [Housing hearing statement](https://images.reading.gov.uk/2026/01/EX046-RBC-Hearing-Statement-Matter-3.pdf), printed p.8, section 3.2.18 | January 2026; describes mall resolution subject to section 106. Retained as a dated position, not proof of November status. |
| S5 | [Theatre construction update](https://www.reading.gov.uk/news/walkway-to-studio-theatre-and-the-hexagon-in-place/), construction and closing paragraphs | Updated 2026-10-07; physical progress reported at that date. **Access gap resolved:** direct HTTP retrieval returned 200 and readable article text, corroborating the indexed version. Roof/walkway in place; opening expected spring 2027. No completion or public walkway-opening claim. |
| S6 | [Theatre variation report](https://democracy.reading.gov.uk/documents/s33887/ABB%20-%20241392%20Hexagon.pdf), p.1, sections 1–3; appended original report pp.15–17 | 2025-01-08. Records original permission 240063 dated 2024-04-24, followed by a revised design including removal of the third floor. Appended report places the extension at the north-side back-of-house area. It is contextual location evidence, not the current footprint. |
| S7 | [Theatre variation minutes](https://reading.moderngov.co.uk/mgAi.aspx?ID=15081), item 68, resolutions 1–2; [council project page](https://www.reading.gov.uk/leisure/revitalising-the-hexagon-and-central-library/hexagon/), revised proposals | Committee 2025-01-08; project page updated 2025-01-27. Revised design authorised subject to conditions; officers empowered to finalise conditions for issue. Do not substitute this for inspection of the issued variation notice. The project page explains the cost-led revision. |
| S8 | [Council Vision invitation](https://www.reading.gov.uk/news/your-vision-of-reading-town-centre-in-2040/), consultation paragraphs and outbound link | Updated 2026-10-19; advertised closing date 2026-11-30. Direct HTTP 200. Checked the actual link to [Go Vocal](https://reading.govocal.com/en-GB/projects/town-centre-vision-consultation); destination returned HTTP 200 but only a JavaScript shell. Questions, account requirements and submission availability remain unverified. |
| S9 | [Planning register and conditions](https://www.reading.gov.uk/planning-and-building-control/planning-applications/search-planning-applications/), conditions and register link | Conditions page updated 2025-10-30. Register extraction returned Loading/CSS Error; search did not establish a later mall notice. This is an access limitation, not evidence that no later decision exists. |

Browser fallback failed: in-app access host unavailable; native Chrome automation stopped because its current URL could not be identified confidently. No consultation response, login, council contact or external message was sent.

## Content to show

The source IDs below travel with claims. Each record also carries location Reading, planning authority Reading Borough Council where applicable, retrieval/check date, original source wording/category, and any normalization explanation. The proposed IDs in the geometry file are editorial identifiers, not council references or a schema decision.

### Friar Street enhancements

**Resident summary:** “The council is investigating changes to Friar Street, including possible partial pedestrianisation, bus access and delivery arrangements. The design and physical-change timing are not established in the checked material.” [S1]

| Field | Checked content / display rule |
| --- | --- |
| Kind and detail | Early planning initiative; feasibility and traffic modelling proposed. Do not show a settled road layout, closure or removal of all buses. |
| Permission | No scheme-specific permission verified. This is not a refusal or a claim that a particular consent is required. |
| Delivery | Unverified. The source establishes investigation, not construction. Pale fill plus “Early initiative”; never “will be built”. |
| Timing | Unknown. Neither “2040” in the Vision title nor the consultation deadline is a physical-change milestone. |
| Geography | Indicative corridor on a checked named street segment. Scheme limits unknown; display width is a symbol, not a measured road or affected-property width. |
| Participation | Town-centre priorities invitation, with Friar Street as context. No current scheme-specific route verified. |
| History | Retain this dated initiative/source version. No earlier scheme is asserted without supporting evidence. |

### Broad Street Mall

**Resident summary:** “A residential-led redevelopment is proposed for the southern part of Broad Street Mall and nearby public space. The committee resolved to grant permission subject to a legal agreement. We have not verified the current issued permission or construction position.” [S2–S4]

| Field | Checked content / display rule |
| --- | --- |
| Application | Reading Borough Council: PL/24/0173. Retain source forms of the reference; interpretation belongs in Reading curation. |
| Permission | Conditional resolution, 2025-04-30, documented again in October 2025 and January 2026. Current permission unverified. Do not display simply “Approved” or “Awaiting agreement today”. |
| Delivery and timing | No verified physical start/completion date or progress; Timing unknown. No darker fill from permission or the document label Planned. |
| Geography and demolition | Approximate southern-mall area; partial demolition described in text. Do not shade the whole mall or equate the rectangle with the demolition footprint. |
| History | Earlier 182137 permission: granted 2021-12-06, lapsed 2024-12-06. Separate enabling PL/24/0174: withdrawn 2025-03-21 after main-application changes. October 2025 amendment concerns an access option. Keep these as distinct events. [S2, S3] |
| Conflict | S1 gives 12.5% affordable housing; S2 gives 10.1%. Neither is selected as current fact. Omit the metric from the card and retain both in evidence notes pending amendment evidence. |
| Participation | Council register/search link with reference, labelled for checking documents; no verified current application-comment window. Vision invitation is about town-centre priorities. |

### Hexagon Studio Theatre

**Resident summary:** “A new studio is being added beside the existing Hexagon. The council reported the roof and connecting walkway in place on 7 October 2026. Its opening target is spring 2027.” [S5]

| Field | Checked content / display rule |
| --- | --- |
| Delivery | “Work reported · 7 October 2026”. Stronger fill derives from that dated physical-progress report. Do not turn it into an unchecked live construction assertion. |
| Timing | Opening-to-use target, spring 2027; completion date unknown. No invented day, guaranteed opening, or inference that the walkway is publicly accessible. |
| Permission | Original permission recorded for 2024-04-24 in S6; revised design authorised by committee 2025-01-08 in S7. Issued variation notice/current conditions not checked. Permission and delivery remain separate. |
| Geography | Approximate area north of the existing auditorium, west of Queen's Walk. Existing Hexagon outline is neutral context, not all new construction. No walkway line until alignment is checked. |
| History | Original 2024 design → proposed 2025 revision → January authorisation → October 2026 construction report. Describe the revision explicitly; do not show removed upper-floor facilities as current. Historic backstage demolition is not a future site-wide demolition warning. |
| Participation | No current scheme-specific route verified. Broader Vision invitation may inform cultural priorities; do not imply it reopens the theatre permission. |

## Participation copy and fallback

Proposed panel: **“Have your say about town-centre priorities”**. Reading Borough Council seeks priorities and ideas for the town centre, including public space, travel, homes and cultural provision. Advertised deadline: **30 November 2026**. Invitation checked: **1 November 2026**. [S8]

Use **“View council invitation”** as the primary link while form operation is unverified. Show the official destination as a secondary link labelled “Council response platform — availability not checked”. Do not use “Comment on this application” or an unconditional “Respond now”. Link outage means unverified, not closed. Once the advertised date has passed, say “Advertised deadline passed; extension not verified” unless new evidence changes it. Never count this date as a construction milestone or a launch commitment. StreetFlux collects no comments.

## Geometry provenance and review

The [OSM extract request](https://api.openstreetmap.org/api/0.6/map?bbox=-0.983,51.451,-0.966,51.459) succeeded through direct retrieval. The request bounds are navigation/reference bounds, not scheme coverage. Raw response was held outside the repository; the selected reference subset is retained. Raw locally saved UTF-8 file SHA-256: `98BFE9479C3F1830002740A0B2FC83F0F751A8EEFA6F27FE0EFC6CFC3F8D1F26` (hash of the saved representation, not server bytes).

Source coordinates are WGS84 geographic degrees; XML lat/lon become GeoJSON **[longitude, latitude]**. No geodetic reprojection, PDF tracing, geocoding or architectural reconstruction was performed. Object versions and node versions in the reference file pin the inspected coordinates; a way version alone cannot pin subsequent node movement. The design board uses a local equirectangular display approximation: x = 392 + (longitude + 0.9790) × 64000; y = 222 + (51.4574 − latitude) × 102800. This preserves local east/north relationships at approximately cos(51.455°), without claiming survey accuracy or distances.

| Candidate | Derivation and manually checked anchors | Remaining geographic limitation |
| --- | --- | --- |
| Friar Street | Join OSM ways 2986300 v19, 43134665 v19, 1081249948 v11, 874010135 v16, 36147328 v18 and 1497988279 v1; reverse the last two, remove duplicated joins. 32 vertices, west to east from [-0.9763401, 51.4565661] to [-0.9701696, 51.4566638]. Named street and Greyfriars landmark checked in the extract. | Editorial segment; does not establish the initiative's endpoints. Wide stroke is screen symbology only. No buffer/impact-area polygon is supplied. |
| Mall | Editorial rectangle, west/east −0.97725/−0.97555 and south/north 51.45410/51.45460. Checked against OSM mall way 41422149 v19, Queens Walk 3247685 v10 and Düsseldorf Way 3247687 v13; consistent with S2's southern-side description. | Intentionally simplified vicinity. Includes no asserted legal extent, demolition outline, tower arrangement or basement boundary. |
| Theatre | Editorial rectangle, west/east −0.97825/−0.97755 and south/north 51.45412/51.45440. North of OSM existing theatre way 41424282 v15 and west of Queens Walk; consistent with S6's textual location. | Position checked at vicinity level only; no verified current extension footprint. Walkway endpoints/alignment omitted. |

Codex compared object names, coordinate ranges, east/north relationships and the rendered shapes to the source descriptions. Automated checks confirmed all 20 features have two-coordinate positions in the retrieved Reading bounds and all polygon rings close; indicative rectangles are nonzero, axis-aligned rings. The corridor joins share coordinates. These technical checks were desk checking by the same curator, not an independent survey. Subsequent user review of the design checkpoint is recorded above; in-browser inspection and any independent geographic verification remain outstanding. If an extent proves misleading, retain the record and state geometry unavailable rather than inventing another boundary.

### Output-specific reuse

The reference subset and OSM-derived indicative geometry are supplied under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), with **© OpenStreetMap contributors** attribution and the [OSM copyright link](https://www.openstreetmap.org/copyright). This deliberately keeps the derived geometry available with the board; it does not claim that the wider factual evidence collection must have one licence. The board includes visible attribution, following the [OSMF guidance](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines). No hosted tile service is used or selected.

The board uses original factual summaries and independently selected location symbols, not council graphics, applicant drawings or traced red lines. [Council source conditions](https://www.reading.gov.uk/planning-and-building-control/planning-applications/search-planning-applications/) remain relevant to submitted material. No new permission or legal opinion was obtained. The accepted schematic direction is preserved; approximation labels explain the representation and do not grant rights to copy other assets. An eventual changed output/provider requires its own review.

## Observable acceptance examples

These are the proposed specification for later behaviour tests, not claims that a static board passed interaction tests. Fix the example date at **2026-11-01, Europe/London**; test later dates separately.

1. **Discovery:** all three records appear in both map and list with an incomplete-coverage notice. Selecting a record by either route shows the same claims, source links and uncertainty. A missing geometry removes only its map shape, not its list entry.
2. **Unknown timing:** with a next-year horizon ending 2027-11-01, the theatre is a target match via its spring 2027 opening; Friar Street and the mall appear separately as Timing unknown when included. Disabling that group leaves one match. The 30 November consultation deadline and Vision 2040 title never create physical-change matches.
3. **Precision:** show “Opening target: spring 2027”, never an invented opening date. A horizon cutting through the season must say possible/partial overlap rather than assert a definite date match. The exact seasonal comparison convention is still a design recommendation to settle before executable tests; these full-year examples do not depend on a particular day definition.
4. **Staleness:** at a synthetic as-of date of 2028-01-01 with no newer evidence, retain the theatre's target under “Past target; outcome unverified” and its 2026 report as historical evidence. Do not move the target forward, mark complete, or claim work is still underway. Include this past-target group initially alongside unknown timing.
5. **Permission/delivery:** filter “Work reported” returns the theatre with its report date. Filter “Current issued permission verified” returns none on this evidence. Mall conditional resolution/history is still readable. Selecting “Unknown/unverified delivery” returns Friar Street and mall; this does not assert neither has started.
6. **History/conflict:** mall lapsed permission and withdrawn enabling application remain different linked events; the affordable-housing discrepancy stays visible in evidence notes. Theatre detail distinguishes the earlier and revised schemes. New evidence adds/revises dated claims without deleting prior versions or their sources.
7. **Geometry:** “Indicative corridor”/“Approximate area” stays visible in default, selected and site-scale states. Existing mall/theatre context is visually different from proposed locations. No rectangle is described as demolition or impact. A synthetic overlap test uses opaque fills and a list of all matching records; two pale shapes never darken into a delivery claim.
8. **Participation:** the panel identifies organiser, requested input, advertised deadline, check date and official invitation; it discloses form uncertainty and the absent verified scheme-specific route. At 2026-12-01 without extension evidence, the deadline is shown as passed, not as an open invitation or proof of form closure.
9. **Accessible access:** later UI checks must cover keyboard selection, visible focus, announced selection/result counts, source-link names, 200% zoom, narrow layouts, colour-vision simulation and map overlaps. No evidence or participation content should require manipulating a map or interpreting colour.
10. **Reusable initial data:** a clearly synthetic record for another UK authority can replace/add to the curated selection without changing shared timing, uncertainty or history rules. Different authority namespaces can contain the same local application reference. Source-specific categories remain uninterpreted until the relevant source mapping supplies meaning; no automatic UK-wide equivalence is assumed.

## Visual decisions and verification

Proposed treatment: pale opaque fill `#DCE9EC` for unverified physical delivery, stronger `#286576` for dated construction evidence; dark dashed edges and words indicate approximation independently. Neutral double outline indicates selection. No red demolition fill, transparency stacking or hatching is needed for this board. Existing buildings remain neutral context. This is a reversible visual proposal, not a universal planning palette.

The 1480 × 1120 PNG was rendered using local drawing tools and visually inspected. All three locations, explanatory labels, attribution, selected detail and narrow-view panel are readable without clipping at native size. The mobile composition represents a 400-pixel panel; it is not a tested responsive page. Contrast calculations: body/white 12.89:1; secondary/white 6.95:1; approximate outline/pale fill 5.59:1; delivery fill/white 6.54:1; links/white 7.47:1; selected text/fill 10.68:1. Pale fill itself is not the boundary cue. Existing context outlines are decorative, with named landmarks supplied in text.

Browser inspection, keyboard/screen-reader behaviour, actual zoom/site-scale layouts, colour-vision simulation and resident comprehension testing remain unrun. Browser automation ended on URL-identification failure; the artefact is therefore a static design review, not accessibility conformance evidence. Suggested formative check remains 3–5 regular town-centre users, recording whether they distinguish permission, delivery, timing, geographic approximation and the consultation's purpose.

## Remaining blockers and next actions

| Gap | Effect / next action |
| --- | --- |
| Mall issued decision and delivery | Keep current status unverified. Inspect the live register/issued notice when accessible; record any newer dated evidence without overwriting the conditional history. Does not remove this accepted case. |
| Response-form operation | Invitation/link verified; form unverified. Inspect the actual public form without submitting a response before promoting a direct response action. Fallback invitation remains usable. |
| Theatre issued variation notice | Retain the checked original-permission and committee-history wording. Inspect the notice before claiming current issued variation/conditions verified. Construction evidence is independently supported. |
| Geographic/editorial review | User design review is recorded. Reference/candidate geometry remains vicinity-level desk checking, not an independent survey; in-browser readability still needs inspection. Current footprint and walkway geometry remain deliberately absent. |
| Timing/control details | Full-year examples are concrete; seasonal boundary comparison, freshness presentation and exact controls remain proposed. Do not convert these recommendations into user-approved rules. |
| Browser and resident checks | Static board inspected; interactive and resident checks pending. Resolve any repeated confusion before wider use. |
| Architecture/technology | Subsequent planning now recorded in the active plan and architecture. Recommendations await review; no stack accepted or code implemented. |

Current next action: inspect the architecture/technology recommendation and proposed first-slice delivery order in the active plan. Specification/board review has been recorded; do not repeat that gate or treat it as source verification. No evidence gap requires the user to guess a source fact. No commit or push.
