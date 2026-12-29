# Product architecture

**Status:** accepted for the first vertical slice  
**Stack decision:** [ADR-0001 — Local-first workspace stack](./adr/ADR-0001-local-first-workspace-stack.md)

## 1. Product position

Creative Engine is a visual creation workspace for turning company context, source material, references and creative direction into client-specific visual artifacts.

It is not just a URL-to-website generator, a generic page builder, a brand agency workflow or a general-purpose graphics editor.

The product's value is the continuity between understanding the company and its existing identity, collecting and interpreting visual references, defining a deliberate creative direction, establishing a coherent visual system, and producing and iterating on visual artifacts in one workspace.

The product interface has its own Napse identity. Client outputs must use the client's identity and approved creative direction, not inherit Napse's colors, typography or brand motifs.

## 2. Workspace model

A user creates a project for a company or creative task. The project is the working context for sources, briefing, brand profile, direction, design system and output artifacts.

The workspace has five connected surfaces:

### A. Project context

Contains the company and project brief, public source URLs, uploaded materials, goals, audience, constraints and relevant facts. The user may enter through a website URL, supplied assets, references, a creative idea or an existing artifact. Do not force every project through an identical questionnaire.

### B. Reference library

A reusable library shared across projects. References are classified primarily by niche and specialty and secondarily by medium, function and tags.

A reference is stored once and linked to projects by identifier. Linking it to another project must not duplicate the source record.

### C. Creative direction

A project-specific, versioned statement of the visual approach. It records what the result should communicate and how that intent should be expressed.

Direction must remain distinct from the observed brand profile. A company can have a well-established identity that is poorly applied, or an identity that needs a new proposed direction.

### D. Canvas

The visual working surface. It presents pages, mockups, identity boards and other artifacts as editable or inspectable artboards.

The user can move between variants, select an element, inspect its properties, edit supported content or visual tokens, and request changes through the project conversation. The first implementation need not be a full professional vector editor.

### E. Conversation and history

Conversation is attached to the active project. It carries instructions, questions, suggestions and iteration requests. The history records material changes, accepted decisions, artifact versions and review outcomes.

A conversation message is not itself an approved decision or a source of truth. Accepted project state must be represented in project data and artifact versions.

## 3. Logical domain

The first implementation should keep the domain small. These records describe boundaries; they do not require separate services or database tables.

### Project

Stable identifier, project/company name, primary website, niche, specialty, current brief and project status. Links to sources, references, directions and artifacts.

### Source

A source belongs to a project and describes information about the company or its current digital presence. It may be a URL or supplied file and records source type, title, capture/receipt time, extracted content or captured visual when available, provenance and review state.

Project sources are not automatically promoted into the reusable reference library.

### Reference

A reusable visual or experience reference with:
- stable identifier, title and source URL and/or stored visual asset;
- niche and specialty; use Geral for cross-industry references;
- medium/category such as website, landing page, brand system, typography, photography, illustration, mockup, physical application, 3D, motion or editorial;
- functional pattern such as hero, navigation, product presentation, property listing, profile, CTA, signage, stationery or layout;
- tags and notes describing what is useful in the reference;
- origin, known usage/rights status and curation status.

Niche and specialty are the primary browsing dimensions. Category, pattern and tags make references useful across different kinds of work. Avoid a rigid, exhaustive taxonomy at the beginning; values should be extensible from actual use.

A reference can be a URL or an uploaded/captured asset. Storing a URL does not imply that its page or images have been copied. Only authorized local assets should be stored and reused.

### Project-reference link

Connects one reusable reference to a project and can record why it was selected or which part of the direction it supports. The reference remains in the library once; a project link does not create a second copy.

### Brief and brand profile

The brief captures the purpose of the work, business context, audience, desired outcome, content needs and constraints.

The brand profile describes the identity currently observed or supplied: logo, colors, typography, imagery, language and recognizable characteristics.

