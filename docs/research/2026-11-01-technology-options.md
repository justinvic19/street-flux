# First-slice technology comparison

Checked 2026-11-01 (Europe/London). Recommendations for review, not accepted technology decisions or permission to deploy. Official documentation and terms were consulted; no dependencies, accounts or services were installed or provisioned. Prices are a dated snapshot, not a quote. The [active plan](../plans/0001-first-development.md) owns scope and progress; [architecture](../architecture.md) owns the proposed interfaces.

## Requirements and shortlist

The reviewed [board](../design/reading-experience-board.png) and [specification](../design/2026-11-01-three-case-specification.md) need three initial evidence records, selectable areas/corridor, neutral existing geography, an equivalent list, dated claims, contextual history and official participation links. There are 17 reference features and three indicative features, not a national spatial query workload. No accounts, submissions, live scraping, geocoder, database, terrain or 3D are required. Later locations must be data additions rather than case-specific branches.

The [research handoff](StreetFlux-existing-apps-research-2026-11-01.md) records an interest in React/TypeScript and equal weight for learning and resident usefulness. That favours learning evidence modelling, GIS presentation and testing now; it does not establish expertise in a framework. The assessments below are engineering judgments, not benchmark results.

| Application option | Fit and maintenance | Accessibility, testing and learning | Assessment |
| --- | --- | --- | --- |
| React + TypeScript + Vite, static output | Small client application with local data; no server runtime. We own selection state and any later routing. | Semantic HTML/list accessibility remains our responsibility. Pure TypeScript rules plus browser tests. Fits the React interest. Initial evidence rendering requires JavaScript. | **Recommend** for this bounded interactive slice. Reconsider for indexable per-proposal pages, no-JavaScript reading or server requirements. |
| SvelteKit + TypeScript + static adapter | Prerendered HTML, file routing and a route towards server deployment. Browser-only map setup needs lifecycle care. | Readable content before hydration; adds Svelte-specific learning. Same pure rules/browser tests are possible. | Strong alternative if progressive rendering takes priority over React learning. |
| Next.js + TypeScript, static export initially | React plus prerendering/routing; server/client distinctions and export constraints add concepts for one small view. | Supports content HTML and browser enhancement. Server features require a different deployment mode. | Suitable if routed publication/server needs justify it; eventual ingestion alone does not require it. |

