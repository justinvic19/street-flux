# StreetFlux

Explore how places in Reading have changed, what has been proposed, and what might come next, with evidence and uncertainty visible alongside the map.

The first working slice uses React + TypeScript + Vite, Leaflet and checked local OSM geometry. Friar Street enhancements, Broad Street Mall and Hexagon Studio Theatre are selectable through a map and equivalent accessible list, with dated evidence, history, uncertainty and official participation links. Interactive time/status filters are deferred.

## Run locally

Use **Node 24.19.0**, pinned in `.node-version`. Exact dependencies are recorded in `package-lock.json`. On Windows PowerShell use `npm.cmd` because execution policy may block `npm.ps1`; elsewhere use `npm`.

```powershell
npm.cmd ci --cache .npm-cache
npm.cmd run dev -- --port 5173 --strictPort
```

Open **http://127.0.0.1:5173**. Stop the server with Ctrl+C. The server binds only to loopback. No account, API key, hosted tiles, database or external fetch is needed. The application requires JavaScript; council links navigate to external sources only when selected. No deployment is configured or authorised.

## Application checks

Run from the repository root. Browser checks use an existing **Google Chrome** installation through Playwright's `chrome` channel; no browser was downloaded for this slice. They own and close a Vite server in-process on port 5173 (4173 for built tests); stop a manually running server on that port first. This avoids Windows sandbox restrictions on Playwright's process-tree shutdown.

| Command | What it checks |
| --- | --- |
| `npm.cmd test` | Catalogue validation and resident exploration through public interfaces. |
| `npm.cmd run test:browser` | Real map/list selection, keyboard/focus, overlaps, map failure, axe, reflow and screenshots in Chrome. |
| `npm.cmd run test:built` | After a build, repeat the three-case map/list acceptance test against the actual static output on port 4173. |
| `npm.cmd run lint` | ESLint and executable dependency rules. |
| `npm.cmd run typecheck` | Strict TypeScript checking of application, curation, scripts and tests. |
| `npm.cmd run validate:data` | Structure, evidence/history references, provenance, geometry validity and Reading extract coordinate checks; not source truth. |
| `npm.cmd run build` | Data validation, type-check, runtime notices and static build into ignored `dist/`. |
| `npm.cmd run preview -- --port 4173 --strictPort` | Serve the built output locally for inspection. |
| `npm.cmd run notices` | Regenerate runtime dependency licence texts. |
| `node scripts/check-dependencies.mjs --probe` | Deliberate forbidden-import probe; **expected exit 1**. Normal lint must pass. |

Date-sensitive browser expectations are fixed at 1 November 2026. Later dates and overlapping/other-authority records are explicitly synthetic. Screenshots/traces are in ignored `test-results/`. Successful presentation checks capture desktop, mobile, site-scale and monochrome views; reflow checks capture 200% text at 320 CSS pixels. These are partial accessibility evidence, not conformance or a substitute for assistive-technology and resident testing.

`minimatch` is overridden to 11.0.1 for the lint toolchain's glob-amplification advisory. Recheck the override when updating ESLint/typescript-eslint. No runtime package depends on it.

## Code and evidence

- [Reading curation](data/reading/README.md) contains source-specific transcription and interpretation. Source checks remain dated **1 November 2026**; implementation did not re-audit current council status.
- `src/catalogue` validates data; `src/exploration` produces deterministic dated presentation; `src/ui` renders it; `src/app` supplies Reading data/configuration. Only `MapView.tsx` imports Leaflet.
- The canonical [reference](docs/design/reading-reference.geojson) and [indicative geometry](docs/design/reading-indicative-geometry.geojson) are downloadable unchanged from the app, retaining OSM/ODbL attribution and object/node provenance. No council documents/images are bundled.
- [Runtime software notices](public/THIRD_PARTY_NOTICES.txt) remain separate from geometry attribution and source reuse conditions.
- Mall issued permission/delivery, theatre issued variation, response-form operation, precise geometry and resident usefulness remain unresolved. The [first-slice record](docs/plans/0001-first-development.md) records verification and gaps.

## Start here

- [Project brief](docs/product.md): working scope and open questions.
- [Development instructions](AGENTS.md): how Codex should work here.
- [Development workflow](docs/workflow.md): upstream skill route, current setup scope and project constraints.
- [Domain glossary](GLOSSARY.md): shared terminology.
- [Architecture](docs/architecture.md) and [data contract](docs/data-contract.md).
- [Technology comparison](docs/research/2026-11-01-technology-options.md): recommended stack, renderer/data options, licences, costs and hosting constraints.
- [First feature plan](docs/plans/0001-first-development.md): historical accepted slice, implementation and verification; not fresh implementation authorisation.
- [Harness notes](docs/harness.md): plugin provenance, setup, retired vendored skills and verification limits.
- [Migration record](docs/plans/0003-matt-pocock-migration.md): Phase 0–4 progress, evidence and outstanding prerequisites.

The official Matt Pocock Codex plugin supplies the skills. New specs and tickets use the configured GitHub Issues tracker and upstream `/to-spec`, `/to-tickets`, `/implement` or `/implement-spec` workflow. Local commits are allowed for authorised upstream implementation on experiment branches. Human inspection and explicit approval are required before merging into `main`; pushes and deployment also require explicit approval.

Harness setup through Phase 4 is committed. The user accepted the [first local pilot slice](docs/plans/0001-first-development.md) on 25 November 2026 after technical close-out, retaining its documented limitations. Next is discussion of the next bounded outcome; no next feature implementation, benchmark or deployment is authorised. The [legacy workflow](docs/workflow-legacy-2026-11-22.md) remains historical evidence; use relevant plugin skills selectively.

## Verification

Run `python scripts/check_harness.py` to check local file links in authored repository Markdown. It does not validate heading anchors, plugin installation/discovery/execution, or the application. Vendored skill hash checks are retired. This environment has neither `python` nor `py`; the migration record distinguishes the unrun Python command from supplementary link checks and application results.
