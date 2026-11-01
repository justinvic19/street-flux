# StreetFlux — Planning Data, 2D/3D Visualisation and Copyright: Research Handoff

**Prepared:** 1 November 2026  
**Discussion period:** 31 October–1 November 2026, building on earlier October civic-tech discovery conversations.  
**Status:** Research and design handoff only. No software was built, no planning PDFs were programmatically extracted, no 3D model was generated, no permissions were obtained, and no legal opinion was commissioned.  
**Companion document:** `StreetFlux-existing-apps-research-2026-11-01.md`, which covers existing development-map products, Reading Town Centre Vision 2040, Broad Street Mall, Friar Street and the wider resident problem.  
**Working name:** *StreetFlux*. The name was under discussion; this document does not treat it as a final naming decision.

## 1. Executive summary

This investigation began with a practical difficulty: Reading Borough Council's planning register initially appeared to demand a keyword and showed surprisingly little architectural detail. The discussion then examined whether there were more useful application records, APIs or geographical datasets, and whether the project's intended public 2D/3D visualisations could lawfully draw on published planning information.

The most important findings and qualifications are:

1. **The initial sparse example was a Building Control record, not a Planning Application.** It was also old. A more recent Planning Application was identified with plans, elevations, sections and supporting documents in its **Files** tab.
2. **Reading's Advanced Search can work without keywords.** This was reportedly tested in the prior investigation, but the interface and result cap still make it awkward for systematic geographic exploration.
3. **A geographic planning-application API exists outside the council**, notably UK PlanIt. No publicly accessible, officially supported Reading planning-application API was established. Independent data may be incomplete, approximately geocoded or subject to usage conditions.
4. **Public access to a planning drawing is not equivalent to an open licence.** Reading Council's terms constrain copying and onward reuse of submitted plans.
5. **Facts about proposed development are different from protected architectural expression.** Addresses, submitted heights, floor counts, area figures and land-use descriptions are generally factual information. Exact distinctive geometry, façades, roof compositions, drawing layouts and complete architectural reconstructions are more legally sensitive.
6. **A simplified 3D massing model is a plausible lower-risk starting point**, but using factual numbers does not automatically immunise a model that reproduces a substantial part of the architect's original design. There is no universally safe percentage or degree of simplification.
7. **A disclaimer improves transparency, not copyright permission.** It should explain that a future streetscape is approximate, independent and not an official prediction. It cannot itself legalise infringing reproduction.
8. **The civic purpose is urban impact, not architectural duplication.** The strongest intended experience is to let a resident explore possible consequences for walking routes, public space, street enclosure, sunlight and neighbourhood connectivity. This direction still needs actual resident validation.

This is a synthesis of the discussion and sources previously reviewed, **not a fresh legal audit**. Specific rights and conditions should be rechecked before public release.

## 2. User's explicit questions, motivations and positions

These are recorded as the user's expressed views, not assistant conclusions.

| Topic | What the user expressed | Status |
|---|---|---|
| Discoverability | The official Reading search seemed to require a text query, narrowing the results before the user knew what existed. | Direct experience and question. |
| Rich planning data | The first record showed a short description but not the expected dimensions or architectural plans. | Direct observation from the linked record. |
| API access | Asked whether Reading offered an API for searching or obtaining planning applications without keyword-driven browsing. | Research question; not a decision about provider. |
| Intended visualisation | Wants to use published dimensions and other information to recreate *possible future streetscapes*, including how daily walking routes and neighbourhood life might look. | Explicit product ambition. |
| Independent representation | Stressed that the app would not claim to show the developer's authoritative construction plan or exact future result. | Explicit intent. |
| Disclaimer | Asked whether an illustrative/recreational disclaimer could permit the proposed 2D/3D representations. | Legal question, not a validated legal solution. |
| Design vs facts | Asked which aspects of architectural plans could count as protected creative design and which could count as reusable factual information. | Core question addressed below. |
| Social value | Wants residents to understand and potentially influence developments, alongside substantial GIS/software engineering learning. | Project goal reiterated across the broader workshop. |

