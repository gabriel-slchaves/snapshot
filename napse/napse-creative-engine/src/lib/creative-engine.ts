type BrandDirection = Record<string, unknown>;

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}
function escapeHtml(value: unknown): string {
  return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}
function safeHex(value: unknown, fallback: string): string {
  const candidate = text(value);
  return /^#[0-9a-f]{6}$/i.test(candidate) ? candidate : fallback;
}

export function sanitizeLandingHtml(input: unknown): string {
  let html = typeof input === "string" ? input.trim() : "";
  if (!html) throw new Error("A LLM não retornou o HTML da landing page.");
  const fence = new RegExp(String.fromCharCode(96) + "{3}(?:html)?", "gi");
  html = html.replace(fence, "");
  html = html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, "");
  html = html.replace(/<(?:iframe|object|embed|base)\b[^>]*>[\s\S]*?<\/(?:iframe|object|embed)\s*>/gi, "");
  html = html.replace(/<(?:iframe|object|embed|base)\b[^>]*\/?>/gi, "");
  html = html.replace(/<meta\s+http-equiv\s*=\s*["']?refresh[^>]*>/gi, "");
  html = html.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  html = html.replace(/\s+srcdoc\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  html = html.replace(/\s+contenteditable(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?/gi, "");
  html = html.replace(/\s+(?:href|src)\s*=\s*(["'])\s*(?:javascript:|data:text\/html|file:)[\s\S]*?\1/gi, "");
  if (!/<html[\s>]/i.test(html)) {
    html = "<!doctype html><html lang=\"pt-BR\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"></head><body>" + html + "</body></html>";
  }
  if (!/<meta\s+name=["']viewport["']/i.test(html)) {
    html = html.replace(/<head([^>]*)>/i, "<head$1><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">");
  }
  return html.slice(0, 1_500_000);
}


function sanitizeLogoSvg(value: unknown): string {
  let svg = typeof value === "string" ? value.trim() : "";
  if (!svg || svg.length > 12000) return "";
  svg = svg.replace(/<\?xml[^>]*\?>/gi, "").replace(/<!--[\s\S]*?-->/g, "");
  const allowedTags = new Set(["svg", "g", "path", "rect", "circle", "ellipse", "line", "polyline", "polygon"]);
  const allowedAttributes = new Set([
    "xmlns", "viewBox", "width", "height", "fill", "stroke", "stroke-width", "stroke-linecap",
    "stroke-linejoin", "d", "x", "y", "cx", "cy", "r", "rx", "ry", "x1", "y1", "x2", "y2",
    "points", "transform", "opacity", "fill-rule", "clip-rule"
  ]);
  const safeValue = (name: string, raw: string): string => {
    const candidate = raw.trim();
    if (name === "xmlns") return candidate === "http://www.w3.org/2000/svg" ? candidate : "";
    if (name === "viewBox") return /^[\d.\s+-]{1,80}$/.test(candidate) ? candidate : "";
    if (name === "fill" || name === "stroke") return /^(?:none|currentColor|#[0-9a-f]{3,8}|black|white|transparent)$/i.test(candidate) ? candidate : "";
    if (name === "d" || name === "points") return /^[\d.,\s\-+a-zA-Z]{1,4000}$/.test(candidate) ? candidate : "";
    if (name === "transform") return /^[\d.,()\s\-+a-zA-Z]{1,300}$/.test(candidate) ? candidate : "";
    if (name === "stroke-linecap") return /^(butt|round|square)$/.test(candidate) ? candidate : "";
    if (name === "stroke-linejoin") return /^(miter|round|bevel)$/.test(candidate) ? candidate : "";
    if (name === "fill-rule" || name === "clip-rule") return /^(nonzero|evenodd)$/.test(candidate) ? candidate : "";
    if (name === "opacity") return /^(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(candidate) ? candidate : "";
    if (name === "stroke-width") return /^\d{1,3}(?:\.\d{1,2})?$/.test(candidate) ? candidate : "";
    if (["width", "height", "x", "y", "cx", "cy", "r", "rx", "ry", "x1", "y1", "x2", "y2"].includes(name)) {
      return /^-?\d{1,4}(?:\.\d{1,3})?$/.test(candidate) ? candidate : "";
    }
    return "";
  };
  svg = svg.replace(/<\/?([a-zA-Z][\w:-]*)\b([^>]*)>/g, (full, rawTag: string, rawAttributes: string) => {
    const tag = rawTag.toLowerCase();
    if (!allowedTags.has(tag)) return "";
    if (full.startsWith("</")) return "</" + tag + ">";
    const attributes: string[] = [];
    rawAttributes.replace(/([:\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>]+))/g, (_match, rawName: string, doubleValue: string, singleValue: string, bareValue: string) => {
      const name = rawName;
      if (!allowedAttributes.has(name)) return "";
      const candidate = safeValue(name, doubleValue ?? singleValue ?? bareValue ?? "");
      if (candidate) attributes.push(name + "=\"" + escapeHtml(candidate) + "\"");
      return "";
    });
    const selfClosing = full.endsWith("/>");
    return "<" + tag + (attributes.length ? " " + attributes.join(" ") : "") + (selfClosing ? "/" : "") + ">";
  });
  if (!/<svg\b/i.test(svg)) return "";
  if (!/xmlns=/.test(svg)) svg = svg.replace(/<svg\b/, "<svg xmlns=\"http://www.w3.org/2000/svg\"");
  if (!/viewBox=/.test(svg)) svg = svg.replace(/<svg\b/, "<svg viewBox=\"0 0 256 256\"");
  return svg;
}

export function buildIdentityHtml(companyName: string, direction: BrandDirection): string {
  const paletteInput = Array.isArray(direction.palette) ? direction.palette : [];
  const defaults = [
    { name: "Ink", hex: "#17241F", role: "Base institucional" },
    { name: "Forest", hex: "#3D6251", role: "Cor de apoio" },
    { name: "Clay", hex: "#C47D58", role: "Acento" },
    { name: "Mist", hex: "#E7E9DF", role: "Superfície" }
  ];
  const paletteSource = paletteInput.length >= 4 ? paletteInput.slice(0, 5) : defaults;
  const palette = paletteSource.map((raw, index) => {
    const fallback = defaults[index] ?? defaults[0];
    const item = (raw ?? {}) as Record<string, unknown>;
    return {
      name: text(item.name, fallback.name),
      hex: safeHex(item.hex ?? item.color, fallback.hex),
      role: text(item.role, fallback.role),
      relationship: text(item.relationship, "refined"),
      derivedFrom: text(item.derivedFrom, "")
    };
  });
  const idea = text(direction.idea ?? direction.concept, "Uma identidade criada a partir do contexto real da empresa.");
  const personality = Array.isArray(direction.personality) ? direction.personality.map((item) => text(item)).filter(Boolean).slice(0, 5) : [];
  const typography = direction.typography as Record<string, unknown> | undefined;
  const displayFontName = text(typography?.display, "DM Serif Display");
  const bodyFontName = text(typography?.body, "DM Sans");
  const displayFont = escapeHtml(displayFontName);
  const bodyFont = escapeHtml(bodyFontName);
  const displayFontCss = displayFontName.replace(/[^a-zA-Z0-9 ,.'-]/g, "");
  const bodyFontCss = bodyFontName.replace(/[^a-zA-Z0-9 ,.'-]/g, "");
  const symbol = text(direction.symbolDescription, "Um símbolo proprietário construído a partir da ideia central da marca.");
  const brandDNA = (direction.brandDNA ?? {}) as Record<string, unknown>;
  const preservationPlan = (direction.preservationPlan ?? {}) as Record<string, unknown>;
  const dnaRows = [
    ["Âncoras do DNA original", Array.isArray(brandDNA.anchorCues) ? brandDNA.anchorCues.join(" · ") : ""],
    ["Redesign do logo", text(brandDNA.logoEvolution ?? preservationPlan.logo)],
    ["Evolução cromática", text(brandDNA.colorEvolution ?? preservationPlan.palette)],
    ["Evolução tipográfica", text(brandDNA.typographyEvolution ?? preservationPlan.typography)],
    ["Evolução do sistema", text(brandDNA.visualSystemEvolution ?? preservationPlan.recognizableAssets)]
  ].filter((item) => text(item[1])).map((item) =>
    "<article><strong>" + escapeHtml(item[0]) + "</strong><p>" + escapeHtml(text(item[1])) + "</p></article>"
  ).join("");
  const evolutionMarkup = dnaRows
    ? "<section class=\"section evolution-section\"><div class=\"kicker\">01 / DNA e redesign</div><h2>O que permanece. O que evolui.</h2><div class=\"evolution-grid\">" + dnaRows + "</div><p class=\"evolution-rationale\">" + escapeHtml(text(preservationPlan.evolutionRationale)) + "</p></section>"
    : "";
  const logoSvg = sanitizeLogoSvg(direction.logoSvg);
  const logoMarkup = logoSvg || "<div class=\"symbol-mark\">" + escapeHtml(companyName.trim().slice(0, 1).toUpperCase()) + "</div>";
  const relationshipLabels: Record<string, string> = {
    preserved: "Preservada",
    refined: "Refinada",
    complementary: "Complementar",
    neutral: "Neutra"
  };
  const relationshipLabel = (value: string) => relationshipLabels[value] ?? "Refinada";
  const cards = palette.map((item, index) =>
    "<article class=\"swatch\"><div class=\"swatch-color\" style=\"background:" + item.hex + "\"></div><div class=\"swatch-meta\"><strong>" + escapeHtml(item.name) + "</strong><span>" + item.hex + "</span><small>" + escapeHtml(item.role) + "</small><small class=\"swatch-lineage\">" + escapeHtml(relationshipLabel(item.relationship) + (item.derivedFrom ? " · derivada de " + item.derivedFrom : "")) + "</small></div><b>0" + (index + 1) + "</b></article>"
  ).join("");
  return "<!doctype html><html lang=\"pt-BR\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Identidade visual — " + escapeHtml(companyName) + "</title><style>" +
    "*{box-sizing:border-box}body{margin:0;background:#e9e9e3;color:#17241f;font-family:Arial,sans-serif}.sheet{max-width:1440px;margin:28px auto;background:#f8f8f3;padding:clamp(28px,6vw,82px);box-shadow:0 25px 90px #17241f18}.top{display:flex;justify-content:space-between;border-bottom:1px solid #d9ddd5;padding-bottom:18px;font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:#66766d}.hero{display:grid;grid-template-columns:1.1fr .9fr;gap:42px;align-items:center;padding:90px 0}.kicker{font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:#718077}.wordmark{font-family:" + displayFontCss + ",Georgia,serif;font-size:clamp(50px,9vw,126px);font-weight:700;letter-spacing:-.09em;line-height:.88;margin:24px 0;color:" + palette[0].hex + "}.idea{font-family:" + displayFontCss + ",Georgia,serif;font-size:clamp(22px,3vw,36px);line-height:1.3;max-width:600px}.symbol{aspect-ratio:1.2;background:" + palette[0].hex + ";color:" + palette[3].hex + ";display:flex;flex-direction:column;justify-content:space-between;padding:32px;position:relative;overflow:hidden}.symbol:before{content:\"\";position:absolute;width:70%;aspect-ratio:1;border:1px solid #ffffff66;border-radius:50%;right:-13%;top:-24%}.symbol>svg{width:min(72%,220px);height:auto;max-height:170px;position:relative}.symbol-mark{width:90px;height:90px;border:1px solid #ffffff88;border-radius:28px;display:grid;place-items:center;font:700 38px Georgia,serif;position:relative}.symbol small{font-size:9px;letter-spacing:.18em;max-width:220px;line-height:1.5;position:relative}.section{border-top:1px solid #d9ddd5;padding:35px 0}.section h2{font:32px Georgia,serif;margin:8px 0 25px}.palette{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px}.swatch{background:#fff;border:1px solid #e4e7e0}.swatch-color{height:128px}.swatch-meta{padding:12px;display:grid;gap:4px}.swatch-meta span,.swatch-meta small{font-size:10px;color:#738077}.swatch>b{display:block;padding:0 12px 12px;font:10px monospace;color:#9aa39c}.evolution-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.evolution-grid article{background:#fff;border:1px solid #e4e7e0;padding:16px}.evolution-grid strong{font-size:11px}.evolution-grid p,.evolution-rationale{font-size:12px;line-height:1.6;color:#65746b}.evolution-rationale{margin-top:15px}.lower{display:grid;grid-template-columns:1fr 1fr;gap:32px}.type-sample{font-size:clamp(32px,5vw,60px);letter-spacing:-.06em;margin:10px 0}.pill{display:inline-block;border:1px solid #c9d0c8;padding:7px 10px;border-radius:30px;font-size:10px;margin:4px 4px 0 0}.footer{display:flex;justify-content:space-between;border-top:1px solid #d9ddd5;padding-top:18px;margin-top:54px;font-size:9px;letter-spacing:.15em;color:#768279}@media(max-width:760px){.sheet{margin:0;padding:24px}.hero,.lower{grid-template-columns:1fr}.hero{padding:48px 0}.palette{grid-template-columns:repeat(2,1fr)}.swatch-color{height:82px}}</style></head><body><main class=\"sheet\"><header class=\"top\"><span>Brand redesign / master identity</span><span>REDESIGN</span></header><section class=\"hero\"><div><div class=\"kicker\">Identidade proposta</div><h1 class=\"wordmark\">" + escapeHtml(companyName) + "</h1><p class=\"idea\">" + escapeHtml(idea) + "</p></div><div class=\"symbol\">" + logoMarkup + "<small>" + escapeHtml(symbol) + "</small></div></section>" + evolutionMarkup + "<section class=\"section\"><div class=\"kicker\">02 / Sistema cromático</div><h2>Uma paleta com função.</h2><div class=\"palette\">" + cards + "</div></section><section class=\"section lower\"><div><div class=\"kicker\">03 / Tipografia</div><div class=\"type-sample\" style=\"font-family:" + displayFontCss + ",Georgia,serif\">" + displayFont + "</div><p>Tipografia de expressão para títulos e mensagens centrais.</p><div class=\"type-sample\" style=\"font-family:" + bodyFontCss + ",Arial,sans-serif;font-size:38px\">" + bodyFont + "</div><p>Tipografia de leitura para textos, navegação e interface.</p></div><div><div class=\"kicker\">04 / Linguagem visual</div><h2>Personalidade e expressão.</h2><div>" + personality.map((item) => "<span class=\"pill\">" + escapeHtml(item) + "</span>").join("") + "</div><p style=\"font-family:Georgia,serif;font-size:22px;line-height:1.45;margin-top:25px\">" + escapeHtml(text(direction.imageryDirection ?? direction.visualLanguage, "Fotografia, textura e composição devem reforçar a ideia central, sem competir com o conteúdo.")) + "</p></div></section><div class=\"footer\"><span>" + escapeHtml(companyName) + "</span><span>REDESIGN DE IDENTIDADE · PROPOSTA</span></div></main></body></html>";
}


function escapeXml(value: unknown): string {
  return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}

function safeLogoInner(value: unknown): string {
  const safe = sanitizeLogoSvg(value);
  if (!safe) return '<path d="M128 24 220 76v104l-92 52-92-52V76z" fill="none" stroke="#ffffff" stroke-width="12"/><path d="M128 70v116M70 128h116" stroke="#ffffff" stroke-width="10"/>';
  return safe.replace(/<svg\b[^>]*>/i, "").replace(/<\/svg>\s*$/i, "");
}

export function buildFallbackMockupSvg(input: {
  companyName: string;
  title: string;
  brandDirection: BrandDirection;
}): string {
  const palette = Array.isArray(input.brandDirection.palette) ? input.brandDirection.palette : [];
  const ink = safeHex((palette[0] as Record<string, unknown> | undefined)?.hex, "#172B40");
  const accent = safeHex((palette[1] as Record<string, unknown> | undefined)?.hex, "#A52A50");
  const paper = safeHex((palette[2] as Record<string, unknown> | undefined)?.hex, "#F4F0E8");
  const sand = safeHex((palette[3] as Record<string, unknown> | undefined)?.hex, "#DDD5C8");
  const name = escapeXml(input.companyName.slice(0, 48));
  const title = escapeXml(input.title.slice(0, 70));
  const businessDescriptor = escapeXml(text(input.brandDirection.positioning ?? input.brandDirection.idea, "IDENTIDADE DA EMPRESA").slice(0, 70));
  const logo = safeLogoInner(input.brandDirection.logoSvg);
  const label = /placa|fachada|sinaliza|outdoor|billboard/i.test(input.title) ? "signage"
    : /garrafa|bottle|caneca|copo|mug/i.test(input.title) ? "product"
    : /tote|sacola|bolsa/i.test(input.title) ? "tote"
    : /pasta|caderno|vistoria|papelaria|folder|livro|book|catalog|catálogo/i.test(input.title) ? "folder"
    : /landing|desktop|web|site|tela|interface|página|pagina|social|rede/i.test(input.title) ? "screen"
    : "card";
  const logoBlock = (x: number, y: number, size: number, color = "#ffffff") =>
    '<svg x="' + x + '" y="' + y + '" width="' + size + '" height="' + size + '" viewBox="0 0 256 256" fill="' + color + '">' + logo + "</svg>";
  let scene = "";
  if (label === "signage") {
    scene =
      '<rect x="0" y="0" width="1200" height="900" fill="#d8d4cc"/>' +
      '<path d="M0 650H1200V900H0z" fill="#b8b2a8"/><path d="M0 0H1200V165H0z" fill="#e8e5df"/>' +
      '<g opacity=".2" stroke="#79766f" stroke-width="2"><path d="M0 180H1200M0 215H1200M0 250H1200M0 285H1200M0 320H1200M0 355H1200M0 390H1200M0 425H1200M0 460H1200M0 495H1200M0 530H1200M0 565H1200M0 600H1200"/></g>' +
      '<rect x="118" y="230" width="964" height="440" rx="8" fill="' + ink + '" filter="url(#shadow)"/>' +
      '<rect x="118" y="230" width="18" height="440" fill="' + accent + '"/>' +
      logoBlock(218, 348, 190) +
      '<text x="458" y="420" fill="' + paper + '" font-family="Georgia,serif" font-size="66" letter-spacing="-2">' + name + '</text>' +
      '<text x="462" y="472" fill="' + paper + '" opacity=".76" font-family="Arial,sans-serif" font-size="20" letter-spacing="5">' + businessDescriptor + '</text>' +
      '<path d="M462 520H930" stroke="' + accent + '" stroke-width="4"/>' +
      '<text x="462" y="570" fill="' + paper + '" opacity=".7" font-family="Arial,sans-serif" font-size="17" letter-spacing="3">' + title.toUpperCase() + '</text>';
  } else if (label === "folder") {
    scene =
      '<rect x="0" y="0" width="1200" height="900" fill="' + sand + '"/>' +
      '<circle cx="1030" cy="130" r="260" fill="' + paper + '" opacity=".65"/>' +
      '<rect x="220" y="160" width="760" height="610" rx="12" fill="' + paper + '" transform="rotate(5 600 465)" filter="url(#shadow)"/>' +
      '<rect x="270" y="130" width="760" height="610" rx="10" fill="' + ink + '" transform="rotate(-4 650 435)" filter="url(#shadow)"/>' +
      '<path d="M302 150 345 147 302 726 260 729z" fill="' + accent + '" transform="rotate(-4 650 435)"/>' +
      logoBlock(380, 280, 180) +
      '<text x="600" y="390" fill="' + paper + '" font-family="Georgia,serif" font-size="58" letter-spacing="-2">' + name + '</text>' +
      '<text x="604" y="438" fill="' + paper + '" opacity=".7" font-family="Arial,sans-serif" font-size="18" letter-spacing="4">' + businessDescriptor + '</text>' +
      '<path d="M604 490H870" stroke="' + accent + '" stroke-width="4"/>' +
      '<text x="604" y="540" fill="' + paper + '" opacity=".72" font-family="Arial,sans-serif" font-size="16" letter-spacing="3">' + title.toUpperCase() + '</text>';
  } else if (label === "product") {
    scene =
      '<rect x="0" y="0" width="1200" height="900" fill="' + sand + '"/>' +
      '<ellipse cx="600" cy="730" rx="250" ry="34" fill="#000000" opacity=".12"/>' +
      '<path d="M505 180Q505 150 540 150H660Q695 150 695 180V235L735 285V690Q735 735 690 735H510Q465 735 465 690V285L505 235z" fill="' + ink + '" stroke="' + paper + '" stroke-width="9" filter="url(#shadow)"/>' +
      '<rect x="520" y="120" width="160" height="54" rx="12" fill="' + accent + '"/>' +
      logoBlock(535, 360, 130) +
      '<text x="600" y="535" text-anchor="middle" fill="' + paper + '" font-family="Georgia,serif" font-size="40">' + name + '</text>' +
      '<path d="M525 575H675" stroke="' + accent + '" stroke-width="5"/>' +
      '<text x="600" y="615" text-anchor="middle" fill="' + paper + '" opacity=".75" font-family="Arial,sans-serif" font-size="18">' + title.toUpperCase() + '</text>';
  } else if (label === "tote") {
    scene =
      '<rect x="0" y="0" width="1200" height="900" fill="' + sand + '"/>' +
      '<ellipse cx="600" cy="770" rx="300" ry="28" fill="#000000" opacity=".1"/>' +
      '<path d="M390 310H810L850 750H350z" fill="' + paper + '" stroke="' + ink + '" stroke-width="10" filter="url(#shadow)"/>' +
      '<path d="M465 330V255Q465 130 600 130Q735 130 735 255V330" fill="none" stroke="' + ink + '" stroke-width="28"/>' +
      '<rect x="390" y="310" width="420" height="20" fill="' + accent + '"/>' +
      logoBlock(505, 420, 190, ink) +
      '<text x="600" y="660" text-anchor="middle" fill="' + ink + '" font-family="Georgia,serif" font-size="34">' + name + '</text>';
  } else if (label === "screen") {
    scene =
      '<rect x="0" y="0" width="1200" height="900" fill="' + sand + '"/>' +
      '<circle cx="1030" cy="130" r="260" fill="' + paper + '" opacity=".75"/>' +
      '<g filter="url(#shadow)"><rect x="130" y="108" width="940" height="590" rx="22" fill="#20272d"/>' +
      '<rect x="150" y="128" width="900" height="550" rx="10" fill="' + paper + '"/>' +
      '<rect x="150" y="128" width="900" height="34" rx="10" fill="#e3e1dc"/>' +
      '<circle cx="174" cy="145" r="5" fill="#d47c72"/><circle cx="194" cy="145" r="5" fill="#d7b76c"/><circle cx="214" cy="145" r="5" fill="#7da78b"/>' +
      '<rect x="150" y="162" width="900" height="52" fill="' + ink + '"/>' +
      logoBlock(180, 174, 28) +
      '<text x="222" y="198" fill="' + paper + '" font-family="Georgia,serif" font-size="22">' + name + '</text>' +
      '<text x="820" y="195" fill="' + paper + '" opacity=".78" font-family="Arial,sans-serif" font-size="12" letter-spacing="2">INÍCIO  SOBRE  SERVIÇOS</text>' +
      '<rect x="150" y="214" width="900" height="260" fill="' + sand + '"/>' +
      '<text x="205" y="300" fill="' + ink + '" font-family="Georgia,serif" font-size="44">' + name + '</text>' +
      '<text x="205" y="345" fill="' + ink + '" opacity=".78" font-family="Arial,sans-serif" font-size="18">' + title + '</text>' +
      '<rect x="205" y="382" width="180" height="42" rx="3" fill="' + accent + '"/>' +
      '<rect x="400" y="382" width="140" height="42" rx="3" fill="none" stroke="' + ink + '" stroke-width="2"/>' +
      '<rect x="650" y="260" width="320" height="172" rx="6" fill="' + ink + '"/>' +
      logoBlock(760, 296, 104) +
      '<rect x="205" y="500" width="260" height="116" fill="#ffffff"/><rect x="490" y="500" width="260" height="116" fill="#ffffff"/><rect x="775" y="500" width="230" height="116" fill="#ffffff"/>' +
      '<rect x="200" y="615" width="800" height="12" fill="' + sand + '"/></g>' +
      '<path d="M520 700H680L710 790H490z" fill="#555d63"/>' +
      '<rect x="430" y="790" width="340" height="22" rx="10" fill="#3b4248"/>';
  } else {
    scene =
      '<rect x="0" y="0" width="1200" height="900" fill="#dfe1dd"/>' +
      '<circle cx="1050" cy="135" r="250" fill="' + paper + '" opacity=".8"/>' +
      '<g transform="rotate(-10 590 470)" filter="url(#shadow)"><rect x="150" y="220" width="850" height="500" rx="14" fill="' + ink + '"/>' +
      '<rect x="150" y="220" width="18" height="500" fill="' + accent + '"/>' +
      logoBlock(240, 320, 150) +
      '<text x="430" y="415" fill="' + paper + '" font-family="Georgia,serif" font-size="62" letter-spacing="-2">' + name + '</text>' +
      '<text x="434" y="462" fill="' + paper + '" opacity=".68" font-family="Arial,sans-serif" font-size="18" letter-spacing="4">' + businessDescriptor + '</text>' +
      '<path d="M434 510H850" stroke="' + accent + '" stroke-width="4"/></g>' +
      '<g transform="rotate(8 700 540)" filter="url(#shadow)"><rect x="550" y="510" width="500" height="290" rx="12" fill="' + paper + '"/>' +
      '<rect x="550" y="510" width="500" height="16" fill="' + accent + '"/>' +
      logoBlock(600, 580, 80, ink) +
      '<text x="710" y="642" fill="' + ink + '" font-family="Georgia,serif" font-size="33">' + name + '</text>' +
      '<text x="710" y="680" fill="' + ink + '" opacity=".6" font-family="Arial,sans-serif" font-size="12" letter-spacing="2">' + title.toUpperCase() + '</text></g>';
  }
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 1200 900">' +
    '<defs><filter id="shadow" x="-30%" y="-30%" width="160%" height="170%"><feGaussianBlur in="SourceAlpha" stdDeviation="22"/><feOffset dy="22"/><feComponentTransfer><feFuncA type="linear" slope=".22"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter><linearGradient id="wash" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffffff" stop-opacity=".25"/><stop offset="1" stop-color="#000000" stop-opacity=".04"/></linearGradient></defs>' +
    scene +
    '<rect width="1200" height="900" fill="url(#wash)"/>' +
    '<text x="58" y="70" fill="' + ink + '" opacity=".55" font-family="Arial,sans-serif" font-size="14" letter-spacing="5">NAPSE CREATIVE STUDIO · LOCAL MOCKUP</text>' +
    '<text x="58" y="842" fill="' + ink + '" opacity=".58" font-family="Arial,sans-serif" font-size="15" letter-spacing="3">' + title.toUpperCase() + '</text>' +
    '<text x="1140" y="842" text-anchor="end" fill="' + ink + '" opacity=".45" font-family="Arial,sans-serif" font-size="13">01 / 01</text>' +
    '</svg>';
  return "data:image/svg+xml;base64," + Buffer.from(svg, "utf8").toString("base64");
}

export function buildPresentationHtml(input: {
  companyName: string;
  businessProfile: Record<string, unknown>;
  opportunity: Record<string, unknown>;
  brandDirection: BrandDirection;
  identityScreenshot: string;
  landingScreenshot: string;
  mockups: Array<{ title: string; dataUrl: string }>;
}): string {
  const profile = input.businessProfile;
  const opportunity = input.opportunity;
  const palette = Array.isArray(input.brandDirection.palette) ? input.brandDirection.palette : [];
  const swatches = palette.slice(0, 5).map((item) => {
    const value = item as Record<string, unknown>;
    return "<span style=\"display:inline-block;width:34px;height:34px;border-radius:50%;background:" + safeHex(value.hex ?? value.color, "#888888") + ";border:1px solid #0001\"></span>";
  }).join("");
  const mockups = input.mockups.map((item) => "<figure><img src=\"" + item.dataUrl + "\"><figcaption>" + escapeHtml(item.title) + "</figcaption></figure>").join("");
  const identity = input.identityScreenshot
    ? "<section class=\"page\"><div><div class=\"eyebrow\">03 / Identidade visual</div><h2>Expressão da marca</h2><img class=\"identity-board\" src=\"" + input.identityScreenshot + "\"></div><div class=\"footer\"><span>" + escapeHtml(input.companyName) + "</span><span>04</span></div></section>"
    : "";
  const screenshot = input.landingScreenshot
    ? "<section class=\"page\"><div><div class=\"eyebrow\">05 / Experiência digital</div><h2>Landing page</h2><img class=\"wide\" src=\"" + input.landingScreenshot + "\"></div><div class=\"footer\"><span>" + escapeHtml(input.companyName) + "</span><span>05</span></div></section>"
    : "";
  return "<!doctype html><html lang=\"pt-BR\"><head><meta charset=\"utf-8\"><style>@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;color:#1a2821;font:13px Arial,sans-serif}.page{height:297mm;padding:22mm 20mm;page-break-after:always;display:flex;flex-direction:column;justify-content:space-between}.dark{background:#12271f;color:#f6f5ef}.eyebrow{font-size:9px;letter-spacing:.17em;text-transform:uppercase;opacity:.65}.cover h1{font:56px/1 Georgia,serif;letter-spacing:-.06em;max-width:150mm;margin:22mm 0 10mm}.cover p{font:19px/1.5 Georgia,serif;max-width:120mm}.large{font:34px/1.1 Georgia,serif;margin:12px 0 20px}.muted{color:#65746b;line-height:1.7}.dark .muted{color:#c8d1cb}.palette{display:flex;gap:9px;align-items:center;margin:20px 0}.two{display:grid;grid-template-columns:1fr 1fr;gap:20px}.box{border:1px solid #dbe0d8;padding:20px;min-height:70mm}.wide{width:100%;max-height:190mm;object-fit:contain;object-position:top;border:1px solid #ddd}.identity-board{width:100%;max-height:225mm;object-fit:contain;object-position:center;background:#f8f8f3;border:1px solid #ddd}.mockups{display:grid;grid-template-columns:1fr 1fr;gap:12px}.mockups figure{margin:0}.mockups img{width:100%;height:82mm;object-fit:cover}.mockups figcaption{padding:7px 0;font-size:10px}.footer{font-size:9px;opacity:.55;display:flex;justify-content:space-between}h2{font:32px Georgia,serif;margin:12px 0 20px}</style></head><body><section class=\"page dark cover\"><div><div class=\"eyebrow\">Proposta de identidade e presença digital</div><h1>" + escapeHtml(input.companyName) + "</h1><p>" + escapeHtml(String(input.brandDirection.idea ?? input.brandDirection.concept ?? "Uma nova expressão visual, construída a partir do negócio.")) + "</p></div><div class=\"footer\"><span>CREATIVE STUDIO</span><span>PROPOSTA CONCEITUAL</span></div></section><section class=\"page\"><div><div class=\"eyebrow\">01 / Contexto</div><h2>Oportunidade de marca</h2><p class=\"large\">" + escapeHtml(String(opportunity.problem ?? opportunity.opportunity ?? "Uma oportunidade para tornar a comunicação mais clara e consistente.")) + "</p><p class=\"muted\">" + escapeHtml(String(profile.summary ?? profile.description ?? "Leitura preliminar da presença pública da empresa.")) + "</p></div><div class=\"footer\"><span>" + escapeHtml(input.companyName) + "</span><span>02</span></div></section><section class=\"page\"><div><div class=\"eyebrow\">02 / Direção criativa</div><h2 class=\"large\">" + escapeHtml(String(input.brandDirection.idea ?? input.brandDirection.concept ?? "Identidade proposta")) + "</h2><p class=\"muted\">" + escapeHtml(String(input.brandDirection.artDirection ?? input.brandDirection.visualLanguage ?? "")) + "</p><div class=\"palette\">" + swatches + "</div><div class=\"two\"><div class=\"box\"><b>Personalidade</b><p class=\"muted\">" + escapeHtml(Array.isArray(input.brandDirection.personality) ? input.brandDirection.personality.join(" · ") : String(input.brandDirection.personality ?? "")) + "</p></div><div class=\"box\"><b>Expressão</b><p class=\"muted\">" + escapeHtml(String(input.brandDirection.imageryDirection ?? "")) + "</p></div></div></div><div class=\"footer\"><span>" + escapeHtml(input.companyName) + "</span><span>03</span></div></section>" + identity + screenshot + (mockups.length ? "<section class=\"page\"><div><div class=\"eyebrow\">03 / Aplicações</div><h2>Identidade em contexto</h2><div class=\"mockups\">" + mockups + "</div></div><div class=\"footer\"><span>" + escapeHtml(input.companyName) + "</span><span>04</span></div></section>" : "") + "</body></html>";
}
