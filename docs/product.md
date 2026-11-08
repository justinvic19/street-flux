# StreetFlux project brief

## Purpose

Help residents understand changes to places by connecting a map to evidence about development proposals, previous schemes, and possible futures.

This brief carries forward the project discussions. The scope below is a starting proposal, not a claim that detailed requirements have already been approved.

## Agreed geographic direction

Reading is the initial pilot location. StreetFlux should eventually support locations across the UK. Build and validate the first slice around Reading; nationwide coverage is outside the current scope.

Keep location-specific and council-specific ingestion logic separate from the shared data model. The core pipeline must not assume that all records concern Reading or follow one council's conventions. This expansion goal guides boundaries now; it does not require additional council integrations or a nationwide ingestion platform in the first slice.

## Agreed first-experience direction

The [recovered discussion handoff](research/StreetFlux-existing-apps-research-2026-11-01.md) records an explicit starting research case: Reading's changing neighbourhoods, beginning with Town Centre Vision 2040. Preserve equal weight for visual exploration and civic participation, and for resident usefulness and technical learning. These preferences do not establish resident demand.

The [active feature plan](plans/0001-first-development.md) records the subsequent settled outcome: help regular town-centre users discover possible changes to familiar places, understand evidence-supported timing and uncertainty, form an informed view and find a contextual official participation route where one exists. Coverage is a small, explicitly incomplete curated selection across a recognisable area. This supersedes the earlier one-development proposal.

Include attributable early initiatives, meaningful indicative areas/corridors and contextual history where needed. Separate permission, delivery progress, published detail and uncertainty. Keep undated changes accessible alongside source-supported time windows. StreetFlux will not collect comments in this experience; detailed invented futures and faithful architectural reconstruction are unnecessary.

The user accepted **Friar Street enhancements, Broad Street Mall and the Hexagon Studio Theatre** as the initial three-case scope on 2026-11-01, subject to the recorded evidence limitations, and subsequently confirmed review and commit of the feasibility/design checkpoint. The [checked specification and visual board](design/2026-11-01-three-case-specification.md) develop the [feasibility findings](research/2026-11-01-source-visualisation-feasibility.md) into manually curated content, approximate geometry and a schematic map/list treatment. On 2026-11-02 the user accepted React/TypeScript + Vite, Leaflet and local checked OSM geometry and authorised the first working slice. Interactive time/status filters are deferred. Implementation/browser verification is recorded in the active plan; resident validation remains outstanding.

These proposals are initial data, not hardcoded application behaviour. The longer-term direction includes multiple UK locations, ongoing ingestion and change tracking. Preserve source versions and proposal history while keeping council-specific interpretation separate from shared rules; do not build a nationwide ingestion framework now.

## Later possibilities

Comprehensive historical mapping, richer comparison, broader coverage, illustrative futures, and street-level or 3D views. These remain possibilities. Contextual history and multiple selected changes already belong to the agreed first-experience direction.

## Open decisions

- Does the reviewed visual treatment communicate the accepted scope in an interactive experience? Design review is recorded; browser and resident evidence is still needed.
- Do residents understand and value it? Demand and usefulness remain unvalidated.
- What would distinguish it from existing tools? Differentiation and resident demand remain unvalidated.
- Can the remaining source, geometry, participation and visual checks support the proposed outputs?
- Which detailed interaction and information best answer the resident's question?
- After inspection of the first slice, agree the next timing/filter details; select hosted mapping/hosting only when needed and explicitly authorised.
- What source access, attribution, and redistribution conditions apply to the chosen material?

Resolve these in the first feature plan as work proceeds. Avoid broad scraping or a large data pipeline before demonstrating the basic experience.