**No recorded decision:** The user did not approve a final implementation scope, commit to a particular API, select an actual redevelopment for a geometry extraction exercise or resolve copyright licensing.

## 3. Reading planning-register investigation

### 3.1 Why the first record appeared so sparse

The user's initial example was:

- [Reading register detail: `a0qP20000040HUTIA2`](https://publicregister.reading.gov.uk/pr/s/detail/a0qP20000040HUTIA2?c__r=Arcus_BE_Public_Register)
- Reported record reference: **BC/00/0058**.
- Category: **Building Control Application**, not Planning Application.
- Summary: two-storey extension; full building regulations application; approved; works reportedly commenced in March 2001 and completed in April 2003.
- No associated drawings appeared in that record during the earlier investigation.

The assistant explained the **process distinction**:

| Planning Application | Building Control Application |
|---|---|
| Addresses whether the proposed use, appearance, scale and impact of development should be permitted under planning policy. | Addresses compliance with building regulations, such as structural and fire-safety requirements. |
| Typically more useful for public consultation, land-use analysis, proposed elevations and external site changes. | May not expose the same architectural material in the public planning register. |

Reading Council says its online planning application records date from **October 1988**, while associated planning documents are generally available from **December 2005**. An early-2000s Building Control record is consequently a poor test of what modern planning submissions contain. [Official Reading planning-search page](https://www.reading.gov.uk/planning-and-building-control/planning-applications/search-planning-applications/).

### 3.2 A richer Planning Application example

The assistant then identified:

- **PL/26/1061 — 22 Northcourt Avenue, Reading**.
- Reported status in the earlier inspection: **Withdrawn**.
- Described as residential extensions, roof alterations, cycle storage and boundary changes.
- **Files** tab reportedly listed **21 supporting documents**.
- Reported document types included proposed ground- and first-floor plans, elevations, existing/proposed sections, proposed site and roof plans, gross internal area calculations, and a Design and Planning Statement.
- [Application and Files tab](https://publicregister.reading.gov.uk/pr/s/planning-application/a0zP200000BGAptIAH/pl261061?tabset-7417a=3).

**Why it mattered:** Detailed information was not necessarily unavailable. It could be distributed across numerous PDFs rather than represented in machine-readable fields.

**Evidence boundary:** The list and file count were reported in the earlier conversation, not independently rechecked for this handoff. The individual PDFs were not tested as complete inputs to a geometry-extraction pipeline. Whether they contain sufficient, consistently scaled dimensions for a defensible 3D model remains unverified.

### 3.3 Keyword-free advanced search and remaining limitations

Earlier assistant testing reported the following workflow:

1. Open [Reading's public register](https://publicregister.reading.gov.uk/pr/s/register-view?c__r=Arcus_BE_Public_Register).
2. Select **Advanced search**.
3. Change the register category to **Planning Applications** (the default was reportedly Building Control in the test).
4. Leave the address and description inputs empty.
5. Filter using an application status, ward, date range or application type instead.
6. Search without a keyword.

**Reported observations:**

- Searching for records marked `Under Consultation` worked with no address or description text.
- The interface displayed a **250-result cap**, prompting further narrowing.
- Some results marked `Under Consultation` were old (including records dating to 2019) or had decisions, indicating that this particular status value should **not** be treated as proof of a currently open response window.

**Implications for StreetFlux:** A user-facing map should not simply reproduce the register's categories without date and decision checks. Nor should a bulk ingestion process assume that the interface is an authoritative complete listing for a broad geographic query.

## 4. Application metadata, APIs and spatial data sources

### 4.1 Sources considered

| Provider | What was identified | Positive fit | Uncertainty or restriction |
|---|---|---|---|
| **Reading Borough Council / Arcus public register** | Authoritative individual application pages, dates, decisions and source PDFs. | Essential primary reference for verification and linking. | No open, documented planning-application API was confirmed in the investigation. Search interface is not a bulk-data product. |
| **UK PlanIt** | Public [API documentation](https://www.planit.org.uk/api/) for aggregated UK planning applications, geographical filters and GeoJSON. | Candidate application-discovery and map feed. | Independent service, no guaranteed SLA; frequency limits and positional/coverage quality need review. No live API response was independently retrieved in the earlier research. |
| **PlanNexus** | [Commercial API documentation](https://plannexus.io/docs) and reportedly a free tier. | Potential structured alternative. | Pricing, licensing, coverage and specific Reading data quality not evaluated here. |
| **Reading API portal** | [api.reading.gov.uk](https://api.reading.gov.uk/) exists. | Potential council integration contact point. | Earlier investigation did not find a publicly listed planning-application endpoint. Portal existence is **not** proof of open planning access. |
| **Arcus planning system** | Vendor-supported documented REST/SOAP integration capabilities were reported. | Suggests an integration may be technically possible. | Vendor APIs may require council permissions and credentials; no public entitlement established. |
| **MHCLG Planning Data platform** | [API and documentation](https://www.planning.data.gov.uk/docs), including planning-policy/geospatial datasets. | Useful for conservation areas, listed buildings and other contextual constraints. | Its [planning-application dataset](https://www.planning.data.gov.uk/dataset/planning-application) was reported as holding **zero records** during the 31 October review; not a comprehensive Reading applications feed then. |

### 4.2 PlanIt example — illustrative, not validated live output

The earlier research discussed this form of query:

```http
GET https://www.planit.org.uk/api/applics/geojson?auth=Reading&start_date=2026-01-01&pg_sz=100
```

The investigation identified documented capabilities such as bounding-box/polygon filtering, authority and date filters, metadata retrieval, and JSON/CSV/GeoJSON outputs. The precise query's parameters, live response, completeness and returned geometry must be verified before using it in implementation. In particular, a returned point may represent a geocoded address/postcode rather than the legal application site's red-line boundary.

### 4.3 A useful source-of-truth split — assistant suggestion

1. **Discover:** Use a suitable independent API and geography-based query to locate candidate applications.
2. **Verify:** Link the result to the corresponding official Reading record and documents.
3. **Interpret:** Extract only the information needed for resident questions; record source, date, application reference and uncertainty.
4. **Publish responsibly:** Never describe third-party aggregation, inaccurate coordinates or a stale status as an official council determination.

This is a proposed design, not a pipeline proven to work.

## 5. Copyright: why public inspection does not equal an open licence

### 5.1 Reading Council's actual restriction

Reading's [planning search and conditions](https://www.reading.gov.uk/planning-and-building-control/planning-applications/search-planning-applications/) state that submitted plans, drawings and material are protected. They describe permitted use of downloaded/printed material for **consultation, comparisons between current and previous schemes, and checking completed development against approvals**, and restrict further copying without the rights holder's permission.

This matters because the architect, employer, developer or another rights holder may own copyright; the council's decision to make material inspectable for planning purposes is not automatically a licence for an unrelated website to republish or adapt it.

The earlier assistant referred to **Section 47 of the Copyright, Designs and Patents Act 1988**. Section 47 contains particular public-inspection/statutory-register exceptions, but it should not be characterised as a general open-data licence for all documents displayed on the register. [Legislation: section 47](https://www.legislation.gov.uk/ukpga/1988/48/section/47).

### 5.2 Relevant copyright principles

| Principle | Legal source | Practical meaning |
|---|---|---|
| Copyright protects original *expression*, not bare ideas or facts. | [Government IP guidance](https://www.gov.uk/government/publications/ip-basics/ip-basics). | A published number such as height or floor count is conceptually different from a distinctive façade design. |
| Drawings, diagrams, maps and plans are graphic artistic works; architecture can also be an artistic work. | [CDPA 1988, section 4](https://www.legislation.gov.uk/ukpga/1988/48/section/4). | Architectural PDFs may contain copyright-protected material even if publicly available. |
| Copyright restricts copying all or a *substantial part* of a protected work. | [CDPA 1988, section 16](https://www.legislation.gov.uk/ukpga/1988/48/section/16). | The threshold is not defined by a convenient percentage or a count of copied objects. |
| Copying an artistic work can include translation between 2D and 3D. | [CDPA 1988, section 17](https://www.legislation.gov.uk/ukpga/1988/48/section/17). | Turning an original architectural drawing into a model can be relevant copying; the change of medium does not automatically avoid infringement. |
| A *substantial* part can be qualitatively important even if physically small. | [IPO/GOV.UK enforcement guidance](https://www.gov.uk/guidance/enforcing-your-copyright). | A distinctive roof or signature silhouette may matter more than the number of generic walls copied. |
| Copyright exceptions are specific and fact-sensitive. | [GOV.UK exceptions guidance](https://www.gov.uk/guidance/exceptions-to-copyright). | Non-commercial intentions and genuine criticism/review may matter, but do not amount to blanket permission. |

**Crucial nuance:** These provisions do not make *all* geometry from a drawing unlawful to reuse. The question is whether the output takes protected original expression, including the original selection and combination of geometrical elements, rather than only facts, commonplace forms or functional constraints. This distinction is fact-sensitive.

### 5.3 What “substantial part” might mean for a building

There is **no fixed safe threshold** such as “change 20%”, “remove the façade” or “show only 30% of the building”. A qualitatively important element may itself be substantial.

- A routine rectangular form, typical storey height, flat roof or generic window is less likely, by itself, to express a distinctive original architectural creation.
- A unique stepped silhouette, unusual spiral profile, elaborate façade composition or distinctive combination of massing elements may embody the architect's protected choices.
- Removing textures, changing colour, using low-poly geometry or manually redrawing does **not** guarantee that a recognisable reproduction of the same original design is lawful.
- Functional or technically necessary dimensions may be less expressive, but the exact arrangement of many otherwise ordinary components can still be original.

This was a conceptual risk analysis, **not** an infringement assessment of the Northcourt Avenue PDFs or any named developer's design.

## 6. Practical risk matrix for the intended 2D/3D application

All risk bands below are relative, contextual judgments, **not legal permissions or guarantees**.

| Planned use or extracted element | Typical relative risk | Interpretation and safeguards |
|---|---|---|
| Application number, site address, proposal text summarised in original wording, decision/date | **Lower** | Factual metadata; consider source/API/database terms and verify updates. |
| Proposed height, storey count, stated floor area, broad use class | **Lower** | Factual parameters; cite the source and document version. |
| Approximate building block using published height and general dimensions | **Lower–medium** | Useful for scale and shadows; avoid copying distinctive overall shape. |
| Broad setback from a road or stated width of a pedestrian link | **Lower–medium** | A measurement may be factual; independently represent geometry rather than directly reproducing a drawing. |
| Building's exact irregular footprint, stepped massing or precise roofline traced from a PDF | **Context-dependent; potentially higher** | May encode original architectural choices, even if labelled schematic. |
| Proposed route linking two streets, independently sketched for an indicative scenario | **Lower–medium** | The proposed connection is a fact; exact path alignment, paving/landscaping layout and source-map rights require attention. |
| Public square shown by approximate location and stated area | **Lower–medium** | Distinguish area and access facts from original landscape architecture. |
| Exact interior room arrangement or distinctive building configuration | **Higher** | A floor layout or architectural form may reproduce protected original design choices. |
| Faithful façade with window/balcony pattern, ornamental details, materials and roof composition | **Higher** | Recognisable reproduction of original creative expression; seek suitable permission before publishing. |
| Original elevations, sections, plan screenshots or a developer's CGI hosted on StreetFlux | **Higher** | Direct re-publication of protected artistic material is not made permissible just because the original is on the council register. |
| Original Ordnance Survey cartography embedded in an application plan | **Separate licensing issue** | Underlying third-party map rights may be distinct from the architectural designer's copyright. |

**Important correction to simplistic interpretations:** A fact about a planned building is not necessarily identical to freely redistributable *geometry*. For a still-unbuilt proposal, the exact footprint, façade and spatial arrangement may be both evidence of what the applicant proposes **and** elements of original creative expression. Merely parameterising them does not make the output automatically free of copyright concerns.

## 7. The disclaimer question

The user proposed explaining that a 2D/3D reconstruction was intended for exploration or entertainment, not as the source of truth or a representation endorsed by the developer.

**Assistant response:** A disclaimer is valuable for avoiding misleading interpretations, but **does not create a copyright licence**. Saying “for fun”, “non-commercial”, “not official” or “recreative purpose” does not independently legalise an otherwise infringing copy.

**Suggested user-facing wording (illustrative draft, not approved legal text):**

> **Illustrative future scenario.** This is an independent, approximate visualisation to help residents explore how a proposed development might affect their neighbourhood. It is not an official architectural rendering, a final construction plan or a reliable prediction of the completed development. Building forms, pedestrian routes and other features may be simplified or estimated. Consult the linked original planning application for authoritative documents and current status.

The eventual product could display, for each feature:

- **Published proposal fact:** explicitly stated in a dated document.
- **Measured/derived:** estimated using reproducible GIS/geometry methods.
- **Scenario assumption:** a modelling decision not confirmed by the developer or authority.
- **Unknown:** data insufficient; do not imply precision.

This is chiefly about user trust, informed participation and scientific honesty. It should not be misrepresented as a substitute for permission where permission is needed.

## 8. Potential copyright exceptions and unresolved legal questions

These possible exceptions were discussed or identified in the research, **not successfully invoked for a specific StreetFlux artefact**.

| Issue | Investigation position |
|---|---|
| **Criticism, review and quotation** | [CDPA section 30](https://www.legislation.gov.uk/ukpga/1988/48/section/30) provides conditional fair-dealing exceptions. An actual critique of urban impact may have a different analysis from an ornamental 3D copy, but fairness, extent and acknowledgement require case-specific assessment. |
| **Non-commercial research/private study** | Limited fair-dealing exceptions exist. Conducting private research does not automatically justify publishing a complete public-facing reproduction. |
| **Public-register access, section 47** | Explains certain statutory permitted acts; does not alone grant general public redistribution rights. |
| **Existing buildings in public places, section 62** | Certain representations of existing buildings on public display are treated differently; this should not be assumed to permit reconstruction of unbuilt proposals from copyrighted architectural plans. [Legislation](https://www.legislation.gov.uk/ukpga/1988/48/section/62). |
| **Design documents, section 51** | Contains an exception for designs for things *other than* an artistic work or typeface. Architecture can qualify as an artistic work; this is not a universal route to copying proposed buildings. [Legislation](https://www.legislation.gov.uk/ukpga/1988/48/section/51). |
| **Rights holder identity** | The rights owner may be the architect, employer or a transferee, and not Reading Council. The council can potentially help identify an appropriate contact but should not be assumed to grant permission on behalf of all contributors. |
| **Platform terms and data rights** | Even where factual information itself lacks copyright, contractual terms, database rights, download restrictions and third-party mapping licences may need separate review. |

**Practical boundary:** For a substantial public release featuring faithful recognisable reconstructions from protected drawings, seek permission or project-specific advice from a UK intellectual-property professional. This handoff does not provide a definitive legal conclusion.

## 9. Product direction inferred from the legal and data investigation

The user described a vision of residents seeing **their future daily environment**, especially familiar walking journeys. The assistant proposed prioritising **urban-impact simulation** over architectural reproduction.

### 9.1 Two different products to distinguish

| Architectural replica | Resident-focused urban-impact exploration |
|---|---|
| Tries to match the developer's complete form and appearance. | Tries to explain changes to routes, public space, scale, shade and connectivity. |
| Often requires high-fidelity geometry, details and textures. | Can start with indicative masses and independently generated map elements. |
| May demand permission to reproduce protected design choices. | Can often frame questions through factual parameters and disclosed assumptions, though risks are not eliminated. |
| Accuracy means fidelity to the submitted design. | Accuracy means clarity about evidence, scenario assumptions and model limitations. |

**Assistant's hypothesis:** A resident deciding whether to respond to a planning consultation may care more about “Will my walk feel darker or more circuitous?” than whether the building model has architecturally exact window frames. **This remains an untested hypothesis**, not an established user requirement.

### 9.2 Candidate resident questions

- What will this street feel like if a proposed development is built at the stated height?
- How could street enclosure and sunlight change at the times I regularly use the route?
- Would a proposed new public path make it easier to walk between two everyday destinations?
- Could proposed changes create or remove usable public space?
- Which features are official proposed facts, and which are independent assumptions?
- Has the proposal been withdrawn, modified, approved or merely described in a broad vision?
- Can residents still influence relevant decisions, and where is the official submission route?

The related existing-apps handoff records further opportunity hypotheses, the Town Centre Vision 2040 context and contrasting Broad Street Mall / Friar Street cases.

### 9.3 Suggested progressive visualisation scope — **not user-approved requirements**

1. **Discovery map:** Verified application metadata and source links, status/date checks, appropriately licensed map context and clear distinction between a point, site area and building outline.
2. **Simple schematic masses:** Approximate heights and shapes driven by published facts; visually distinguish scenario assumptions from source-backed figures.
3. **Street experience:** Show possible route links, accessibility considerations, indicative shade and public-space effects. Avoid unsupported precision and authoritative-sounding predictions.
4. **Comparison:** Present today, the developer's reported proposal in simplified form, and optional hypothetical alternative scenarios with clearly different labels.
5. **Faithful models only when justified:** If detailed architectural realism is demonstrably useful, explore explicit licensing or collaboration with applicants/architects/councils.

The assistant did not recommend abandoning 3D or assuming that every exact footprint is necessarily an infringement. Instead, the suggested design is to make **simulation value independent of faithful architectural copying**.

## 10. Data modelling and engineering suggestions — not implemented

### 10.1 Proposed evidence/geometry pipeline

```text
Geographic application discovery
    ↓
Official register verification (reference, dates, current status)
    ↓
Human selection of relevant planning PDFs and facts
    ↓
Extraction of stated dimensions, uses and proposed connections
    ↓
Separation of fact / measurement / inference / scenario
    ↓
Independently generated, appropriately licensed map geometry
    ↓
Visualisation + source links + assumptions + uncertainty labels
    ↓
Resident testing and correction
```

This is a possible architecture for a learning prototype, not evidence that automated PDF extraction, 3D generation or site geometry reconciliation is solved.

### 10.2 Suggested provenance model

For every parameter or geometry feature, preserve at least:

- Application or strategic-proposal identifier.
- Official source URL, document title, version and page if known.
- Extraction method: manual transcription, API field, OCR/AI extraction, GIS measurement or scenario assumption.
- Recorded value and unit, including coordinate reference system for geometry.
- Confidence/precision, date retrieved and last verification date.
- Geometry semantics: **application site boundary** versus **proposed building footprint** versus **street corridor** versus **estimated impact zone**.
- Reuse licence or copyright-review state for the source and any derived deliverable.
- Explicit human-review outcome where extraction could misread dimensions, scales or revisions.

**Why this matters:** A proposed 24 m height can be a source-backed fact, while a shadow map derived from a loosely approximated footprint is an *estimated impact*. StreetFlux should never silently transform the latter into an official planning claim.

### 10.3 Specific technical unknowns

- Can PlanIt provide enough current Reading applications without violating service usage limits, and with acceptable geocoding quality?
- Is there a council-approved bulk feed, Arcus integration or other authoritative export?
- How can PDFs be discovered/versioned without aggressive scraping or accidental redistribution?
- How reliably can an AI/OCR tool read heights, area figures, scales and sections from heterogeneous documents?
- Can building masses be generated from numeric dimensions without replicating distinctive shape?
- What open or properly licensed base-map/building data can support existing conditions?
- Can sunlight, route and accessibility changes be simulated with error bars or explicit assumptions?
- How should the system handle refusal, withdrawal, supersession, consultation closure and conflicting drawing versions?

## 11. Possible contact with Reading Council — assistant recommendation only

The earlier assistant recommended contacting the council's planning team before investing heavily in a public data pipeline or detailed 3D reproduction.

Suggested questions:

1. **API/data access:** Does Reading provide a documented public API, bulk dataset or authorised feed for planning application references, locations, statuses, decisions and document URLs?
2. **Geometry:** Can red-line application boundaries, proposed building footprints or other planning geometries be provided in reusable vector form? Under which licence and with which limitations?
3. **Rights:** For a non-commercial, independent community engagement application, is the use of published factual dimensions to generate *schematic* 2D/3D scenarios acceptable under the council's conditions? What issues would require direct copyright-owner permission?
4. **Permission contacts:** Can the planning team direct the project to appropriate rights holders or explain any standing permissions for participatory visualisation?
5. **Public participation:** What would the council consider useful, fair and accurate when communicating alternatives or uncertainties to residents?

The earlier research identified `plgadmin@reading.gov.uk` as a published contact on the [Planning Admin Charges page](https://www.reading.gov.uk/planning-and-building-control/planning-applications/planning-admin-charges/). This was **a recommendation to ask**, not an email sent or a response received.

## 12. Evidence status, decisions and open questions

### What the conversation established or directly observed

- The original sparse example belonged to Building Control rather than Planning Applications.
- A later Planning Application example had a substantially richer Files tab, according to the earlier site inspection.
- The previous assistant reported successful keyword-free Advanced Search, but poor broad-query ergonomics and a 250-result limit.
- Multiple non-council data/API sources exist, but no official public Reading planning API was established.
- Reading publishes restrictive conditions for reuse of planning drawings.
- UK copyright differentiates facts/ideas from original expression and can apply to 2D-to-3D reproduction of a substantial part.
- A disclaimer helps describe an approximation but cannot itself confer copying rights.

### Assistant recommendations and hypotheses, **not decisions**

- Use an independent API as a discovery layer and the council as an authoritative record checker.
- Prototype with generic massing and resident-focused street/route consequences before faithful models.
- Use manually reviewed application facts before attempting broad AI document extraction.
- Preserve a provenance/uncertainty record for every derived parameter.
- Ask Reading Council about legitimate data access, vector geometry and rights-holder permissions.
- Validate the actual resident problem before building a sophisticated 3D engine.

### Unresolved questions requiring evidence

1. **Legal:** Would any particular model of a Reading proposal reproduce a qualitatively substantial protected part? Which permission or exception would apply, if any?
2. **Legal/source rights:** Are a specific architect's drawing, developer CGI, Ordnance Survey layer and application PDF subject to different owners/licences?
3. **Functional versus creative geometry:** How much of a particular building's footprint or massing is dictated by site conditions, planning constraints or standard geometry, and how much reflects original creative choices?
4. **Public usefulness:** Do residents prefer approximate impact models to faithful renderings? What do they understand or misinterpret when shown either?
5. **Data availability:** Is a complete, current, machine-readable Reading planning dataset available by agreement, export or another API?
6. **Geometry reliability:** Can relevant heights and areas be measured accurately when drawings are incomplete, contradictory or revisions are unclear?
7. **Participation:** Which planning matters can residents still influence, and how can the app prevent an outdated status or speculative scenario from misleading them?
8. **First case:** Should the next practical investigation use a recent town-centre redevelopment, Broad Street Mall, Friar Street or another sufficiently documented proposal? No case was formally selected in this session.

## 13. Sources and reference links

The following links were relied on or discussed in the underlying conversation. **A link does not imply that every page was re-opened on 1 November.**

### Reading primary context and specific records

- [Reading planning applications: search, records coverage and copyright conditions](https://www.reading.gov.uk/planning-and-building-control/planning-applications/search-planning-applications/)
- [Reading public register (general entry)](https://publicregister.reading.gov.uk/pr/s/register-view?c__r=Arcus_BE_Public_Register)
- [Initial Building Control detail record](https://publicregister.reading.gov.uk/pr/s/detail/a0qP20000040HUTIA2?c__r=Arcus_BE_Public_Register)
- [PL/26/1061, 22 Northcourt Avenue, Files tab](https://publicregister.reading.gov.uk/pr/s/planning-application/a0zP200000BGAptIAH/pl261061?tabset-7417a=3)
- [Reading planning administration contact and charges](https://www.reading.gov.uk/planning-and-building-control/planning-applications/planning-admin-charges/)
- [Reading API portal](https://api.reading.gov.uk/)

### Data services

- [UK PlanIt API](https://www.planit.org.uk/api/)
- [PlanNexus API documentation](https://plannexus.io/docs)
- [MHCLG Planning Data documentation](https://www.planning.data.gov.uk/docs)
- [MHCLG planning-application dataset](https://www.planning.data.gov.uk/dataset/planning-application)

### Copyright law and government guidance

- [CDPA 1988 section 4 — artistic works, including drawings and architecture](https://www.legislation.gov.uk/ukpga/1988/48/section/4)
- [CDPA 1988 section 16 — restricted acts and substantial parts](https://www.legislation.gov.uk/ukpga/1988/48/section/16)
- [CDPA 1988 section 17 — copying, including 2D/3D](https://www.legislation.gov.uk/ukpga/1988/48/section/17)
- [CDPA 1988 section 30 — criticism, review, quotation and reporting](https://www.legislation.gov.uk/ukpga/1988/48/section/30)
- [CDPA 1988 section 47 — statutory registers/public inspection](https://www.legislation.gov.uk/ukpga/1988/48/section/47)
- [CDPA 1988 section 51 — design documents/models](https://www.legislation.gov.uk/ukpga/1988/48/section/51)
- [CDPA 1988 section 62 — certain artistic works on public display](https://www.legislation.gov.uk/ukpga/1988/48/section/62)
- [Government IP basics — facts/ideas versus expression](https://www.gov.uk/government/publications/ip-basics/ip-basics)
- [GOV.UK — enforcement and meaning of substantial part](https://www.gov.uk/guidance/enforcing-your-copyright)
- [GOV.UK — exceptions to copyright and fair dealing](https://www.gov.uk/guidance/exceptions-to-copyright)
- [GOV.UK — using someone else's copyright](https://www.gov.uk/using-somebody-elses-intellectual-property/copyright)
- [IPO copyright notice — new artwork derived from online imagery](https://www.gov.uk/government/publications/copyright-notice-digital-images-photographs-and-the-internet/copyright-notice-digital-images-photographs-and-the-internet)

### Broader StreetFlux research

- [Reading Town Centre Vision 2040 consultation](https://reading.govocal.com/en-GB/projects/town-centre-vision-consultation)
- [Into View: Broad Street Mall development record](https://intoview.uk/change/broad-street-mall-643-homes)
- [OpenStreetMap copyright and data licence](https://www.openstreetmap.org/copyright)

## 14. Handoff for the next session

The next useful task is **not** to infer an exact, photorealistic city model from every Reading planning PDF. Instead, select **one genuine planning proposal**, identify which published facts are sufficient to answer an everyday resident question, and prototype one **explicitly approximate** geospatial view. Record source references and geometry provenance from the beginning; keep the concept of published facts distinct from modelled scenarios.

A tightly framed next question could be:

> For a specific Reading proposal, what information can we reliably obtain about development height, approximate location, access and public-space changes—and what honest, independently generated visualisation would help a resident understand a possible impact on an everyday walk?

This direction combines the user's two equal aims—public benefit and deep technical learning—without treating unverified legal assumptions, speculative geometry or the assistant's product hypotheses as settled facts.

---

**Research handoff boundary:** This document reports the investigation and its reasoning. It is not legal advice, not a grant of copyright permission, not an implementation specification and not evidence that the proposed app has been validated with residents.
