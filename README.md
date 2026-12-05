# StreetFlux

Explore how places in Reading have changed, what has been proposed, and what might come next, with evidence and uncertainty visible alongside the map.

The first working slice uses React + TypeScript + Vite, Leaflet and checked local OSM geometry. Friar Street enhancements, Broad Street Mall and Hexagon Studio Theatre are selectable through a map and equivalent accessible list, with dated evidence, history, uncertainty and official participation links. Interactive time/status filters are deferred.

## Run locally

Use **Node 24.19.0**, pinned in `.node-version`. Exact dependencies are recorded in `package-lock.json`. On Windows PowerShell use `npm.cmd` because execution policy may block `npm.ps1`; elsewhere use `npm`.

```powershell
npm.cmd ci --cache .npm-cache
npm.cmd run dev -- --port 5173 --strictPort
```

Open **http://127.0.0.1:5173**. Stop the server with Ctrl+C. The server binds only to loopback. The map browser requests street tiles directly from [OpenStreetMap Standard](https://operations.osmfoundation.org/policies/tiles/) using normal browser caching. No account, API key or database is needed. The application requires JavaScript; council links navigate to external sources only when selected. No deployment is configured or authorised.

## Check Reading committee agendas

Run these commands from the repository root.

| Operation | Command |
| --- | --- |
| Check now | `npm.cmd run check:reading-agenda` |
| Start the local schedule | `npm.cmd run check:reading-agenda -- --schedule` |
| Set a cadence (every two hours in this example) | `npm.cmd run check:reading-agenda -- --schedule 2` |
| Stop the local schedule | Press Ctrl+C in the scheduler terminal. An active check can finish before the process exits. |

The Node scheduler checks on startup and waits 24 hours after each attempt by default. Use whole hours from 1 to 168 to set another cadence. The computer must be awake and the foreground checking process running for dispatch. There is no catch-up queue for time spent stopped. Open or reload the app through the local Vite dev or preview server to read current check and schedule status. A separate check-now can run during the scheduled wait. Concurrent triggers for the same data directory coalesce using local loopback sockets that release automatically on exit. If a local port is already occupied, the trigger reports it and skips the duplicate dispatch.

Both operations check the advertised Planning Applications Committee agendas (committee 143) for the 90 calendar days ending on the current Europe/London date. They check the newest six eligible meetings, revisiting already seen meetings within that cap, and report skipped, omitted and excluded entries. Future meetings, cancelled meetings and meetings without an advertised agenda are outside the request scope. An earlier in-scope agenda absent from the current listing is reported as a coverage gap. The check follows no pagination, redirects or alternate discovery routes. A check uses at most seven distinct source URLs and 14 HTTPS requests including retries, with a 15-second timeout and 2 MiB HTML cap per request. Only HTTP 500, 502, 503 or 504 is retried, once per URL after one second. A 403 is recorded immediately.

Each attempted check saves a run under ignored `.local/reading-discovery/`. Its `run.json` records the date range, selected meetings, outcomes, actual request and retry counts, content identities, attribution and reuse conditions. Retrieved HTML stays byte-for-byte in the private run folder, outside `dist/` and Git. The complete report is published after the snapshots. Interrupted runs keep earlier reports available and show which selected meetings remain unresolved. The app shows latest attempt, latest finished check and latest fully successful check separately. It flags a failure, omission, unsupported item, unreadable report or interrupted check as a coverage gap. A successful check becomes overdue after the running cadence, or after 24 hours with the scheduler stopped. A previously saved agenda retains its dated observation and source history when later access fails. An alternate display directory set through `STREETFLUX_DISCOVERY_DIR` shows live reports and activity by default. Browser tests set `STREETFLUX_DISCOVERY_FIXTURES=1` with a separate directory for clearly labelled synthetic results.

The interpreter `reading-modern-gov-v2` and reference matching reuse code from the separate `experiment/agenda-osm-integration` experiment at `f1f6668`. Location matching uses the frozen `berkshire-261126.osm.pbf` in `.local/agenda-osm-readiness/` and checks its SHA-256 and replication timestamp (26 November 2026, 21:21:01 UTC). If the file is unavailable or invalid, observations remain in the list with a geography gap. Reference shapes depict existing geography and can include competing matches. Works extent, permission and delivery remain unverified.

