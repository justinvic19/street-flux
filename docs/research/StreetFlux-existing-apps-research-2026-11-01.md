# StreetFlux — Research Handoff

**Prepared:** 1 November 2026  
**Discussion period:** principally 27–31 October 2026, with this handoff requested on 1 November 2026. Some earlier-branch dates are available only through the conversation recap.  
**Status:** Discovery and research handoff only. No product was implemented, no data pipeline was run, and no user research was conducted.  
**Name:** *StreetFlux* is the working name used in the handoff request, **not a documented final naming decision**. The earlier naming discussion also considered *StreetFlow* and alternatives.

## 1. Purpose and motivation

The emerging idea is an independent, resident-centred civic-tech application for exploring how a place has changed, could change, and might have changed under proposals that never materialised. The map would ideally connect spatial visual exploration with meaningful opportunities for public participation.

The user is based in Reading, UK, with a BSc in Land Surveying & Geo-Informatics, an MSc in Computing, approximately three years of software engineering experience, and interests in GIS, OpenStreetMap, urban planning, local democracy, community organising, React/TypeScript, and AI-assisted engineering. Two goals have repeatedly been given **equal importance**:

1. Create something genuinely useful to residents or communities.
2. Gain substantial technical and intellectual experience through challenging engineering.

The project's conceptual motivation goes beyond documenting *new buildings*: places are fluid. A street or neighbourhood has a past, a present, competing future possibilities, and a history of proposals that were altered, delayed or abandoned.

## 2. User's explicit decisions and preferences

These are user statements or direct requests, not conclusions reached by the assistant.

| Topic | Explicitly expressed position | Decision status |
|---|---|---|
| Civic-tech direction | Most excited about **empowering residents to influence future developments** (choice B in the earlier brainstorming). | Expressed priority, 30 October 2026. |
| First real-world case | **Focus on Reading's changing neighbourhoods**, starting with the **Reading Town Centre Vision 2040**; investigate proposals, a concrete resident problem and a prototype. | Explicit scope request, 31 October 2026. |
| Two complementary aims | Balance **visual exploration** and **civic participation** equally, rather than make either merely decorative. | Explicit preference in later naming discussion, 31 October 2026. |
| Time horizon | Include **committed, under-consideration and future proposals**, and retain interest in **abandoned or superseded possibilities**. | Explicitly requested across the October discussions. |
| Map representation | Explore showing the **area affected** rather than just a point marker. Ask whether an extraction pipeline can derive useful areas. | User-proposed direction; feasibility not yet validated. |
| Experience | Interested in **street-level views** and, eventually, **3D**, while recognising 3D may be difficult and belong later. | Long-term product preference, not an implementation commitment. |
| Scope beyond cities | Raised concern that a name like *CityFlux* might imply only cities, rather than towns or villages. | Naming/scope consideration, not a final geographic commitment. |
| Working title | Called this handoff **StreetFlux**. Earlier discussion compared *StreetFlux* and *StreetFlow*. | Working name; final selection not established. |
| Current task | Capture research in Markdown, separate evidence from recommendations/hypotheses, and **do not implement**. | Explicit decision, 1 November 2026. |

**Context that must not be over-interpreted:** In another branch the user said, “A, then B, both i would like to have in long run.” The available recap does not preserve the full wording of those two choices; this should not be translated into a specific feature sequence without checking that branch.

## 3. Resident problems and needs — hypotheses, not validated findings

The conversation generated the following plausible problems. They are **not** established through interviews, observational research or usage data.

| Candidate problem | Conversation basis | Why it may matter |
|---|---|---|
| Discoverability | The user found Reading's official planning-register search difficult to navigate; users may need an application reference, address or search terms. | Residents might not know what is proposed nearby or how to find it. |
| Geographic comprehension | A pin marks a location but not necessarily the site, frontage, public space, route or area affected. | Residents may find it difficult to connect a written proposal with everyday places. |
| Uncertain development stages | Vision aspirations, planning submissions, permissions, confirmed construction and finished projects are often presented in separate places. | A reader could mistake an ambition or planning permission for a settled, funded construction plan. |
| Everyday-life relevance | The user wants to envisage ordinary walking routes, street character, connectivity, local amenities and public space. | “What might change for my usual journey?” may be more meaningful than a planning description alone. |
| Meaningful influence | Participation windows and decision-making routes can be difficult to identify. | Residents may discover schemes too late, or not know which issues remain open to influence. |
| Lost alternatives and memory | The user is interested in unbuilt, changed or abandoned proposals as well as current ones. | People may not see how many futures were considered or why an area evolved as it did. |
| Complexity of technical evidence | Supporting documents can include site plans, layouts, PDFs, committee reports and repeated amendments. | There may be value in carefully sourced, plain-language geographic interpretation. |