Observed facts must be distinguished from inferences and hypotheses. The user can correct extracted information.

### Creative direction

A versioned project artifact containing desired impression and brand attributes; audience and communication objective; elements to preserve, improve or avoid; palette and color roles; typography and hierarchy; layout, grid, density and composition; photography, illustration, 3D and graphic language; material/physical application where relevant; motion, interaction and responsive behavior; approved and rejected reference links; explicit constraints and unresolved questions.

A direction can be proposed, under review, accepted, rejected or superseded. Generation must use a specific direction version.

### Design system

A project-specific set of visual tokens and reusable patterns: colors, typography, spacing, radii, grid, component anatomy, variants and states.

It is derived from the accepted direction and must not silently override existing brand assets or approved constraints.

A component can remain project-specific. Only proven, client-neutral patterns should be promoted to the shared component library. Never promote client content, private data, logos or assets without permission and IP review.

### Artifact

A visual output produced or edited in the project, such as an identity board, mockup, landing page, page section, presentation or PDF.

Each artifact version should retain artifact type/name, editable/source representation and rendered preview when applicable, exact brief/direction/design-system versions, source and reference identifiers, origin, creation time and review status.

Artifact states are separate from creative-direction states. Use draft, review, approved or rejected for the initial curation lifecycle. Approval never means published.

## 4. Reference organization

The shared library is logically browsed by:
- Geral;
- Niche, then Specialty;
- search and filters for medium/category, functional pattern and tags.

This is a logical browsing structure. The underlying record uses metadata and stable identifiers rather than depending on physical nested folders.

A project has its own source list and a curated selection of library references. This prevents a client's site URLs from polluting the shared inspiration library while allowing useful references to be reused.

## 5. Production pipeline

1. Intake: receive URLs, assets, context, directions and references.
2. Inventory: identify material, origin, current identity and missing information.
3. Interpretation: prepare or refine the brief and brand profile; keep observations separate from interpretation.
4. Direction: compose a project-specific visual direction using selected references and explicit constraints.
5. Human review: accept, correct or reject the direction.
6. System: define the visual tokens and components needed for the selected artifacts.
7. Creation: produce artboards and deliverables.
8. Iteration: edit the artifact directly or request a bounded change through conversation.
9. Curation: review, compare, approve or reject versions.
10. Export: provide the selected artifacts in their supported formats.

This is the default path, not a mandatory wizard. The user may enter with an existing direction, a single mockup to revise or a specific artifact request. The workspace should determine what context is missing rather than forcing irrelevant stages.

## 6. Interface component boundaries

Workspace components:
- project navigator;
- source and asset manager;
- reference library and reference selector;
- brief and brand-profile editor;
- creative-direction editor;
- project conversation;
- canvas/artboard viewer;
- element inspector and direct-edit controls;
- variant/version history;
- export and review controls.

Creative-output components belong to client artifacts, not to the Creative Engine shell:
- design tokens and type scales;
- grids and layout primitives;
- page sections and interaction patterns;
- mockup scenes and material applications;
- reusable SVG/HTML/CSS compositions.

The same workspace can produce different visual languages for different clients. Do not impose one fixed collection of visual families or one Napse-branded token set on all outputs.

## 7. Provenance, decisions and state

Do not collapse origin, confidence, approval and production state into one status.

For relevant project facts and proposals, distinguish supplied by the client, observed/captured, externally verified, inferred, hypothesized, proposed by an assistant or generation process, and accepted/decided by a human.

For decisions, preserve proposed, unresolved, accepted, rejected and superseded states with the decision actor and relevant project version.

For references, record source and usage/rights status independently from curation status.

For artifacts, preserve draft/review/approved/rejected state and version history. A generated result does not become approved automatically.

## 8. First vertical slice

The first vertical slice is:

1. create a project and add one or more source URLs;
2. inspect a public website locally and review its screenshot and extracted identity signals;
3. store reusable references by niche/specialty and select them for a project;
4. define and accept a creative direction;
5. generate an editable brand/application board and landing-page artifact;
6. preview, edit supported text/tokens, version and export the artifacts.

