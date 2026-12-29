> Archived from `.napse/tasks/` on 2026-12-28. Historical local implementation breakdown for the original reference-library/workspace concept. It is not a canonical ALDC WorkUnit or Change. The current product-direction record is `docs/engineering/changes/CHG-0002-ai-creative-studio.md`; its acceptance remains pending.

# Notas locais de execução — baseline CHG-0001

Este arquivo é uma decomposição local histórica do escopo de CHG-0001. Não é Change/WorkUnit canônica do ALDC. A definição normativa está em docs/engineering/changes/CHG-0001-reference-library-workspace.md; a revisão do fluxo principal está em CHG-0002. Os itens abaixo não representam aprovação ou validação do fluxo atual do Creative Studio 2.0.

## WU-01 — Product architecture
- [x] Inspect existing design, artifact and workflow patterns.
- [x] Separate project sources, reusable references, brand profile, creative direction, design system and artifacts.
- [x] Define workspace surfaces and human approval boundaries.
- [x] Integrate the architecture into main.

## WU-02 — First vertical slice
- [x] Define project intake and multiple source URLs.
- [x] Define reference library classification by niche/specialty and secondary metadata.
- [x] Define separation between project sources and reusable references.
- [x] Define reviewable brand profile and creative direction.
- [x] Define first artifacts: identity/application board and landing page.
- [x] Define local asset storage, backup and URL-inspection security boundary.

## WU-03 — Technical selection
- [x] Select Next.js App Router, React and TypeScript.
- [x] Select IndexedDB for structured records and binary Blobs.
- [x] Select Playwright for local public-site inspection.
- [x] Select DOM/CSS/SVG for structured canvas and deterministic artifacts.
- [x] Record approved stack and trade-offs in ADR-0001.

## WU-04 — Workspace implementation
- [ ] Add project creation, navigation and persistence.
- [ ] Add source URL intake and local asset uploads.
- [ ] Add reusable reference library, metadata filters and project links.
- [ ] Add brief, brand profile and creative direction editing.
- [ ] Add direction review/acceptance.

## WU-05 — Site inspection and artifacts
- [ ] Implement safe local site inspection with Playwright.
- [ ] Extract and present screenshots, images, colors, fonts and headings as candidate signals.
- [ ] Implement editable identity/application board.
- [ ] Implement editable landing page.
- [ ] Link artifact versions to project, direction and selected references.
- [ ] Add preview, iteration and export.

## WU-06 — Verification and handoff
- [ ] Run unit, integration and E2E tests.
- [ ] Run TypeScript checking and production build.
- [ ] Verify URL/SSRF controls and iframe isolation.
- [ ] Verify IndexedDB persistence and backup/restore.
- [ ] Inspect responsive visual output.
- [ ] Update README, Change, task and progress with actual evidence.