Vite builds static assets; its guide currently requires Node 20.19+ or 22.12+. Choose a supported Node LTS compatible with the complete toolchain at implementation, pin it and the lockfile. [Vite guide](https://vite.dev/guide/). React warns that starting with a build tool leaves routing, data fetching and future rendering features to the application; this recommendation accepts that trade-off for one local-data view. [React guidance](https://react.dev/learn/build-a-react-app-from-scratch).

SvelteKit's static adapter prerenders to files, with route/trailing-slash configuration to consider. [SvelteKit static generation](https://svelte.dev/docs/kit/adapter-static). Next.js export works on a static host, but features requiring a server are unavailable in that mode. [Next.js export guide](https://nextjs.org/docs/app/guides/static-exports).

React, Vite, SvelteKit and Next.js use MIT licences; retain notices. These do not license council documents or mapping data. Check exact dependency/transitive licences with the eventual locked build. [React licence](https://raw.githubusercontent.com/facebook/react/main/LICENSE), [Vite licence](https://raw.githubusercontent.com/vitejs/vite/main/LICENSE), [SvelteKit licence](https://raw.githubusercontent.com/sveltejs/kit/main/LICENSE), [Next.js licence](https://raw.githubusercontent.com/vercel/next.js/canary/license.md).

TypeScript uses Apache-2.0; preserve applicable licence/notice requirements in any distribution of the tool or its code. This does not select a licence for StreetFlux itself. [TypeScript licence](https://raw.githubusercontent.com/microsoft/TypeScript/main/LICENSE.txt).

## Renderer, reference data and tiles are separate

The renderer draws and handles interaction. Reference data describes existing places. A tile service supplies images or vector chunks, possibly styles, fonts and sprites. None establishes proposal status, legal boundaries or permission to reproduce planning drawings.

| Renderer | First-slice assessment | Constraints |
| --- | --- | --- |
| **Leaflet, SVG paths** | Recommend for a small 2D GeoJSON map: lines, polygons, selection, pan/zoom and optional raster tiles. Can render the local reference subset without a tile layer. | Stable documentation currently describes 1.9.4; 2.0 is labelled prerelease. Vector paths use SVG by default. Keyboard map/marker support does not automatically make polygons accessible. |
| MapLibre GL JS | Strong alternative for vector basemaps, style expressions and larger feature sets; also accepts local GeoJSON. | WebGL/canvas and worker/style configuration add browser/testing considerations. Accessible HTML remains necessary. Future 3D interest alone does not justify that work now. |

Both have no renderer usage fee. Leaflet is BSD-2-Clause; MapLibre GL JS is BSD-3-Clause with included third-party notices. Neither includes unrestricted hosted tiles. [Leaflet reference](https://leafletjs.com/reference.html), [accessibility](https://leafletjs.com/examples/accessibility/), [licence](https://raw.githubusercontent.com/Leaflet/Leaflet/main/LICENSE); [MapLibre documentation](https://maplibre.org/maplibre-gl-js/docs/), [licence](https://raw.githubusercontent.com/maplibre/maplibre-gl-js/main/LICENSE.txt).

Implement one renderer, without a universal renderer abstraction. Keep library types/lifecycle inside one map module; plain geographic records and semantic display information cross its interface. A later replacement still needs cartographic/browser work, but should not rewrite evidence rules.

| Reference-data / map option | Licence, attribution and cost | Fit and limits |
| --- | --- | --- |
| **Checked OSM extract served with the application; no hosted tiles** | No provider transaction charges. ODbL data; visible © OpenStreetMap contributors with copyright link. Retain downloadable reference/derived geometry, licence and provenance. | Recommend initially: reproducible tests and no third-party mapping requests. Sparse, dated context; bound navigation to useful checked context and label the reference subset. Resident recognition remains untested. |
| MapTiler Cloud with Leaflet raster or MapLibre vector tiles | Free: non-commercial use and commercial R&D, 100k API requests/month or 5k sessions under the appropriate integration. Flex: USD 30/month, 500k requests or 25k sessions included; extra traffic billed, taxes additional. MapTiler/underlying data attribution required; Free also requires its logo. | Candidate when wider context improves comprehension. Needs account/key, usage monitoring and appropriate licence. A visit can generate many requests. |
| OS OpenData / OS Data Hub | OpenData uses OGL with OS attribution; premium content has separate terms. OS advertises free OpenData and £1,000/month premium API credit, then transaction pricing. Public-sector entitlement is not assumed. API branding applies. | Credible GB alternative; no need to replace the checked OSM subset now. Product-specific detail/coverage, CRS, export and premium terms need review. GB is not all-UK coverage. Detailed tariff returned a JavaScript shell: no production cost estimate claimed. |

OSM data licensing is independent of renderer and tile service. Keep the existing geometry distribution and attribution. Do not assume factual evidence or software takes the same licence solely because it is displayed beside OSM geometry. [OSM copyright](https://www.openstreetmap.org/copyright), [ODbL](https://opendatacommons.org/licenses/odbl/1-0/), [attribution guidance](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines).

MapTiler quotas/prices above came from the current table. Direct Leaflet raster/MapLibre integrations use request accounting; MapTiler SDK integrations can use sessions. A 256px rendered tile counts as one request; a 512px tile as four. Illustrative workload, **not measured traffic**: 1,000 visits × 50 charged requests = 50,000 requests; 10,000 such visits = 500,000. Verify exact overage rates and a spending limit before choosing a paid service. [Pricing](https://www.maptiler.com/cloud/pricing/), [accounting](https://docs.maptiler.com/guides/account/sessions-vs-requests/).

MapTiler terms restrict bulk downloads, exports, server caching and proxying; hosted tiles are unsuitable for a redistributable fixture without further permission. Free service can be suspended at limits. Browser keys are visible: restrict origins, account for preview/localhost origins and keep management credentials out of client files. [Cloud terms](https://www.maptiler.com/terms/cloud/), [key configuration](https://docs.maptiler.com/guides/developer/credentials/api-key/).

OS facts above come from its [plans overview](https://www.ordnancesurvey.co.uk/developers/os-data-hub), [OpenData attribution](https://www.ordnancesurvey.co.uk/customers/public-sector/public-sector-licensing/copyright-acknowledgments) and [API branding](https://docs.os.uk/os-apis/core-concepts/os-api-branding). OpenData permissions do not extend to premium maps or OS cartography inside council PDFs. The detailed [plan tariff](https://osdatahub.os.uk/support/plans) could not be read beyond its shell; verify the chosen product before adoption.

**Public OSM tiles are not the recommended production dependency.** Compliant use is permitted, but the policy promises no SLA, forbids bulk/prefetch downloads, requires attribution, identification/referrer and caching, and allows blocking. This does not prohibit OSM data or all low-volume tile use. [OSMF tile policy](https://operations.osmfoundation.org/policies/tiles/). No runtime dependency on the editing API or Overpass is needed; the checked extract is local.

Council material remains linked evidence, with original summaries and locators. A map provider does not solve the mall notice, theatre variation or participation-form gaps. No new source-drawing rights were obtained; preserve the [output-specific review](../design/2026-11-01-three-case-specification.md#output-specific-reuse).

## Hosting and operating cost

Recommend ordinary static build output, with account/host selection deferred until publication is requested. Cloudflare Pages Free is suitable: static requests free/unlimited, 500 builds/month, one concurrent build, 20-minute build timeout, 20,000 files and 25 MiB per asset. Functions use separate quotas. This small catalogue fits by design; built size is unmeasured. [Pages pricing](https://developers.cloudflare.com/pages/functions/pricing/), [limits](https://developers.cloudflare.com/pages/platform/limits/).

GitHub Pages is an alternative for a public learning/civic pilot: public repositories are supported on Free; private-source availability depends on plan. Limits include a 1 GB published site and 100 GB/month soft bandwidth limit; restrictions include running an online business/SaaS. Review suitability before a commercial direction. [Availability](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages), [limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).

Expected provider charges for the recommended small pilot: **zero mapping transactions and potentially zero hosting charges within the host's terms**. Domain registration, maintenance and paid account/build services are separate. No spend is authorised. Publish only built output, not the repository/research archive; every client asset is public. Local development suffices for first inspection. No automatic publishing is configured.

## Testing and revisit conditions

Recommend Vitest for pure catalogue/exploration behaviour and Playwright for real browser map/list interaction, with targeted axe checks. Current Vitest requires Node >=22.12 and Vite >=6.4; reconcile the whole toolchain at installation. [Vitest guide](https://vitest.dev/guide/). Automated accessibility checks cover only some failures; add keyboard/screen-reader, zoom/reflow and resident checks. [Playwright accessibility](https://playwright.dev/docs/accessibility-testing), [WCAG 2.2 reference](https://www.w3.org/WAI/WCAG22/quickref/).

Revisit when measured volume makes SVG interaction slow, residents cannot recognise sparse context, prerendered proposal pages become important, or curation volume warrants a database/job runner. These are triggers for concrete later work, not a national ingestion framework now. No performance, browser accessibility, uptime or resident-comprehension claim was tested in this planning stage.