The first version does not include a professional vector editor, all possible artifact types, multi-agent orchestration, prebuilt kits for every niche, remote collaboration, customer-site publication, hosting/CMS replacement, mandatory paid AI providers, or automatic reuse of client assets.

The first vertical slice is complete only when the full path can be exercised in the running application and its data survives a browser restart in the same browser profile.

## 9. Approved implementation stack

See ADR-0001.

- Application: Next.js App Router, React and TypeScript.
- Project metadata and local assets: IndexedDB; binary files are stored as Blobs.
- Site inspection: Playwright Chromium in a local Node.js route with public-URL validation, DNS pinning for the initial host, same-host-only resource loading, WebSocket blocking, timeouts and size limits. External CDN resources are not loaded in the first version.
- Visual canvas: HTML/DOM and CSS for structured pages; SVG for vector compositions and mockups. Do not add a full graphics editor library in the first slice.
- Artifact preview: isolated iframe using generated HTML; supported editable fields are synchronized back into artifact versions.
- Export: HTML/SVG source, PNG image export and browser-generated PDF/print.
- Generation: deterministic local renderers; no paid LLM or image-generation credits required.

Version baseline:
- Node.js 24.x
- Next.js 16.4.6
- React / React DOM 19.3.1
- TypeScript 5.8.3
- Playwright 1.66.1
- Lucide React 0.468.0

Use exact versions in the initial lockfile. Upgrade only through a deliberate dependency change.

## 10. Local security boundary

The first deployment target is a local application operated by the Napse user. It is not a public URL-fetching service.

The site-inspection route must:
- accept only HTTP/HTTPS URLs without embedded credentials;
- reject loopback, private, link-local, reserved and non-global addresses;
- resolve and validate the initial hostname, pin Chromium to one of its validated public IP addresses, and allow only requests to that same hostname;
- block file, data and other non-web navigation protocols;
- apply strict navigation/idle timeouts, byte and page limits;
- avoid forwarding cookies, authentication headers or local browser profile data;
- return only the captured screenshot and explicitly extracted public-page metadata; external-host resources may be absent from the capture;
- never execute or import code from captured sites into the application origin.

Do not deploy the inspection route publicly without a new security review and stronger network isolation.

## 11. Technology and evolution boundaries

The initial stack is accepted for the first local-first vertical slice. It does not imply that a remote database, authentication, hosting provider, AI provider or production deployment has been selected.

Additional dependencies and services require a concrete feature need, cost/license/maintenance review and a Change scope update where they materially affect runtime, security or persistence.

The implementation should reuse existing Napse engineering patterns where they reduce proven work, but should not inherit a previous tool's campaign model, Napse-specific visual families or client-independent design restrictions without justification.


---

## Arquitetura atual — Creative Studio 2.1

A experiência central é uma criação: a pessoa fornece uma URL, seleciona entregáveis e, opcionalmente, referências visuais. O pipeline de criação permanece simples na interface, enquanto o backend escolhe provedores e mecanismos de contingência.

### Pipeline

- **Research:** /api/inspect captura a página pública com Playwright, extrai texto e sinais visuais e tenta inspecionar até três páginas internas relevantes. Mantém validação HTTP(S), DNS público, pinning do hostname inicial e bloqueio de hosts externos.
- **Context:** a UI envia URL, sinais observados, screenshot e referências selecionadas. Referências de imagem são comprimidas para entrada multimodal. A chamada de LLM inclui a captura principal e até três imagens adicionais, respeitando o limite do provedor selecionado.
- **Creative core:** /api/generate chama o LLM principal configurado e pode tentar, em sequência, até dois fallbacks OpenAI-compatible. Fallbacks sem chave ou modelo são ignorados. Erro HTTP, timeout, resposta truncada ou JSON inválido avança para o próximo provedor.
- **Skills:** Business Researcher, Visual Researcher, Brand Strategist, Art Director, Visual Identity Designer, Web Designer, Mockup Designer, Presentation Designer e Creative Critic. As instruções são compostas automaticamente.
- **Production:** identidade e landing são renderizadas/sanitizadas; mockups usam Cloudflare Workers AI ou um endpoint de imagem OpenAI-compatible. Se a geração de imagem falhar, templates SVG locais criam uma alternativa vetorial explícita. PDF é montado com Playwright.
- **Review:** os artefatos são visualizados na interface, refinados por linguagem natural e salvos no IndexedDB local.

