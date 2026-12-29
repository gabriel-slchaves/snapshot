# ADR-0001 — Local-first workspace stack

**Status:** accepted  
**Date:** 2026-12-28  
**Decision owner:** Product owner  
**Scope:** first Creative Engine vertical slice

## Context

Creative Engine requires a project workspace combining source URL intake, reusable visual references, project-specific brand and creative direction, a visual canvas, editable artifacts, version history and export.

The first usable version must run without paid AI/image-generation credits. It must support local persistence for both structured project data and binary visual files. It also needs to inspect public websites and extract visual signals before generation.

## Decision

Use the following stack for the first vertical slice:

| Concern | Selected technology |
|---|---|
| Web application | Next.js App Router |
| UI | React |
| Language | TypeScript |
| Local persistence | IndexedDB |
| Site inspection | Playwright Chromium |
| Visual canvas | HTML/DOM + CSS + SVG |
| Artifact preview | Sandboxed iframe |
| Local rendering | Deterministic HTML/CSS/SVG renderers |
| Export | HTML/SVG source, PNG and browser print/PDF |
| Icons | Lucide React |

Initial package baseline:
- Node.js 24.x
- Next.js 16.4.6
- React / React DOM 19.3.1
- TypeScript 5.8.3
- Playwright 1.66.1
- Lucide React 0.468.0

Dependencies are pinned exactly in the initial package lock. Upgrades require a deliberate change.

## Alternatives considered

### Static HTML with localStorage

Rejected for the product baseline because it does not provide a suitable structured asset store for screenshots, uploaded logos, reference images and generated visual files. localStorage's synchronous string storage is not the persistence boundary.

### Remote database or hosted asset storage

Deferred. It introduces account, deployment, secret, cost, data ownership and sync decisions before the single-user local workflow is proven.

### Full graphics-editor canvas library

Deferred. The first artifacts are structured visual pages, boards and mockups. DOM/CSS/SVG supports inspectable elements, editable text/tokens and source export without adding a full editing framework.

### Mandatory AI generation

Rejected. Paid model credits would make the core workflow unavailable or unpredictable in cost. Deterministic local generation is the baseline; model assistance may be considered as an optional capability later.

## Consequences

- Project metadata, reference records, artifacts and binary asset Blobs are persisted in IndexedDB.
- Data is local to the browser profile and origin. There is no cross-device sync in the first version; export/backup and recovery behavior must be implemented.
- The application can work offline after it is loaded, but Playwright inspection requires network access to the target public website.
- Playwright site inspection is local-only in the first version. It validates the initial URL and DNS results, pins Chromium's resolver to one validated public IP for the requested hostname, and blocks resource requests to other hostnames, WebSockets and private/reserved destinations. It applies time/size limits. External CDN resources may be missing from screenshots. Do not expose it as a public arbitrary-URL fetch endpoint.
- HTML previews run in a sandboxed iframe. Captured page HTML/scripts are never executed in the application origin.
- DOM/CSS/SVG is sufficient for structured editable artifacts. A full graphics-editor library is not included until real use demonstrates the need.
- No paid generation provider, backend database, hosting provider, remote collaboration or automatic publishing is selected.

## Validation requirements

- Verify browser persistence after reload/restart.
- Verify export and restore from a workspace backup, including binary assets.
- Verify generated previews are isolated and do not execute active content captured from external pages.
- Verify Playwright inspection rejects localhost, private, link-local, reserved, credential-bearing and non-HTTP(S) URLs, including redirects and subresource requests.
- Verify generated artifacts retain links to the project, accepted direction, selected references and source metadata.