**Candidate core question (assistant suggestion, not user-validated):** “How could Reading's proposed town-centre changes affect the streets and public spaces I use every day—and what can I still influence?”

## 4. Geographic and policy scope

### Confirmed starting case

- **Reading town centre**, using the draft **Town Centre Vision 2040** and **Draft Town Centre Delivery Plan** as an initial catalogue of proposals and ambitions.
- Council consultation began in October 2026; the published closing date was **30 November 2026**. This is a historical research note, not a promise that the consultation will still be open when the handoff is reused.
- The Vision is an overarching, non-statutory place-shaping framework and does **not replace Reading's Local Plan**. The June 2026 council decision endorsed the drafts for consultation and possible interim use alongside existing policies; it did not automatically authorise construction of every listed project.
- The Delivery Plan described **Committed**, **Planned**, **Pipeline** and **Aspirational** stages. Those are delivery-plan categories, not interchangeable with statutory planning application statuses.

### Possible later scope — ideas, not decisions

- Other Reading neighbourhoods and development opportunity areas.
- Historic or abandoned developments and alternative plans.
- Berkshire/Thames Valley proposals, with a possible research connection to the UK Budget and regional devolution discussions; **no direct budget-to-project causal or funding link has been established here**.
- Other UK towns and villages if the approach works locally. The app need not be constrained to legally designated “cities”.

## 5. Existing applications and websites examined

The summaries below are based chiefly on the products' own documentation and published case studies as reviewed **31 October 2026**. “Not found” means **not demonstrated in the material examined**, not proof that the feature is absent from all versions of a product. An attempted visual inspection of Into View in the research browser could not render its WebGL2 map; its map behaviour is therefore described from product documentation rather than verified interaction with the canvas.

### Reading-facing tools