### Contratos de provedores

**LLM principal**
- `CREATIVE_ENGINE_LLM_BASE_URL`
- `CREATIVE_ENGINE_LLM_API_KEY`
- `CREATIVE_ENGINE_LLM_MODEL`
- `CREATIVE_ENGINE_LLM_RESPONSE_FORMAT`

**Fallbacks LLM opcionais**
- `CREATIVE_ENGINE_LLM_FALLBACK_1_BASE_URL`, `_API_KEY`, `_MODEL`, `_RESPONSE_FORMAT`
- `CREATIVE_ENGINE_LLM_FALLBACK_2_BASE_URL`, `_API_KEY`, `_MODEL`, `_RESPONSE_FORMAT`

Todos utilizam `/chat/completions`. O fallback é sequencial e só ocorre em falha; não há chamadas paralelas nem garantia de que um provedor alternativo preserve a mesma qualidade multimodal.

**Imagem**
- Modo Cloudflare: `CREATIVE_ENGINE_IMAGE_PROVIDER=cloudflare`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `CREATIVE_ENGINE_IMAGE_MODEL`, `CREATIVE_ENGINE_IMAGE_STEPS`.
- Modo legado: `CREATIVE_ENGINE_IMAGE_PROVIDER=openai-compatible`, `CREATIVE_ENGINE_IMAGE_BASE_URL`, `CREATIVE_ENGINE_IMAGE_API_KEY`, `CREATIVE_ENGINE_IMAGE_MODEL`.

Cloudflare usa `POST /accounts/{account_id}/ai/run/{model}` e aceita resposta de imagem binária ou Base64. O modo legado utiliza `POST /images/generations` e exige `data[0].b64_json`. Nenhuma chave é enviada ao browser.

### Fallback visual local

A geração de mockups não termina vazia apenas porque a API de imagem atingiu limite ou ficou indisponível. O backend produz uma composição SVG determinística que reutiliza nome, símbolo e paleta da direção visual. Existem cenas locais para cartão, pasta/papelaria e sinalização.

A UI recebe um aviso explicando que a peça é um mockup vetorial local, não uma imagem fotográfica de IA. O download usa a extensão correspondente ao MIME real.

### Limites conhecidos

- Os limites de Gemini, Groq, OpenRouter e Cloudflare variam por modelo, conta e plano. Fallback aumenta resiliência, mas não cria capacidade ilimitada ou gratuita garantida.
- Cloudflare Workers AI Free tem uma franquia diária de Neurons compartilhada pela conta; o número de imagens depende do modelo e dos parâmetros de inferência.
- O app não consulta proativamente a cota dos provedores. Ele reage às falhas e limites devolvidos pelas APIs.
- O Instagram pode exigir login, aplicar rate limits ou entregar uma página de bloqueio. Não há acesso a perfis privados, stories ou conteúdo protegido.
- O crawler segue somente páginas internas do mesmo hostname e bloqueia recursos de hosts externos durante a inspeção. Assets hospedados em CDN externa podem não aparecer no screenshot.
- Os dados ficam no navegador atual, sem sincronização entre dispositivos.
- A landing page é uma proposta estática até que integrações reais sejam desenvolvidas.
- Build, E2E, captura real e validação de provedores precisam ser executados com Node 24 e credenciais configuradas.
