# CHG-0001 — First Creative Engine workspace

**Record type:** bootstrap Change record  
**Regime:** delivery  
**Status:** implementation in progress  
**Risk:** R2 — local external-site inspection, uploaded assets and generated HTML require explicit security boundaries  
**Target:** Napse-Digital/napse-creative-engine  
**Current branch:** main

## Intent

Deliver the first usable Creative Engine workspace: a project-based environment that gathers source URLs, client materials, reusable references and creative direction, then produces and iterates on editable visual artifacts.

The product must preserve the separation between observed brand identity, proposed creative direction, project design system and generated artifacts.

## Scope revision 1 — accepted

### Included in the first vertical slice

- A project workspace for one company or creative task.
- Project context, multiple source URLs and local image/file assets.
- Local Playwright inspection of public websites, with explicit URL and network-safety checks.
- A reusable reference library classified by niche and specialty, with category, functional pattern, tags and source/rights metadata.
- Explicit local screenshot capture for URL-based references, without automatic capture at save time.
- Linking library references to a project without duplicating reference records.
- A project brief and a separate, reviewable brand profile.
- A versioned creative direction with approved and rejected references.
- A visual canvas/artboard surface for previewing and iterating.
- An editable identity/application board and landing-page artifact.
- Artifact review states, immutable version records and traceability to brief, direction and references.
- Local-first persistence, backup/export and no required paid generation credits.

### Deferred

- A complete professional vector editor.
- Every possible artifact type and export preset.
- Multi-agent or specialist orchestration.
- Prebuilt kits for all niches and specialties.
- Remote collaboration and cloud sync.
- Customer-site publication, hosting, CMS and operational integrations.
- Paid or credit-metered generation providers.
- Automatic copying/scraping of third-party reference content beyond the explicitly captured preview/metadata needed for project analysis.

## Domain boundaries

- **Project sources** describe the client/company and belong to one project.
- **Library references** are reusable inspiration records classified by niche/specialty and stored once.
- **Project-reference links** select shared references for one project without duplicating the source record.
- **Brand profile** describes the current or supplied identity.
- **Creative direction** describes a proposed visual approach and has its own review/version lifecycle.
- **Design system** expresses the accepted direction as reusable tokens/components for that project.
- **Artifacts** are generated/editable outputs, versioned separately from the direction and system.

## Decisions accepted by the owner

- References are organized primarily by niche and specialty.
- The workspace receives URLs, files, references and creative directions before generating outputs.
- The experience combines conversation/context, references and a visual canvas.
- Reusable capabilities expand horizontally only after utility is demonstrated.
- The workflow must not require paid image/text-generation credits.
- **Stack approved:** Next.js App Router, React, TypeScript, IndexedDB, Playwright Chromium, and HTML/CSS/DOM/SVG canvas and renderers. See ADR-0001.

## Work units

| ID | Result | State |
|---|---|---|
| WU-01 | Inspect visual/workflow patterns and establish product architecture | done — integrated into main |
| WU-02 | Freeze the first vertical slice, asset persistence and URL-inspection boundary | done — accepted by owner |
| WU-03 | Select implementation stack and define technical contracts | done — owner approved ADR-0001 |
| WU-04 | Implement project intake, reference library, brand profile and creative direction | implemented in code; browser verification pending |
| WU-05 | Implement site inspection and the first editable artifacts/canvas | implemented in code, including reference previews and immutable revisions; browser/security verification pending |
| WU-06 | Verify behavior, security, visual quality, persistence and backup | blocked on full app runner/build; local domain and URL mirror 18/18 PASS |

## Acceptance criteria

1. A user can create and reopen a project workspace.
2. A project can contain multiple source URLs and uploaded/supplied assets.
3. A reusable reference can be stored with niche, specialty, category/pattern, tags and provenance metadata.
4. A reference can be linked to multiple projects without duplicate library records.
5. Project sources remain distinct from shared reference-library records.
6. The project can hold a brief and an observed brand profile without conflating either with creative direction.
7. The user can review and accept a creative direction before it is used for artifact generation.
8. A public website can be locally inspected, with a screenshot and structured visual/content signals, without reaching private/reserved network destinations.
9. An editable identity/application board and landing page can be produced from the accepted direction.
10. The artifact records the versions of the brief/direction/system and references used.
11. The user can inspect, revise and preserve artifact versions.
12. Backup/export and restore behavior covers both structured data and binary assets.
13. No required paid generation credits, customer-site writes or automatic publication are involved.

## Test-first and verification

- Write behavioral tests before implementation and observe expected RED.
- Unit-test domain/data transformations, URL validation and reference classification.
- Test IndexedDB persistence, upgrade and backup/restore behavior.
- Use Playwright E2E against the running application for the project-to-artifact path.
- Test external URL rejection and redirects/subresources to private/reserved hosts.
- Run TypeScript checking, production build and relevant test suites.
- Inspect rendered artifacts at desktop and mobile sizes.
- Record limitations and any validation that cannot be run.

### Verification checkpoint — 2026-12-28

- A local mirror of the current domain and URL-safety modules was run with Node's test runner: **18/18 scenarios passed**. This was not a full checkout build.
- GitHub Actions runs fail before reporting executable steps; the latest run returned no steps/logs. No green CI result is claimed.
- The available local runtime is Node.js 22.16.0, while the approved project baseline is Node.js 24.x. Access to the npm registry timed out, so dependencies could not be installed in this environment.
- Next.js typecheck/build, browser E2E, IndexedDB persistence in a real browser, Playwright capture against a live site, and visual QA remain unverified.
- The UI currently provides a project brief/direction workspace; it does not yet provide an AI conversation runtime. The first artifact renderers are deterministic and must not be described as semantic AI design generation.


## Security boundary

The initial Playwright inspection route is intended for a local application only. It rejects non-HTTP(S) URLs, embedded credentials and private/reserved destinations, pins Chromium to a validated public IP for the initial hostname, and blocks requests to other hosts and WebSockets. External CDN resources may be absent from captures. Use bounded timeouts and do not forward cookies or browser profiles. Captured page content is untrusted and must never be executed in the application origin.

The generated artifact canvas must use a sandboxed iframe and escape data inserted into generated markup. Uploaded files are untrusted and must be type/size checked. No deploy or customer-site modification is in scope.

## Residual limitations

- IndexedDB is tied to the browser profile and origin. Backup/restore is required; it does not provide cloud synchronization.
- Public sites may deny capture, require JavaScript interactions, or load content that cannot be represented by one screenshot.
- Extracted colors, fonts, images and copy are candidate signals, not automatically approved brand facts.
- Deterministic renderers do not semantically invent a premium brand direction. They apply reviewed project context and selected design decisions.
