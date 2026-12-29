# Landing Page — Agent Instructions

## Source of truth
The current product brief, current copy, assets/asset-manifest.json, claims register, and the Napse design documents in docs/design/ are the sources of truth. Napse Foundations provides asset provenance and business context. The explicit current brand tokens in src/styles/tokens.css supersede older Design Kit V1 values below the repository history.

## Brand and visual direction
- Use the official palette: ink #061F18, ink-2 #04130F, ink-3 #0A2C22, green-deep #145C43, green #29A87A, mint #91DDB5, pale #E7F7D4, paper #F3F8F1, white #F5FAF6, with surfaces #EAF3E8 and #E2EEE5.
- Use Manrope for display, Inter for reading and interface, DM Mono for metadata.
- Keep the official transparent lockup and supplied character in their original proportions. Do not reconstruct the logo in CSS.
- The art direction is Cinematic Technology Editorial: composed hero imagery, editorial typography, depth, deliberate alternation of dark and light surfaces, and diagrams only where they clarify engineering.
- Prefer editorial columns, lists, timelines and diagrams over repeated cards or generic icon tiles.
- Keep page-specific compositions within a shared navigation, typography, palette and motion system.

## Commercial truth
- Napse develops and implements agents, automation, integrations/workflows and bespoke systems.
- The client owns business rules, decisions and operation of the business process.
- Napse owns technical engineering; maintenance and evolution are included only when contracted.
- The initial conversation is free; deeper technical diagnosis may have separate scope and conditions.
- Do not invent clients, logos, cases, metrics, testimonials, ratings, certifications, live integrations or a ready-made platform/catalog.
- Do not imply automation is error-free, autonomous without limits or monitored 24/7.
- Label simulated demonstrations and conceptual architecture clearly.

## Motion, accessibility and performance
- Motion has an explicit purpose such as continuity, feedback, explanation or orientation.
- Respect prefers-reduced-motion. Avoid scroll-jacking, heavy parallax, sustained decoration and transitions that block navigation.
- Use semantic landmarks, accessible names, visible keyboard focus, meaningful headings and keyboard-operable controls.
- Responsive validation sizes are 1440x900, 1280x800, 768x1024, 390x844 and 360x800.
- Prioritize the hero image, lazy-load suitable below-fold assets, and avoid unnecessary dependencies.

## Validation
- Run npm run build, npm run typecheck, npm run lint and npm run validate.
- For browser QA, run npm run preview -- --host 127.0.0.1 --port 4174 followed by npm run qa:browser.
- Review every route, viewport and interaction. Record results in docs/design/QA-REPORT.md and images in review/captures/.
- Keep the meta robots directive noindex,nofollow during review. Do not change domains or publish without explicit authorization.
- Do not commit, push or deploy without explicit authorization.

## Source history
The original HTML/CSS/JS V5 files remain for reference. The Vite entry is index.html, and the legacy V5 CSS and script are not bundled by the React app.
