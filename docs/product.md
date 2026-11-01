# StreetFlux project brief

## Purpose

Help residents understand changes to places by connecting a map to evidence about development proposals, previous schemes, and possible futures.

This brief carries forward the project discussions. The scope below is a starting proposal, not a claim that detailed requirements have already been approved.

## Agreed geographic direction

Reading is the initial pilot location. StreetFlux should eventually support locations across the UK. Build and validate the first slice around Reading; nationwide coverage is outside the current scope.

Keep location-specific and council-specific ingestion logic separate from the shared data model. The core pipeline must not assume that all records concern Reading or follow one council's conventions. This expansion goal guides boundaries now; it does not require additional council integrations or a nationwide ingestion platform in the first slice.

## Proposed first slice

The [recovered discussion handoff](research/StreetFlux-research-handoff-2026-11-01.md) records an explicit starting research case: Reading's changing neighbourhoods, beginning with Town Centre Vision 2040. It records equal weight for visual exploration and civic participation, and for resident usefulness and technical learning. These preferences guide discovery; they do not select a prototype or establish resident demand.

The first useful resident experience remains undecided. The one-development map/detail slice below is a prior proposal, not an explicit user selection. Revisit the resident problem, geographic scope, and interactions before selecting a site or stack. Broad Street Mall redevelopment and Friar Street enhancements are candidate contrasting examples, suggested by the prior assistant, not selected implementation targets. Friar Street refers to a possible street/corridor transformation, not a building application. Exploring areas rather than only points is a recorded user preference; the geometry and extraction feasibility remain unresolved.

One Reading development, one checked source record, a map selection, and a detail panel showing what is proposed, when the evidence applies, where it came from, and how certain its geometry is. Manual curation is acceptable initially.

The key question is whether a resident can understand the proposal and check the evidence without confusing an aspiration, approval, or completed development.

## Later possibilities

Historical and abandoned schemes, comparing proposals over time, multiple sources and sites, illustrative futures, and street-level or 3D views. These are possibilities, not commitments for the first release.

## Open decisions

- Which resident problem should the first experience solve, and what evidence would demonstrate usefulness?
- Should the experience explain one proposal, explore changes across an area, or compare changes over time? What does the proposed geographic extent represent?
- What would distinguish it from existing tools? Differentiation and resident demand remain unvalidated.
- Which first site and source are both useful and available to reuse?
- Which interaction and information answer a resident's most important question?
- Which application stack and map provider deliver the first slice with low maintenance cost?
- What source access, attribution, and redistribution conditions apply to the chosen material?

Resolve these in the first feature plan as work proceeds. Avoid broad scraping or a large data pipeline before demonstrating the basic experience.
