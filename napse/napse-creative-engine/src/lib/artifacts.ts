import type { ArtifactRecord, ProjectRecord } from "./db";

export type ArtifactKind = "identity-board" | "mockups" | "landing-page";
export const ARTIFACT_LABELS: Record<ArtifactKind, string> = {
  "identity-board": "Prancha de identidade",
  mockups: "Aplicações da marca",
  "landing-page": "Landing page"
};
export type ArtifactRenderOptions = {
  edits?: Record<string, string>;
  screenshotDataUrl?: string;
  logoDataUrl?: string;
};

const DEFAULT_PALETTE = ["#102E29", "#2B5B4C", "#D4E3D9", "#F5F2EA"];

function escapeHtml(value: unknown): string {
  return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}
function safeColor(value: string | undefined, fallback: string): string {
  return value && /^#[0-9a-f]{3,8}$/i.test(value.trim()) ? value.trim() : fallback;
}
function safeImage(value: string | undefined): string {
  return value && /^data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/=\r\n]+$/i.test(value) ? value : "";
}
function paletteFor(project: ProjectRecord): string[] {
  const values = (project.brandProfile?.colors ?? []).map((value) => safeColor(value, "")).filter(Boolean);
  return DEFAULT_PALETTE.map((fallback, index) => values[index] ?? fallback);
}
function valueFor(edits: Record<string, string>, key: string, fallback: string): string {
  const value = edits[key];
  return typeof value === "string" && value.trim() ? value.trim().slice(0, 500) : fallback;
}
function styles(palette: string[]): string {
  return `
    :root{--ink:${palette[0]};--forest:${palette[1]};--mist:${palette[2]};--paper:${palette[3]}}
    *{box-sizing:border-box}
    html{background:#e9ece9}
    body{margin:0;color:#1b2925;background:#e9ece9;font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
    h1,h2,h3,p{margin-top:0}
    .sheet{width:min(1440px,100% - 40px);margin:28px auto;background:var(--paper);overflow:hidden;box-shadow:0 24px 80px rgba(20,36,30,.12)}
    .micro{font-size:10px;letter-spacing:.16em;text-transform:uppercase;font-weight:700}
    .muted{color:#6b7771}
    [data-edit-key]{outline:1px dashed transparent;outline-offset:4px}
    body.editing [data-edit-key]{cursor:text;outline-color:rgba(37,102,78,.5);border-radius:3px}
    body.editing [data-edit-key]:focus{outline:2px solid #25704f;background:rgba(255,255,255,.5)}
    .edit-hint{display:none;position:fixed;right:18px;bottom:18px;padding:10px 14px;border-radius:30px;background:#122d25;color:#f2f7f3;font-size:11px;box-shadow:0 8px 30px #11251c33}
    body.editing .edit-hint{display:block}
    @media(max-width:700px){.sheet{width:100%;margin:0;box-shadow:none}}
  `;
}
function bridgeScript(): string {
  return `<script>
    (() => {
      window.addEventListener("message", (event) => {
        if (event.data && event.data.type === "CE_SET_EDIT_MODE") {
          document.body.classList.toggle("editing", Boolean(event.data.enabled));
          document.querySelectorAll("[data-edit-key]").forEach((element) => {
            element.setAttribute("contenteditable", event.data.enabled ? "true" : "false");
            element.setAttribute("spellcheck", "true");
          });
        }
      });
      document.addEventListener("focusout", (event) => {
        const element = event.target && event.target.closest ? event.target.closest("[data-edit-key]") : null;
        if (!element) return;
        parent.postMessage({type:"CE_TEXT_EDIT",key:element.getAttribute("data-edit-key"),value:(element.textContent||"").slice(0,500)},"*");
      });
    })();
  </script>`;
}
function documentHtml(title: string, palette: string[], body: string): string {
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light">
<title>${escapeHtml(title)}</title><style>${styles(palette)}</style></head>
<body>${body}<div class="edit-hint">Modo de edição · selecione um texto</div>${bridgeScript()}</body></html>`;
}

function renderIdentityBoard(project: ProjectRecord, options: ArtifactRenderOptions, palette: string[]): string {
  const edits = options.edits ?? {};
  const name = valueFor(edits, "brandName", project.name);
  const perception = valueFor(edits, "perception", project.creativeDirection?.desiredPerception || "Uma presença clara, distinta e memorável.");
  const logo = safeImage(options.logoDataUrl);
  const screenshot = safeImage(options.screenshotDataUrl);
  const colors = palette.map((color, index) => `<div class="swatch"><span style="background:${color}"></span><strong>${color}</strong><small>COLOR ${String(index+1).padStart(2,"0")}</small></div>`).join("");

  return documentHtml("Prancha de identidade — " + name, palette, `
    <main class="sheet" style="padding:clamp(28px,6vw,84px)">
      <header style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #d7ded8;padding-bottom:22px"><span class="micro">Creative direction / 01</span><span class="micro muted">Brand study</span></header>
      <section style="padding:clamp(64px,12vw,150px) 0 76px;display:grid;grid-template-columns:1.1fr .9fr;gap:50px;align-items:center">
        <div><p class="micro muted">IDENTIDADE EM ESTUDO</p><h1 data-edit-key="brandName" style="font-size:clamp(48px,9vw,124px);line-height:.92;letter-spacing:-.075em;font-weight:650;margin:20px 0 30px;color:${palette[0]}">${escapeHtml(name)}</h1>
        <p data-edit-key="perception" style="max-width:470px;font-family:Georgia,serif;font-size:clamp(22px,3vw,34px);line-height:1.28;color:#48564f">${escapeHtml(perception)}</p></div>
        <div style="min-height:320px;background:linear-gradient(145deg,${palette[0]},${palette[1]});display:grid;place-items:center;position:relative;overflow:hidden;padding:28px">
          <div style="position:absolute;width:340px;height:340px;border:1px solid #ffffff44;border-radius:50%;right:-80px;top:-110px"></div>
          ${logo ? `<img src="${logo}" alt="Logotipo da marca" style="max-width:78%;max-height:170px;object-fit:contain;position:relative">` : `<strong style="font-size:clamp(28px,5vw,54px);letter-spacing:-.06em;color:${palette[3]};position:relative">${escapeHtml(name)}</strong>`}
        </div>
      </section>
      <section style="border-top:1px solid #d7ded8;padding-top:28px"><div style="display:flex;justify-content:space-between;align-items:end;margin-bottom:22px"><div><p class="micro muted">01 / Color system</p><h2 style="font-size:30px;letter-spacing:-.05em;margin:8px 0 0">Paleta de trabalho</h2></div><span class="micro muted">Editable tokens</span></div>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">${colors}</div></section>
      <section style="padding-top:54px;display:grid;grid-template-columns:1fr 1fr;gap:30px"><div><p class="micro muted">02 / Typography</p><div style="font-size:42px;letter-spacing:-.06em;color:${palette[0]};margin:12px 0">Aa Bb Cc</div><p class="muted" style="font-size:13px">Display / headline<br>Body / interface</p></div>
        <div><p class="micro muted">03 / Visual direction</p><p style="font-family:Georgia,serif;font-size:23px;line-height:1.35;color:${palette[0]}">${escapeHtml(project.creativeDirection?.visualNotes || project.creativeDirection?.desiredPerception || "A direção visual será refinada a partir das referências selecionadas.")}</p></div></section>
      ${screenshot ? `<section style="padding-top:50px"><p class="micro muted">Source / current digital presence</p><img src="${screenshot}" alt="Captura do site de origem" style="display:block;width:100%;margin-top:12px;border:1px solid #d7ded8"></section>` : ""}
      <footer style="display:flex;justify-content:space-between;border-top:1px solid #d7ded8;padding-top:18px;margin-top:70px" class="micro muted"><span>${escapeHtml(name)}</span><span>CREATIVE ENGINE · CONCEPT</span></footer>
    </main>`);
}

function renderMockups(project: ProjectRecord, options: ArtifactRenderOptions, palette: string[]): string {
  const edits = options.edits ?? {};
  const name = valueFor(edits, "mockupBrand", project.name);
  const phrase = valueFor(edits, "mockupPhrase", project.creativeDirection?.desiredPerception || "A marca em cada ponto de contato.");
  return documentHtml("Aplicações da marca — " + name, palette, `
    <main class="sheet" style="padding:clamp(24px,5vw,72px)">
      <header style="display:flex;justify-content:space-between;border-bottom:1px solid #d7ded8;padding-bottom:20px"><span class="micro">Brand applications / 02</span><span class="micro muted">Concept set</span></header>
      <section style="padding:64px 0 54px;max-width:760px"><p class="micro muted">IDENTIDADE EM CONTEXTO</p><h1 data-edit-key="mockupBrand" style="font-size:clamp(48px,8vw,98px);letter-spacing:-.075em;line-height:.9;margin:18px 0 24px;color:${palette[0]}">${escapeHtml(name)}</h1><p data-edit-key="mockupPhrase" style="font:26px/1.3 Georgia,serif;color:#68746d">${escapeHtml(phrase)}</p></section>
      <section style="display:grid;grid-template-columns:1fr 1fr;gap:18px">
        <article style="background:${palette[0]};aspect-ratio:1.45;display:flex;flex-direction:column;justify-content:space-between;padding:26px;color:${palette[3]};box-shadow:0 18px 40px #14231c1c"><span class="micro" style="opacity:.7">BUSINESS CARD / FRONT</span><strong style="font-size:clamp(22px,3vw,42px);letter-spacing:-.06em">${escapeHtml(name)}</strong><span class="micro" style="opacity:.7">NAME · ROLE · CONTACT</span></article>
        <article style="background:${palette[2]};aspect-ratio:1.45;display:flex;flex-direction:column;justify-content:space-between;padding:26px;color:${palette[0]};box-shadow:0 18px 40px #14231c12"><span class="micro">BUSINESS CARD / BACK</span><div style="border-top:1px solid ${palette[1]};padding-top:14px;font:22px/1.3 Georgia,serif">${escapeHtml(name)}</div><span class="micro">WEBSITE · SOCIAL · ADDRESS</span></article>
        <article style="grid-column:1/-1;background:linear-gradient(120deg,${palette[0]},${palette[1]});min-height:240px;padding:30px;display:flex;align-items:end;justify-content:space-between;color:${palette[3]};overflow:hidden;position:relative"><div style="position:absolute;width:340px;height:340px;border:1px solid #ffffff33;border-radius:50%;right:10%;top:-220px;box-shadow:0 0 0 42px #ffffff08,0 0 0 84px #ffffff06"></div><span class="micro" style="position:relative">SIGNAGE / ENVIRONMENT</span><strong style="font-size:clamp(26px,4vw,54px);letter-spacing:-.06em;position:relative">${escapeHtml(name)}</strong></article>
        <article style="background:#fff;aspect-ratio:1.35;padding:28px;display:flex;flex-direction:column;justify-content:space-between;border:1px solid #dfe5df"><div style="display:flex;justify-content:space-between"><span class="micro muted">LETTERHEAD</span><span style="width:28px;height:28px;background:${palette[1]};border-radius:50%"></span></div><strong style="font-size:28px;color:${palette[0]};letter-spacing:-.06em">${escapeHtml(name)}</strong><span class="micro muted">STATIONERY / PRINT</span></article>
        <article style="background:${palette[3]};aspect-ratio:1.35;padding:18px;display:flex;flex-direction:column;justify-content:space-between;border:1px solid #dfe5df"><div style="background:${palette[0]};padding:15px;color:${palette[3]};height:100%;display:flex;flex-direction:column;justify-content:space-between"><span class="micro">SOCIAL TEMPLATE</span><strong style="font:clamp(22px,3vw,34px)/1.05 Georgia,serif">${escapeHtml(name)}</strong><span class="micro" style="opacity:.7">01 / BRAND STORY</span></div></article>
      </section>
      <footer class="micro muted" style="display:flex;justify-content:space-between;border-top:1px solid #d7ded8;padding-top:18px;margin-top:54px"><span>${escapeHtml(name)}</span><span>CONCEPT MOCKUPS · NOT PRODUCTION ASSETS</span></footer>
    </main>`);
}

function renderLandingPage(project: ProjectRecord, options: ArtifactRenderOptions, palette: string[]): string {
  const edits = options.edits ?? {};
  const name = valueFor(edits, "landingBrand", project.name);
  const headline = valueFor(edits, "heroTitle", project.creativeDirection?.desiredPerception || "Uma experiência à altura da sua marca.");
  const paragraph = valueFor(edits, "heroText", project.brief?.objective || project.brief?.offer || "Uma apresentação clara, cuidadosa e construída para aproximar sua empresa das pessoas certas.");
  const cta = valueFor(edits, "heroCta", "Fale com nossa equipe");
  const offer = project.brief?.offer || "";
  const accent = palette[2];

  return documentHtml("Landing page — " + name, palette, `
    <main style="background:#fff;min-height:100vh">
      <header style="height:76px;padding:0 clamp(22px,6vw,82px);display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #e8ece8">
        <strong data-edit-key="landingBrand" style="font-size:20px;letter-spacing:-.06em;color:${palette[0]}">${escapeHtml(name)}</strong>
        <nav style="display:flex;gap:26px;font-size:12px;color:#68746d"><span>Sobre</span><span>Serviços</span><span>Contato</span></nav><span style="font-size:12px;border-bottom:1px solid ${palette[1]};padding-bottom:5px;color:${palette[0]}">Conheça</span>
      </header>
      <section style="padding:clamp(70px,11vw,150px) clamp(22px,9vw,130px);background:${palette[0]};color:${palette[3]};position:relative;overflow:hidden;min-height:590px;display:flex;align-items:center">
        <div style="position:absolute;width:650px;height:650px;border-radius:50%;border:1px solid #ffffff2a;right:-120px;top:-150px;box-shadow:0 0 0 70px #ffffff08,0 0 0 140px #ffffff06"></div>
        <div style="max-width:760px;position:relative"><p class="micro" style="color:${accent}">${escapeHtml(project.niche || "BRAND EXPERIENCE")} / ${escapeHtml(project.specialty || "DIGITAL PRESENCE")}</p>
          <h1 data-edit-key="heroTitle" style="font:500 clamp(48px,7vw,92px)/.99 Georgia,serif;letter-spacing:-.055em;margin:24px 0 26px">${escapeHtml(headline)}</h1>
          <p data-edit-key="heroText" style="max-width:550px;color:#d8e3dc;font-size:16px;line-height:1.8">${escapeHtml(paragraph)}</p>
          <button data-edit-key="heroCta" style="background:${accent};border:0;color:${palette[0]};padding:16px 22px;margin-top:28px;font-size:12px;font-weight:700">${escapeHtml(cta)} ↗</button>
        </div>
      </section>
      ${offer ? `<section style="padding:88px clamp(22px,9vw,130px);display:grid;grid-template-columns:.7fr 1.3fr;gap:50px;align-items:start"><div><p class="micro muted">O QUE FAZEMOS</p><h2 style="font:40px/1.05 Georgia,serif;color:${palette[0]}">Uma proposta clara.</h2></div><p style="font-size:18px;line-height:1.7;color:#57645d" data-edit-key="offer">${escapeHtml(offer)}</p></section>` : ""}
      <section style="padding:52px clamp(22px,9vw,130px) 80px;background:${palette[3]}"><p class="micro muted">UMA MARCA, VÁRIOS PONTOS DE CONTATO</p>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:25px">
          <div style="background:#fff;padding:24px;min-height:150px"><span class="micro muted">01</span><h3 style="font:25px Georgia,serif;color:${palette[0]};margin-top:40px">Clareza</h3></div>
          <div style="background:${palette[2]};padding:24px;min-height:150px"><span class="micro muted">02</span><h3 style="font:25px Georgia,serif;color:${palette[0]};margin-top:40px">Consistência</h3></div>
          <div style="background:${palette[1]};padding:24px;min-height:150px;color:#fff"><span class="micro" style="opacity:.7">03</span><h3 style="font:25px Georgia,serif;margin-top:40px">Presença</h3></div>
        </div>
      </section>
      <footer style="background:${palette[0]};color:${palette[3]};padding:30px clamp(22px,9vw,130px);display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap"><strong>${escapeHtml(name)}</strong><span class="micro" style="opacity:.65">CONCEPT PAGE · CREATIVE ENGINE</span></footer>
    </main>`);
}

export function generateArtifactHtml(kind: ArtifactKind, project: ProjectRecord, options: ArtifactRenderOptions = {}): string {
  const palette = paletteFor(project);
  if (kind === "identity-board") return renderIdentityBoard(project, options, palette);
  if (kind === "mockups") return renderMockups(project, options, palette);
  return renderLandingPage(project, options, palette);
}

export function createArtifactRecord(
  project: ProjectRecord,
  kind: ArtifactKind,
  html: string,
  referenceIds: string[],
  edits: Record<string, string> = {}
): EditableArtifact {
  const now = new Date().toISOString();
  const id = globalThis.crypto?.randomUUID?.() ?? "artifact-" + Date.now().toString(36);
  return {
    id,
    versionGroupId: id,
    projectId: project.id,
    type: kind,
    title: ARTIFACT_LABELS[kind],
    html,
    briefVersion: 1,
    directionVersion: project.creativeDirection?.version ?? 1,
    designSystemVersion: 1,
    referenceIds: [...new Set(referenceIds)],
    revision: 1,
    status: "draft",
    origin: "deterministic-renderer",
    createdAt: now,
    edits
  };
}
