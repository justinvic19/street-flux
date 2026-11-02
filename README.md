# StreetFlux

Explore how places in Reading have changed, what has been proposed, and what might come next, with evidence and uncertainty visible alongside the map.

This repository contains the development harness and a reviewed feasibility/design checkpoint. Architecture and technology recommendations are ready for review; no application code, runtime dependencies or deployment target have been adopted.

## Start here

- [Project brief](docs/product.md): working scope and open questions.
- [Development instructions](AGENTS.md): how Codex should work here.
- [Development workflow](docs/workflow.md): stages, current position and the review loop.
- [Domain glossary](GLOSSARY.md): shared terminology.
- [Architecture](docs/architecture.md) and [data contract](docs/data-contract.md).
- [Technology comparison](docs/research/2026-11-01-technology-options.md): recommended stack, renderer/data options, licences, costs and hosting constraints.
- [First feature plan](docs/plans/0001-first-development.md): proposed first vertical slice.
- [Skill provenance and workflow](docs/harness.md): installed skills, local adaptations, and updates.

The skills live in `.agents/skills/` and apply to this project. Start with a request such as:

> Let's refine the first StreetFlux feature plan and choose the smallest stack that can deliver it. Use codebase-design and domain-modeling, then implement the agreed slice with tdd.

For a defect, ask to use `diagnosing-bugs`. Once application code exists, explicitly request `improve-codebase-architecture` for an architecture survey.

## Verification

Run `python scripts/check_harness.py` to check local documentation links, skill entrypoints, and installed skill integrity. This checks the harness only. There are no application commands yet; during the first authorised implementation slice document and run the real install, dev, test, browser-test, data-validation, lint/type-check and build commands. Planning recommendations are not executable setup instructions.