The council’s published OGL statement is the working basis for private local processing of council-authored agenda text. Its precise application to democracy-site material remains under review. PDF contents, submitted plans and images are excluded. Live council access and successful live recovery remain outstanding under [#13](https://github.com/justinvic19/street-flux/issues/13). Request and retry counts measure source activity; human time savings and unmetered charges are unknown. No paid service is required.

## Application checks

Run from the repository root. Browser checks use an existing **Google Chrome** installation through Playwright's `chrome` channel; no browser was downloaded for this slice. They own and close a Vite server in-process on port 5173 (4173 for built tests); stop a manually running server on that port first. This avoids Windows sandbox restrictions on Playwright's process-tree shutdown.

| Command | What it checks |
| --- | --- |
| `npm.cmd test` | Catalogue validation and resident exploration through public interfaces. |
| `npm.cmd run test:browser` | Real map/list selection, keyboard/focus, overlaps, map failure, axe, reflow and screenshots in Chrome, including saved committee observations from deterministic source fixtures. |
| `npm.cmd run test:built` | After a build, repeat the map/list and street-background browser checks against the actual static output on port 4173. |
| `npm.cmd run lint` | ESLint and executable dependency rules. |
| `npm.cmd run typecheck` | Strict TypeScript checking of application, curation, scripts and tests. |
| `npm.cmd run validate:data` | Structure, evidence/history references, provenance, geometry validity and Reading extract coordinate checks; not source truth. |
| `npm.cmd run build` | Data validation, type-check, runtime notices and static build into ignored `dist/`. |
| `npm.cmd run preview -- --port 4173 --strictPort` | Serve the built output locally for inspection. |
| `npm.cmd run notices` | Regenerate runtime dependency licence texts. |
| `node scripts/check-dependencies.mjs --probe` | Deliberate forbidden-import probe; **expected exit 1**. Normal lint must pass. |

Date-sensitive browser expectations are fixed at 1 November 2026. Later dates and overlapping/other-authority records are explicitly synthetic. Automated browser checks intercept OpenStreetMap tile requests before navigation and use synthetic images or errors. Other remote requests are blocked. Screenshots and traces are in ignored `test-results/`. Successful presentation checks capture desktop, mobile, site-scale and monochrome views. Reflow checks capture 200% text at 320 CSS pixels. These are partial accessibility evidence, not conformance or a substitute for assistive-technology and resident testing.

`minimatch` is overridden to 11.0.1 for the lint toolchain's glob-amplification advisory. Recheck the override when updating ESLint/typescript-eslint. No runtime package depends on it.

## Code and evidence

- [Reading curation](data/reading/README.md) contains source-specific transcription and interpretation. Source checks remain dated **1 November 2026**; implementation did not re-audit current council status.
- `src/catalogue` validates data; `src/exploration` produces deterministic dated presentation; `src/ui` renders it; `src/app` supplies Reading data/configuration. Only `MapView.tsx` imports Leaflet.
- The app highlights the existing Broad Street Mall and Hexagon outlines from the checked [reference extract](docs/design/reading-reference.geojson). The [corridor and historical rectangles](docs/design/reading-indicative-geometry.geojson) file retains the displayed Friar Street corridor and the earlier editorial rectangles. Both downloads retain OSM/ODbL attribution and object/node provenance. No council documents/images are bundled.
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

The separate, gated AFK development runner is documented in [`.sandcastle/README.md`](.sandcastle/README.md). It is unrelated to the application's agenda-checking schedule and is unarmed by default.

Run `python scripts/check_harness.py` to check local file links in authored repository Markdown. It does not validate heading anchors, plugin installation/discovery/execution, or the application. Vendored skill hash checks are retired. This environment has neither `python` nor `py`; the migration record distinguishes the unrun Python command from supplementary link checks and application results.