| Product | Documented map and interaction | Relevant strengths | Observed limitation or uncertainty for StreetFlux | Sources |
|---|---|---|---|---|
| **Into View Reading** | Map markers and clustered groups for developments, infrastructure and roadworks; click for a concise change record and authoritative links. Categories such as “Happening now”, “Coming up/next” and “Proposed”. | Locally focused; normalises information; separate evidence-based labels; MapLibre GL JS with OpenStreetMap-derived basemap. Roadworks may have source geometry. | The Reading **planning/development records were manually curated**, not a full automatic live register. Some planning markers use approximate address or postcode centres. The reviewed material did not document complete development-site polygons, future street scenarios, street imagery or an engagement workflow. | [Map](https://intoview.uk/), [About](https://intoview.uk/about), [Data sources and method](https://intoview.uk/data-sources), [Broad Street Mall example](https://intoview.uk/change/broad-street-mall-643-homes) |
| **Plota** | Every planning application is pinned at its address, grouped into clusters on wider zooms; pins open a record and council link. Users can switch to satellite imagery, draw an alert/search area and turn on spatial constraint layers. | Large historic register; date/category filters; decision timeline; documents; tracking and alerts; flood, heritage, nature and other **constraint polygons**. | The presence of constraint polygons and user-drawn search shapes **does not imply that each application's own red-line site boundary is displayed**. Planning applications are documented as address pins. | [Planning application map](https://plota.co.uk/planning-application-map), [Reading](https://plota.co.uk/planning-applications/reading), [How it works](https://plota.co.uk/how-it-works) |
| **Landcycle** | Planning application markers; zoom/pan; filter by size, type, state, year, appeal and keywords. Draw a polygon for searching/alerts. | Flexible spatial and attribute-based searching. | Drawn polygon denotes **the area to search or monitor**, not a verified proposed development footprint. No future street simulation demonstrated in the reviewed information. | [Reading applications](https://www.landcycle.com/planning-applications/local-authority/Reading/) |
| **Reading Borough Council planning register** | Official application search and documents, consultation comments where applicable. | Authoritative reference numbers, decisions, drawings and officer material. | Search/document-centred experience; submitted site plans must be interpreted separately. Copying applicant-submitted drawings is restricted under council terms. | [Search applications and conditions](https://www.reading.gov.uk/planning-and-building-control/planning-applications/search-planning-applications/) |
| **Reading Local Plan Proposals Map** | PDF map sheets showing planning policy boundaries and opportunity areas. | Official spatial policy context. | Not an interactive resident-facing view of each evolving Town Centre Vision scheme. The 2019 adopted Local Plan and its subsequent partial update must not be conflated with the draft Town Centre Vision. | [Local Plan](https://www.reading.gov.uk/planning-and-building-control/planning-policy/local-plan/) |
| **inReading** | An editorial article on Reading developments says an overview map of central Reading appears below the text. | Narrative context on schemes proceeding, proposed or stalled. | The research session **did not independently verify the embedded map's availability, interaction or geometry**. Do not classify it as a fully verified map product on this evidence alone. | [Reading in 2026](https://inreading.beta.blocal.ai/articles/reading-in-2026/) |

### Useful precedents beyond Reading

| Product/case | What it demonstrates | Relevance and limits | Sources |
|---|---|---|---|
| **Mexborough Futures (Participatr)** | A town-centre masterplan as a multilayer map: masterplan image as basemap, thematic layers such as access and movement or green space, selectable **project polygons**, CGI/plans, pin-based comments and reactions. | Strong counterexample to the claim that no one has built polygon-based masterplan engagement. It was a project-specific consultation, not necessarily an ongoing independent longitudinal tracker. | [Participatr case study](https://participatr.co.uk/index.php?timelineid=98) |
| **PlanApps (GLA/Commonplace)** | Major planning applications shown via interactive site map, headline facts, proposed-development picture, decision timeline, alerts and directions to comment. | Public involvement and comprehensible status are already established product patterns. | [GLA PlanApps](https://www.london.gov.uk/planapps-innovating-mayor-london) |
| **VU.CITY** | Interactive 3D city models, including proposed/consented schemes and scenario/timeline comparison. | 3D future modelling exists, largely as a professional planning capability. A public-friendly Reading use case and suitable data remain separate questions. | [Product](https://www.vu.city/), [Timeline documentation](https://kb.vu.city/vucity-3d/data/using-the-timeline-tool), [Belfast Council description](https://www.belfastcity.gov.uk/planning-and-building-control/planning/applying-for-planning-permission/vu-city) |
| **City of London Development Pipeline** | GIS-enabled project map tracking office developments planned or under construction, with timing and amenity layers. | Shows that ongoing development pipeline mapping is already a legitimate use case; not the same as resident route or scenario exploration. | [City of London pipeline](https://www.cityoflondon.gov.uk/supporting-businesses/commercial-property-support-and-advice/about-the-partnerships-and-engagement-team/city-of-london-property-development-pipeline) |
| **Southampton digital consultation pilots** | Online planning consultation maps and 3D model **screenshots**, used to explain policy and development issues. | Government case study said 3D helped with scale/height but was more suitable for site-specific masterplanning than broad policy; maps needed a clear engagement purpose. Reported pilot results should not be generalised to Reading without testing. | [MHCLG case study](https://www.gov.uk/government/case-studies/southampton-helps-residents-explore-the-local-plan-online) |

## 6. Research findings versus assistant assessments

### Findings supported by the examined sources

1. **The basic point-based development map is not novel.** Plota documents address pins and clusters; Into View presents grouped changes.
2. **Spatial polygons are already used in planning tools.** Plota draws constraints and search areas; Participatr's Mexborough project used actual clickable masterplan project polygons. These geometry types serve different purposes and should not be confused.
3. **Planning status, tracking and public participation are partly solved.** Plota records application progress; PlanApps and Participatr connect mapped schemes to engagement.
4. **3D urban futures have precedents.** VU.CITY supports 3D planning models and a timeline. “Add 3D” by itself is not a unique value proposition.
5. **Local data availability is uneven.** Into View documents manual Reading curation and approximate positions for some records. The national Planning Data platform's [planning-application dataset](https://www.planning.data.gov.uk/dataset/planning-application) showed **zero records** when reviewed, despite extensive other planning-policy datasets. Its [documentation](https://www.planning.data.gov.uk/docs) described application standardisation as still evolving.
6. **The government itself is researching automated PDF-to-geometry conversion.** Its [Extract service](https://provide.planning.data.gov.uk/extract) describes boundary tracing, coordinate matching and human review, initially for categories such as conservation areas, Article 4 directions and tree preservation orders—not an already-proven universal planning-application site polygon pipeline.

### Assistant's qualitative opportunity assessment — **hypotheses, not market validation**

| Capability | Assessment | Why |
|---|---|---|
| Plot points and search applications | **Low differentiation** | Established tools already do this well. |
| Status/history across vision, consent and construction | **Medium** | Existing trackers are strong, but connecting strategic aspirations to application revisions and actual construction could help. |
| Actual affected-site polygons for Reading proposals | **Strong local candidate** | Local competitors reviewed rely substantially on markers; other UK consultation products show feasibility. Accuracy and data rights are unresolved. |
| Early-stage ambitions and corridors | **Strong local candidate** | Some Vision projects precede a formal application and may have only indicative geography. |
| Today-versus-possible-future street comparison | **Strong local candidate** | Existing 3D professional tools are precedents, but no comparable public-oriented Reading experience was verified in this investigation. |
| Consequences for ordinary walking routes | **Strong candidate** | Examined products did not demonstrate a project-aware route exploration experience; actual impact modelling would need defensible assumptions. |
| Street-level imagery | **Medium** | Existing imagery viewers could be linked to projects; reliably visualising an unbuilt future in imagery is a different and harder problem. |
| Full interactive 3D | **Medium, later** | Feasible in principle, but data, verification and effort may exceed initial resident value. |
| Generic map commenting | **Medium/low novelty** | Already done by Participatr/Commonplace; value would come from timing, accessibility and informed participation. |
| Abandoned/superseded proposal timeline | **Strong candidate** | Less well covered in the examined resident-facing products, but not independently validated as an unmet user need. |

## 7. Two Reading cases to carry forward

### A. Broad Street Mall redevelopment — building/site case

- **Why chosen by the assistant:** A tangible redevelopment example for investigating whether an application site can be represented by a polygon instead of only a point.
- **Concrete research anchor:** Into View has a page titled **“643 homes at Broad Street Mall”**: [example record](https://intoview.uk/change/broad-street-mall-643-homes). The draft Delivery Plan also listed Broad Street Mall redevelopment among partner-led schemes; scheme details and legal status must be confirmed against the current council application before reuse.
- **Potential resident questions:** Which land is involved? What existing buildings or public space might change? Where might walking connections and active ground-floor uses emerge? How does it connect to Minster Quarter?
- **Potential map layers:** An **application red-line boundary** if lawfully available; separately, any supported proposed building footprint and public-realm areas. A site boundary **must not be presented as the future building outline**.
- **Unverified:** The precise, reusable boundary, full proposed layout, current permissions, height data, project timing and whether the 643-home version is the latest approved configuration.

### B. Friar Street enhancements — street/corridor case

- **Why chosen by the assistant:** A different geometry and civic problem: a possible **street transformation**, not just a building redevelopment.
- **Source context:** The draft Delivery Plan described Friar Street enhancements as a **Pipeline** priority, not a constructed or fully funded scheme. Local reporting discussed feasibility work for possible partial pedestrianisation, limited bus access and timed deliveries. This must be treated as **options to investigate**, not a settled future streetscape or approved traffic arrangement.
- **Potential resident questions:** How could walking, cycling, bus movements, deliveries, public space and access to shops be affected? Which aspects could residents still influence?
- **Potential map layers:** Indicative **corridor line/area**, current walking and bus routes, possible scenarios with prominent uncertainty labels. Do not draw a precise final design without evidence.
- **Unverified:** Feasibility outcome, detailed street geometry, quantitative transport effects, funding and whether/when any option advances.
- **Primary context:** [Town Centre Vision consultation](https://reading.govocal.com/en-GB/projects/town-centre-vision-consultation) and [council committee record](https://democracy.reading.gov.uk/mgAi.aspx?ID=18648). Contemporary explanatory reporting: [Reading Daily](https://www.readingdaily.co.uk/reading-town-centre-vision-2040-consultation/).

Other nearby ideas mentioned in the Delivery Plan include Station Road enhancements, a town-centre play park, green routes, St Mary's Butts and potential wider pedestrian links; none is selected here as an additional mandatory prototype target.

## 8. Geographic representation and data pipeline — proposal, not implementation

One recurring distinction from the research is **what a shape means**:

| Geometry type | Meaning | Evidence required / caveat |
|---|---|---|
| **Point** | Approximate proposal location | Geocoded address/postcode; may not identify site accurately. |
| **Application site polygon** | Land inside an application red line | Authoritative boundary/permission to use; not necessarily identical to new building footprint. |
| **Proposed building footprint** | Area intended to be built upon | Layout drawing or authoritative geometry; version and legal status matter. |
| **Street corridor** | Route or street segment considered for intervention | Can be indicative when the council has not fixed a design. |
| **Impact area** | Analyst's estimate of who/what could be affected | An interpretation, not official scheme geometry; explicitly label assumptions. |

**Assistant-suggested possible pipeline:** identify official proposal records and documents → extract factual metadata and dates → find any available reusable geometry → where permitted, extract/georeference boundaries → human validation of geometry and meaning → store source, licence, precision, confidence, version and status → render appropriate GeoJSON layers. This has **not** been built or shown to work reliably for Reading.

Open map/background possibilities discussed:

- [OpenStreetMap](https://www.openstreetmap.org/copyright) for streets and existing mapped features, with ODbL obligations.
- [Ordnance Survey OpenMap Local](https://www.ordnancesurvey.co.uk/products/os-open-map-local) for open street-level reference context and building outlines, subject to its terms and positional detail.
- [MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/examples/add-a-geojson-polygon/) for GeoJSON point, line and polygon layers; [3D extrusions](https://maplibre.org/maplibre-gl-js/docs/examples/display-buildings-in-3d/) later where heights and footprints are defensible.
- [MapillaryJS](https://mapillary.github.io/mapillary-js/docs/) or [Google Street View](https://developers.google.com/maps/documentation/javascript/streetview) for present-day street imagery. Availability, costs and licensing differ; existing imagery does not automatically become a lawful or accurate future reconstruction.

**Legal/provenance caution:** Reading's official planning-search page explicitly restricts copying applicant-supplied plans and drawings. Published dimensions and factual descriptions are not an unlimited licence to republish drawings, architectural works or images. A disclaimer alone does not resolve source rights. Review specific geometry sources and licences before automated extraction or redistribution. See [Reading's notice](https://www.reading.gov.uk/planning-and-building-control/planning-applications/search-planning-applications/) and [government guidance on red-line application plans](https://www.gov.uk/guidance/making-an-application).

## 9. Potential prototype stages — assistant recommendations only

These are **not** user-approved requirements or a commitment to build.

1. **2D exploration:** Map two contrasting cases with transparently sourced points, polygons or indicative corridors; cards show project stage, source/date, geometry precision and participation link. Include a present-day basemap and clear distinctions between fact and hypothetical scenario.
2. **Street-level context and comparative scenarios:** Allow choosing a location on a route and viewing existing street imagery beside a plainly labelled possible future interpretation. Avoid presenting renderings as developer-approved designs.
3. **Route exploration:** Explore how a hypothetical street intervention *could* change journeys; distinguish known access constraints from scenario assumptions. Do not present computed traffic or accessibility outcomes as fact without data and modelling.
4. **2.5D/3D massing:** Extrude supported footprints to supported or clearly assumed heights, potentially expanding to interactive street-level modelling only if user value and legal/data feasibility justify it.
5. **Historic alternatives and longitudinal tracking:** Connect project versions, cancellations, substitutions and delivery evidence to explain how a place's possible futures changed.

The assistant recommended **a narrow, manually validated two-case proof of concept before large-scale scraping**, followed by resident testing. This recommendation remains open, and the user has not authorised implementation here.

## 10. Unresolved research and product questions

1. **Real user need:** Which residents, commuters, businesses, accessibility groups or organisers would actually use this? For what decision? How would usefulness be measured?
2. **Actionability:** At which stage can residents materially influence Reading schemes? What is the verified deadline, decision-maker and official response route for each?
3. **Coverage:** Should the first map be all Town Centre Vision priorities, a curated subset, or one specific site/corridor?
4. **Legal geometry:** Can application red lines be obtained in a reusable vector format? Under what licence? When might tracing or reconstructing a drawing be legally restricted?
5. **Quality control:** How will geometry extraction be evaluated against a trusted reference? How will approximate, unlocated and conflicting versions be displayed?
6. **Data freshness:** Which Reading records have APIs, exports or reliable identifiers? Can amendments, decisions and site changes be linked over time?
7. **National data:** When might the evolving Planning Data application schema offer reliable local application records? Do not assume current completeness.
8. **Street-level scenarios:** How will future imagery be distinguished from present-day photography, and how will speculative designs avoid implying official endorsement?
9. **Walking impact:** Can actual changes be inferred from published plans, or would this require traffic modelling, accessibility audits and additional fieldwork?
10. **Community engagement:** Is directing people to official consultation enough, or is there a need for shared questions, comments, notifications or organiser workflows?
11. **Abandoned proposals:** Which sources best establish a scheme was refused, withdrawn, expired, superseded or simply not yet built? These are different states.
12. **Scope and naming:** Is *StreetFlux* the final name? Does it communicate neighbourhood/place change beyond roads, cities and future developments?
13. **Public-policy connection:** Is there a meaningful, documentable relationship to Berkshire investment, local infrastructure funding or wider devolution, rather than merely a topical association?
14. **Collaboration:** Would interviewing residents or contacting existing projects such as Into View produce more value than competing directly with their mapping functionality?

## 11. Source index and evidence boundaries

**Official Reading context**

- [Town Centre Vision 2040 consultation](https://reading.govocal.com/en-GB/projects/town-centre-vision-consultation)
- [Reading Council announcement, October 2026](https://www.reading.gov.uk/news/your-vision-of-reading-town-centre-in-2040/)
- [Draft Vision and Delivery Plan committee record](https://democracy.reading.gov.uk/mgAi.aspx?ID=18648)
- [Reading Local Plan and Proposals Map](https://www.reading.gov.uk/planning-and-building-control/planning-policy/local-plan/)
- [Reading planning applications and copyright notice](https://www.reading.gov.uk/planning-and-building-control/planning-applications/search-planning-applications/)
- [Reading Daily's summary of priority projects](https://www.readingdaily.co.uk/reading-town-centre-vision-2040-consultation/) — secondary local reporting.

**Competitor and precedent research**

- [Into View](https://intoview.uk/), [About](https://intoview.uk/about), [Data sources](https://intoview.uk/data-sources), [Broad Street Mall example](https://intoview.uk/change/broad-street-mall-643-homes)
- [Plota UK application map](https://plota.co.uk/planning-application-map), [Reading listings](https://plota.co.uk/planning-applications/reading), [How it works](https://plota.co.uk/how-it-works)
- [Landcycle Reading](https://www.landcycle.com/planning-applications/local-authority/Reading/)
- [inReading development overview](https://inreading.beta.blocal.ai/articles/reading-in-2026/)
- [Participatr / Mexborough Futures](https://participatr.co.uk/index.php?timelineid=98)
- [London PlanApps](https://www.london.gov.uk/planapps-innovating-mayor-london)
- [VU.CITY](https://www.vu.city/) and [timeline documentation](https://kb.vu.city/vucity-3d/data/using-the-timeline-tool)
- [City of London Development Pipeline](https://www.cityoflondon.gov.uk/supporting-businesses/commercial-property-support-and-advice/about-the-partnerships-and-engagement-team/city-of-london-property-development-pipeline)
- [Southampton digital planning engagement case study](https://www.gov.uk/government/case-studies/southampton-helps-residents-explore-the-local-plan-online)

**Data, mapping and rights**

- [Planning Data — application dataset](https://www.planning.data.gov.uk/dataset/planning-application) and [technical documentation](https://www.planning.data.gov.uk/docs)
- [Government Extract](https://provide.planning.data.gov.uk/extract) and [MHCLG blog on PDF-to-data](https://mhclgdigital.blog.gov.uk/2026/04/15/extract-unlocking-englands-planning-data/)
- [Government planning application drawing requirements](https://www.gov.uk/guidance/making-an-application)
- [MapLibre GeoJSON polygon example](https://maplibre.org/maplibre-gl-js/docs/examples/add-a-geojson-polygon/) and [3D buildings example](https://maplibre.org/maplibre-gl-js/docs/examples/display-buildings-in-3d/)
- [OpenStreetMap copyright and licence](https://www.openstreetmap.org/copyright), [OS OpenMap Local](https://www.ordnancesurvey.co.uk/products/os-open-map-local)
- [MapillaryJS](https://mapillary.github.io/mapillary-js/docs/), [Google Street View developer documentation](https://developers.google.com/maps/documentation/javascript/streetview)

**Evidence limits:** This document captures the discussion and research already reported, rather than conducting a new audit on 1 November. Some source statements are self-descriptions by vendors. The current project-source list contains no attached files; earlier in the conversation, the user had supplied draft Town Centre Vision and Delivery Plan PDFs, but the handoff does not assert that those files remain attached or accessible. URLs and status claims should be revisited before implementation or public publication.

---

**Handoff summary:** The strongest candidate direction is not another planning-pin search. It is a Reading-first, place-based, evidence-linked exploration of **where** proposals could affect land and streets, **how certain** those proposals are, **what alternatives** have been considered, and **whether residents can still influence them**. This is a research hypothesis and design direction, not a validated value proposition or approved build plan.
