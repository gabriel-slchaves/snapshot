import { NextResponse } from "next/server";
import { chromium } from "playwright";
import { validateInspectionUrl } from "@/src/lib/url-safety.mjs";
import { buildFallbackMockupSvg, buildIdentityHtml, buildPresentationHtml, sanitizeLandingHtml } from "@/src/lib/creative-engine";
import { buildSkillInstructions, DEFAULT_MOCKUP_IDS, MOCKUP_CATALOG, type Deliverable } from "@/src/lib/creative-skills";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const ALLOWED: Deliverable[] = ["identity", "landing", "mockups", "pdf"];
const MAX_BODY_BYTES = 18 * 1024 * 1024;

type VisualInput = { type: "image_url"; image_url: { url: string } };

function clean(value: unknown, limit = 3000): string {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}
function isLocalEndpoint(value: string): boolean {
  try {
    const hostname = new URL(value).hostname.toLowerCase();
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
  } catch { return false; }
}
function endpoint(base: string, suffix: string): string {
  return base.replace(/\/+$/, "") + suffix;
}
function extractJson(value: string): Record<string, unknown> {
  const cleaned = value.trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("A LLM não retornou um objeto JSON válido.");
  return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
}
function extractText(message: unknown): string {
  if (typeof message === "string") return message;
  if (Array.isArray(message)) return message.map((part) => part && typeof part === "object" && "text" in part ? String((part as { text: unknown }).text ?? "") : "").join("\n");
  return "";
}
function imageDataUrl(value: unknown): string {
  const candidate = clean(value, 7_000_000);
  if (!/^data:image\/(?:png|jpe?g|webp);base64,[a-z0-9+/=\r\n]+$/i.test(candidate) || candidate.length > 6_000_000) return "";
  return candidate;
}
function safeObject(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function parseRetryDelayMs(value: string): number | null {
  const candidate = value.trim();
  if (!candidate) return null;

  const numeric = Number(candidate);
  if (Number.isFinite(numeric) && numeric >= 0) {
    if (numeric >= 1_000_000_000_000) return Math.max(0, numeric - Date.now());
    if (numeric >= 1_000_000_000) return Math.max(0, numeric * 1000 - Date.now());
    return numeric * 1000;
  }

  const durations = [...candidate.matchAll(/(\d+(?:\.\d+)?)\s*(ms|msec|milliseconds?|s|sec|seconds?|m|min|minutes?)/gi)];
  if (durations.length) {
    return durations.reduce((total, duration) => {
      const amount = Number(duration[1]);
      const unit = duration[2].toLowerCase();
      const multiplier = unit.startsWith("ms") ? 1 : unit.startsWith("m") ? 60_000 : 1000;
      return total + amount * multiplier;
    }, 0);
  }

  const date = Date.parse(candidate);
  return Number.isFinite(date) ? Math.max(0, date - Date.now()) : null;
}

function retryDelayFromResponse(headers: Headers, detail: string, maxWaitMs = 90_000): number | null {
  if (headers.get("x-should-retry")?.toLowerCase() === "false") return null;

  const retryAfter = headers.get("retry-after");
  if (retryAfter) {
    const delay = parseRetryDelayMs(retryAfter);
    return delay !== null && delay <= maxWaitMs ? delay : null;
  }

  const resetHeaders = [
    headers.get("x-ratelimit-reset-tokens"),
    headers.get("x-ratelimit-reset-requests"),
    headers.get("x-ratelimit-reset")
  ];
  for (const value of resetHeaders) {
    if (!value) continue;
    const delay = parseRetryDelayMs(value);
    if (delay !== null && delay <= maxWaitMs) return delay;
  }

  const messageDelay = detail.match(/\b(?:try again|retry|wait|reset)[^\d]{0,32}(\d+(?:\.\d+)?)\s*(ms|msec|milliseconds?|s|sec|seconds?)\b/i)
    ?? detail.match(/\bin\s+(\d+(?:\.\d+)?)\s*(ms|msec|milliseconds?|s|sec|seconds?)\b/i);
  if (!messageDelay) return null;
  const delay = parseRetryDelayMs(messageDelay[1] + messageDelay[2]);
  return delay !== null && delay <= maxWaitMs ? delay : null;
}

function shouldRetryUnavailable(status: number, detail: string): boolean {
  if (![408, 425, 502, 503, 504].includes(status)) return false;
  if (status !== 503) return true;

  const permanentRoutingFailure = /no (?:available )?(?:model )?provider|no endpoints? (?:are )?eligible|does not meet .*routing|no endpoints? found/i.test(detail);
  return !permanentRoutingFailure;
}

function sleep(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(() => resolve(), ms);
  });
}

function compact(value: unknown, maxChars: number): unknown {
  const serialized = JSON.stringify(value ?? {});
  if (serialized.length <= maxChars) return value;
  return serialized.slice(0, maxChars) + " [conteúdo resumido para respeitar limites do provedor]";
}

const BRAND_AUDIT_RESPONSE_FORMAT = {
  type: "json_schema",
  json_schema: {
    name: "current_brand_audit",
    strict: true,
    schema: {
      type: "object",
      additionalProperties: false,
      properties: {
        currentIdentity: {
          type: "object",
          additionalProperties: false,
          properties: {
            logo: { type: "string" },
            palette: { type: "array", items: { type: "string" } },
            typography: { type: "array", items: { type: "string" } },
            visualLanguage: { type: "array", items: { type: "string" } },
            photography: { type: "array", items: { type: "string" } },
            recognizableAssets: { type: "array", items: { type: "string" } },
            consistency: { type: "string" }
          },
          required: ["logo", "palette", "typography", "visualLanguage", "photography", "recognizableAssets", "consistency"]
        },
        actionPlan: {
          type: "object",
          additionalProperties: false,
          properties: {
            preserve: { type: "array", items: { type: "string" } },
            refine: { type: "array", items: { type: "string" } },
            replaceOrCreate: { type: "array", items: { type: "string" } },
            unknowns: { type: "array", items: { type: "string" } }
          },
          required: ["preserve", "refine", "replaceOrCreate", "unknowns"]
        },
        referenceInsights: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              title: { type: "string" },
              transferablePrinciples: { type: "array", items: { type: "string" } },
              doNotCopy: { type: "array", items: { type: "string" } }
            },
            required: ["title", "transferablePrinciples", "doNotCopy"]
          }
        },
        redesignBrief: { type: "string" }
      },
      required: ["currentIdentity", "actionPlan", "referenceInsights", "redesignBrief"]
    }
  }
};

const BRAND_RESPONSE_FORMAT = {
  type: "json_schema",
  json_schema: {
    name: "brand_redesign_direction",
    strict: true,
    schema: {
      type: "object",
      additionalProperties: false,
      properties: {
        businessProfile: {
          type: "object",
          additionalProperties: false,
          properties: {
            name: { type: "string" }, category: { type: "string" }, summary: { type: "string" },
            services: { type: "array", items: { type: "string" } },
            audiences: { type: "array", items: { type: "string" } },
            observedDifferentiators: { type: "array", items: { type: "string" } },
            tone: { type: "string" }, knownFacts: { type: "array", items: { type: "string" } },
            unknowns: { type: "array", items: { type: "string" } }
          },
          required: ["name", "category", "summary", "services", "audiences", "observedDifferentiators", "tone", "knownFacts", "unknowns"]
        },
        opportunity: {
          type: "object", additionalProperties: false,
          properties: {
            problem: { type: "string" }, opportunity: { type: "string" },
            positioning: { type: "string" }, proposal: { type: "string" }
          },
          required: ["problem", "opportunity", "positioning", "proposal"]
        },
        brandDirection: {
          type: "object", additionalProperties: false,
          properties: {
            idea: { type: "string" }, positioning: { type: "string" }, promise: { type: "string" },
            personality: { type: "array", items: { type: "string" } },
            logoConcept: { type: "string" }, logoSvg: { type: "string" },
            symbolDescription: { type: "string" }, artDirection: { type: "string" },
            imageryDirection: { type: "string" },
            visualRules: { type: "array", items: { type: "string" } },
            palette: {
              type: "array",
              items: {
                type: "object", additionalProperties: false,
                properties: {
                  name: { type: "string" }, hex: { type: "string" }, role: { type: "string" },
                  relationship: { type: "string", enum: ["preserved", "refined", "complementary", "neutral"] },
                  derivedFrom: { type: "string" }
                },
                required: ["name", "hex", "role", "relationship", "derivedFrom"]
              }
            },
            typography: {
              type: "object", additionalProperties: false,
              properties: { display: { type: "string" }, body: { type: "string" }, usage: { type: "string" } },
              required: ["display", "body", "usage"]
            },
            brandDNA: {
              type: "object", additionalProperties: false,
              properties: {
                anchorCues: { type: "array", items: { type: "string" } },
                logoEvolution: { type: "string" },
                colorEvolution: { type: "string" },
                typographyEvolution: { type: "string" },
                visualSystemEvolution: { type: "string" }
              },
              required: ["anchorCues", "logoEvolution", "colorEvolution", "typographyEvolution", "visualSystemEvolution"]
            },
            preservationPlan: {
              type: "object", additionalProperties: false,
              properties: {
                logo: { type: "string" },
                palette: { type: "string" },
                typography: { type: "string" },
                recognizableAssets: { type: "string" },
                evolutionRationale: { type: "string" }
              },
              required: ["logo", "palette", "typography", "recognizableAssets", "evolutionRationale"]
            },
            avoid: { type: "array", items: { type: "string" } }
          },
          required: ["idea", "positioning", "promise", "personality", "logoConcept", "logoSvg", "symbolDescription", "artDirection", "imageryDirection", "visualRules", "palette", "typography", "brandDNA", "preservationPlan", "avoid"]
        }
      },
      required: ["businessProfile", "opportunity", "brandDirection"]
    }
  }
};

const DELIVERABLE_RESPONSE_FORMAT = {
  type: "json_schema",
  json_schema: {
    name: "brand_redesign_deliverables",
    strict: true,
    schema: {
      type: "object",
      additionalProperties: false,
      properties: {
        landingPage: {
          type: "object", additionalProperties: false,
          properties: { title: { type: "string" }, html: { type: "string" } },
          required: ["title", "html"]
        },
        mockups: {
          type: "array",
          items: {
            type: "object", additionalProperties: false,
            properties: {
              id: { type: "string" }, title: { type: "string" }, prompt: { type: "string" }
            },
            required: ["id", "title", "prompt"]
          }
        }
      },
      required: ["landingPage", "mockups"]
    }
  }
};

type CreativeStage = "audit" | "brand" | "deliverables";

type LlmProviderConfig = {
  name: string;
  baseUrl: string;
  apiKey: string;
  model: string;
  responseFormat: "json_schema" | "json_object";
  maxImages: number;
  maxTokens: number;
};

function configuredLlmProviders(): LlmProviderConfig[] {
  const candidates: LlmProviderConfig[] = [
    {
      name: "LLM principal",
      baseUrl: clean(process.env.CREATIVE_ENGINE_LLM_BASE_URL, 500) || "https://api.openai.com/v1",
      apiKey: clean(process.env.CREATIVE_ENGINE_LLM_API_KEY, 500),
      model: clean(process.env.CREATIVE_ENGINE_LLM_MODEL, 120),
      responseFormat: process.env.CREATIVE_ENGINE_LLM_RESPONSE_FORMAT === "json_object" ? "json_object" : "json_schema",
      maxImages: 2,
      maxTokens: 14000
    }
  ];

  for (const index of [1, 2]) {
    const prefix = "CREATIVE_ENGINE_LLM_FALLBACK_" + index;
    const baseUrl = clean(process.env[prefix + "_BASE_URL"], 500);
    const apiKey = clean(process.env[prefix + "_API_KEY"], 500);
    const model = clean(process.env[prefix + "_MODEL"], 120);
    if (!baseUrl || !model || (!apiKey && !isLocalEndpoint(baseUrl))) continue;
    const host = (() => { try { return new URL(baseUrl).hostname.toLowerCase(); } catch { return ""; } })();
    candidates.push({
      name: host.includes("groq.com") ? "Groq" : host.includes("openrouter.ai") ? "OpenRouter" : "LLM alternativo " + index,
      baseUrl, apiKey, model,
      responseFormat: process.env[prefix + "_RESPONSE_FORMAT"] === "json_schema" ? "json_schema" : "json_object",
      maxImages: host.includes("groq.com") ? 0 : 2,
      maxTokens: host.includes("groq.com") ? 10000 : 14000
    });
  }

  return candidates.filter((provider) =>
    Boolean(provider.model) && (Boolean(provider.apiKey) || isLocalEndpoint(provider.baseUrl))
  );
}

function validateCreativeOutput(value: Record<string, unknown>, stage: CreativeStage): Record<string, unknown> {
  if (stage === "audit") {
    const audit = safeObject(value);
    if (!audit.currentIdentity || !audit.actionPlan || !Array.isArray(audit.referenceInsights) || !clean(audit.redesignBrief, 100)) {
      throw new Error("A auditoria intermediária não retornou o diagnóstico completo da identidade atual.");
    }
    return value;
  }

  if (stage === "brand") {
    for (const key of ["businessProfile", "opportunity", "brandDirection"]) {
      if (!value[key] || typeof value[key] !== "object" || Array.isArray(value[key])) {
        throw new Error("A etapa de redesign não retornou o objeto obrigatório \"" + key + "\".");
      }
    }
    const brand = safeObject(value.brandDirection);
    const palette = Array.isArray(brand.palette) ? brand.palette : [];
    if (palette.length < 4 || palette.length > 5 || palette.some((entry) => {
      const color = safeObject(entry);
      return !/^#[0-9a-f]{6}$/i.test(clean(color.hex, 12))
        || !["preserved", "refined", "complementary", "neutral"].includes(clean(color.relationship, 32))
        || typeof color.derivedFrom !== "string";
    })) {
      throw new Error("A direção precisa conter quatro ou cinco cores HEX com origem e relação cromática definidas.");
    }
    if (!brand.brandDNA || typeof brand.brandDNA !== "object" || !brand.preservationPlan || typeof brand.preservationPlan !== "object") {
      throw new Error("A direção não explicou as âncoras do DNA e o que será preservado ou evoluído.");
    }
    return value;
  }

  if (!value.landingPage || typeof value.landingPage !== "object" || Array.isArray(value.landingPage)) {
    throw new Error("A etapa de entregáveis não retornou landingPage.");
  }
  if (!Array.isArray(value.mockups)) throw new Error("A etapa de entregáveis não retornou a lista de mockups.");
  return value;
}

async function callLanguageModel(input: {
  stage: CreativeStage;
  url: string;
  deliverables: Deliverable[];
  siteAnalysis: Record<string, unknown>;
  references: Array<Record<string, unknown>>;
  screenshot: string;
  refinementPrompt: string;
  previousDirection: Record<string, unknown>;
  previousLandingHtml: string;
  brandAudit?: Record<string, unknown>;
  brandDirection?: Record<string, unknown>;
  selectedMockups?: Array<{ id: string; title: string; category: string; description: string; promptHint: string }>;
}): Promise<Record<string, unknown>> {
  const providers = configuredLlmProviders();
  if (!providers.length) throw new Error("Configure o provedor principal ou ao menos um fallback LLM no .env.local.");

  const stageIsAudit = input.stage === "audit";
  const stageIsBrand = input.stage === "brand";
  const skills = buildSkillInstructions(input.deliverables);
  const auditSystemPrompt = [
    "Você é um auditor de identidade visual e pesquisador de direção de arte.",
    "Sua tarefa nesta etapa NÃO é criar uma nova identidade. Faça somente o diagnóstico estruturado que alimentará o redesign na próxima etapa.",
    "Analise o site e os materiais da empresa como evidências da identidade atual: logo, cores, tipografia, grafismos, fotografia, composição e sinais reconhecíveis. Diferencie observações confirmadas de inferências; não invente ativos que não estejam visíveis.",
    "Analise as referências externas separadamente. Para cada uma, extraia princípios transferíveis de composição, tipografia, fotografia, materialidade, hierarquia e acabamento. Nunca confunda a paleta ou o logo da referência com os ativos da empresa.",
    "Classifique os ativos existentes em preservar, refinar ou substituir/criar. Preservar significa que o ativo já funciona e possui valor de reconhecimento; refinar significa manter sua essência e melhorar execução; substituir/criar só quando estiver ausente, ilegível ou inadequado.",
    "Se a captura não permitir identificar logo, fonte ou cores com segurança, marque como desconhecido. Não preencha lacunas com suposições.",
    "Produza um redesignBrief claro que a próxima etapa possa seguir: qual é a continuidade que a marca precisa manter, o que deve evoluir e qual oportunidade visual existe.",
    "Contrato de saída JSON: { currentIdentity: { logo: string, palette: string[], typography: string[], visualLanguage: string[], photography: string[], recognizableAssets: string[], consistency: string }, actionPlan: { preserve: string[], refine: string[], replaceOrCreate: string[], unknowns: string[] }, referenceInsights: [{ title: string, transferablePrinciples: string[], doNotCopy: string[] }], redesignBrief: string }.",
    "Retorne APENAS JSON válido no contrato current_brand_audit, sem markdown."
  ].join("\n\n");

  const brandSystemPrompt = [
    "Você é um estúdio sênior de estratégia de marca, branding, direção de arte e design.",
    "A tarefa é fazer um REDESIGN DA IDENTIDADE VISUAL DA PRÓPRIA EMPRESA analisada. Não crie uma marca desconectada e não faça apenas uma cópia da referência externa.",
    "Distinga duas fontes: (1) site, perfil, logo, cores, fontes e materiais da empresa são evidências da identidade atual e da continuidade que deve ser avaliada; (2) referências visuais selecionadas são benchmarks de linguagem, qualidade, composição, fotografia, acabamento e direção de arte.",
    "Faça um redesign de verdade, inclusive do logo quando isso melhorar a marca. Você pode redesenhar geometria, proporções, tipografia, símbolo, espaçamento, construção e versões do logo; não precisa manter o desenho antigo intacto. Preserve o DNA por meio de âncoras reconhecíveis — por exemplo, ideia do símbolo, iniciais, silhueta, gesto gráfico, ritmo, personalidade ou códigos visuais próprios. Só abandone essas âncoras quando não houver valor ou quando forem incompatíveis com o negócio; explique a decisão.",
    "A paleta também pode evoluir: parta das cores existentes como referência cromática, proponha tons mais maduros ou próximos, variações de saturação/luminosidade, cores análogas e um acento complementar. Combine as cores com intenção e atribua funções. Não copie os HEX mecanicamente nem troque por uma paleta da moda sem relação com a marca. Registre para cada cor se foi preservada, refinada, complementar ou neutra, e de qual cor original ela deriva.",
    "A tipografia pode ser redesenhada como sistema: escolha uma família expressiva para títulos e outra de leitura para textos, podendo substituir as existentes quando houver ganho de personalidade, legibilidade ou adequação. Preserve o caráter da empresa na combinação e explique a evolução tipográfica.",
    "A nova direção deve ser mais coesa, contemporânea e profissional, mas ainda reconhecível como a mesma empresa. Inove na execução sem perder a mão do original. O DNA da marca é a continuidade obrigatória; os elementos individuais podem ser redesenhados.",
    "A brandDNA deve explicitar as âncoras visuais que mantêm a continuidade e como logo, cores, tipografia e sistema foram evoluídos. A preservationPlan deve dizer com clareza o que foi mantido, reinterpretado, substituído ou criado.",
    "As referências externas não são a identidade a ser aplicada na empresa. Extraia seus princípios visuais e adapte-os à empresa. Não copie logos, textos ou composições protegidas.",
    "Use a auditoria intermediária como diagnóstico obrigatório. Para cada ativo, respeite as decisões preserve/refine/replaceOrCreate, salvo se houver evidência contrária que você deve explicar. A preservationPlan deve explicar concretamente o destino do logo, da paleta, da tipografia e dos ativos reconhecíveis, além da razão da evolução.",
    "Não invente fatos do negócio, clientes, prêmios, depoimentos, certificações, métricas ou funcionalidades. Separe fatos de hipóteses.",
    "Gere um logoSvg original e vetorial simples, sem texto, viewBox 0 0 256 256, usando apenas path, rect, circle, ellipse, line, polyline, polygon e g.",
    "A paleta deve ter quatro ou cinco cores HEX de seis dígitos, nome e papel. A tipografia deve indicar família de títulos, texto e uso. Dê preferência a fontes disponíveis ou nomes tipográficos reais.",
    "Use o contexto, as referências e a captura visual enviada. Se uma fonte não estiver disponível, registre essa limitação em unknowns em vez de imaginar detalhes.",
    "Capacidades ativadas nesta etapa:\n" + skills,
    "Contrato de saída JSON: { businessProfile: { name, category, summary, services: string[], audiences: string[], observedDifferentiators: string[], tone, knownFacts: string[], unknowns: string[] }, opportunity: { problem, opportunity, positioning, proposal }, brandDirection: { idea, positioning, promise, personality: string[], logoConcept, logoSvg, symbolDescription, artDirection, imageryDirection, visualRules: string[], palette: [{ name, hex, role, relationship: preserved|refined|complementary|neutral, derivedFrom }], typography: { display, body, usage }, brandDNA: { anchorCues: string[], logoEvolution, colorEvolution, typographyEvolution, visualSystemEvolution }, preservationPlan: { logo, palette, typography, recognizableAssets, evolutionRationale }, avoid: string[] } }.",
    "Use exatamente os campos relationship e derivedFrom em cada cor; relationship deve ser preserved, refined, complementary ou neutral. Inclua todos os cinco campos de brandDNA. Para evitar truncamento, seja conciso: use frases curtas, no máximo três itens por lista (exceto a paleta, que deve ter quatro ou cinco cores), evite repetir justificativas e mantenha logoSvg simples, vetorial e com até 1000 caracteres. Não omita nenhum campo obrigatório. Retorne APENAS JSON válido, sem markdown."
  ].join("\n\n");

  const deliverableSystemPrompt = [
    "Você é a equipe de produção de um estúdio profissional de branding e design.",
    "A identidade-mestre recebida foi definida na etapa anterior e fica FIXA durante esta produção; ela ainda será revisada pelo usuário. Ela é a única fonte de verdade. Não proponha outra marca, não altere paleta, logo, tipografia, personalidade ou direção de arte.",
    "Use rigorosamente a mesma identidade-mestre na landing page e em cada aplicação. Cada material é uma aplicação da mesma marca, não uma interpretação independente.",
    "Para mockups, produza exatamente uma proposta para cada ID recebido em selectedMockups; se a lista estiver vazia, retorne mockups como array vazio. Preserve os IDs e títulos recebidos. Cada prompt precisa descrever objeto, materiais, construção física, perspectiva, escala, iluminação, sombras, cenário e composição editorial. Escolha o cenário e os materiais de acordo com o setor real da empresa.",
    "Prompts de imagem devem exigir a paleta aprovada, com os HEX explícitos; não acrescente cores de marca. Fundos neutros de fotografia podem existir, mas não devem parecer uma nova paleta institucional.",
    "Descreva aplicação fiel do logo e elementos gráficos da identidade, sem redesenhar ou inventar outro símbolo. Evite texto pequeno ilegível e dados de contato inventados. Não use grids de catálogo genéricos nem repita o mesmo cartão para objetos diferentes.",
    "A landing page deve usar a identidade-mestre de forma consistente: paleta, tipografia, logo, grafismos e linguagem fotográfica. Não crie cores ou fontes paralelas.",
    "Gere landingPage.html apenas se landing estiver selecionada; caso contrário use string vazia. Quando solicitada, gere HTML completo em português brasileiro, responsivo, com CSS em <style>, sem JavaScript, dependências externas obrigatórias ou funcionalidades de backend fingidas.",
    "Capacidades ativadas nesta etapa:\n" + skills,
    "Contrato de saída JSON: { landingPage: { title, html }, mockups: [{ id, title, prompt }] }. Retorne um item por ID selecionado, sem inventar IDs e sem omitir aplicações. Se landing não estiver selecionada, html deve ser string vazia. Retorne APENAS JSON válido, sem markdown."
  ].join("\n\n");

  const siteSummary = {
    title: clean(input.siteAnalysis.title, 180),
    description: clean(input.siteAnalysis.description ?? input.siteAnalysis.ogDescription, 650),
    colors: Array.isArray(input.siteAnalysis.colors) ? input.siteAnalysis.colors.slice(0, 12) : [],
    fonts: Array.isArray(input.siteAnalysis.fonts) ? input.siteAnalysis.fonts.slice(0, 8) : [],
    headings: Array.isArray(input.siteAnalysis.headings) ? input.siteAnalysis.headings.slice(0, 12) : [],
    text: clean(input.siteAnalysis.text, 2600),
    images: Array.isArray(input.siteAnalysis.images)
      ? input.siteAnalysis.images.slice(0, 5).map((item) => ({ alt: clean(safeObject(item).alt, 100), width: safeObject(item).width, height: safeObject(item).height }))
      : []
  };

  const userPayload = stageIsAudit ? {
    task: "Auditoria da identidade visual existente e leitura das referências externas; não criar a identidade ainda.",
    companyUrl: input.url,
    deliverables: input.deliverables,
    companyIdentityEvidence: siteSummary,
    externalVisualReferences: input.references.slice(0, 4).map((item) => ({
      title: clean(item.title, 120), url: clean(item.url, 250),
      category: clean(item.category, 60), pattern: clean(item.pattern, 140),
      tags: Array.isArray(item.tags) ? item.tags.slice(0, 5) : [],
      notes: clean(item.notes, 250),
      referenceSite: {
        title: clean(safeObject(item.siteSnapshot).title, 100),
        description: clean(safeObject(item.siteSnapshot).description, 180),
        colors: Array.isArray(safeObject(item.siteSnapshot).colors) ? (safeObject(item.siteSnapshot).colors as unknown[]).slice(0, 6) : [],
        fonts: Array.isArray(safeObject(item.siteSnapshot).fonts) ? (safeObject(item.siteSnapshot).fonts as unknown[]).slice(0, 4) : []
      }
    })),
    previousBrandDirection: compact(input.previousDirection, 2200),
    refinementInstruction: clean(input.refinementPrompt, 900),
    instructions: "Entregue um diagnóstico auditável para a próxima etapa."
  } : stageIsBrand ? {
    task: "Executar o redesign com base na auditoria intermediária.",
    identityAudit: compact(input.brandAudit ?? {}, 3600),
    companyUrl: input.url,
    deliverables: input.deliverables,
    externalVisualReferences: input.references.slice(0, 4).map((item) => ({
      title: clean(item.title, 120), url: clean(item.url, 250),
      category: clean(item.category, 60), pattern: clean(item.pattern, 140),
      tags: Array.isArray(item.tags) ? item.tags.slice(0, 5) : [],
      notes: clean(item.notes, 250)
    })),
    previousBrandDirection: compact(input.previousDirection, 1800),
    refinementInstruction: clean(input.refinementPrompt, 900),
    instructions: "Execute o redesign seguindo a auditoria, preserve/refine/substitua com justificativa e mantenha continuidade."
  } : {
    companyUrl: input.url,
    requestedDeliverables: input.deliverables,
    approvedMasterBrandDirection: compact(input.brandDirection ?? {}, 4200),
    selectedMockups: input.selectedMockups ?? [],
    previousLandingHtml: input.previousLandingHtml ? input.previousLandingHtml.slice(0, 1400) : "",
    refinementInstruction: clean(input.refinementPrompt, 900),
    instructions: "Aplique a identidade-mestre literalmente. Não altere decisões de marca nesta etapa."
  };

  const contentParts: Array<Record<string, unknown> | VisualInput> = [
    { type: "text", text: JSON.stringify(userPayload) }
  ];

  // Only the brand-audit stage needs visual evidence. Send the company's current
  // site capture and up to two selected reference images, with explicit source labels.
  const visualCandidates: Array<{ label: string; dataUrl: string }> = [];
  if (stageIsAudit) {
    if (input.screenshot) visualCandidates.push({ label: "SITE ATUAL DA EMPRESA — evidência da identidade existente", dataUrl: input.screenshot });
    for (const reference of input.references) {
      const visual = imageDataUrl(reference.imageDataUrl);
      if (visual && visualCandidates.length < 3) {
        visualCandidates.push({ label: "REFERÊNCIA VISUAL EXTERNA — benchmark de direção de arte, não identidade da empresa: " + clean(reference.title, 120), dataUrl: visual });
      }
    }
  }

  const failures: string[] = [];
  for (const provider of providers) {
    try {
      const providerContent: Array<Record<string, unknown> | VisualInput> = contentParts.slice();
      for (const visual of visualCandidates.slice(0, provider.maxImages)) {
        providerContent.push({ type: "text", text: visual.label });
        providerContent.push({ type: "image_url", image_url: { url: visual.dataUrl } });
      }
      const responseFormat = stageIsAudit ? BRAND_AUDIT_RESPONSE_FORMAT : stageIsBrand ? BRAND_RESPONSE_FORMAT : DELIVERABLE_RESPONSE_FORMAT;
      const baseSystemPrompt = stageIsAudit ? auditSystemPrompt : stageIsBrand ? brandSystemPrompt : deliverableSystemPrompt;
      let compactRetry = false;
      let rateLimitRetries = 0;
      let availabilityRetries = 0;

      while (true) {
        const compactInstruction = compactRetry
          ? [
              "NOVA TENTATIVA APÓS RESPOSTA TRUNCADA:",
              "Preserve as mesmas decisões criativas e todos os campos obrigatórios, mas reduza drasticamente a extensão.",
              "Use frases telegráficas; limite listas a dois itens (a paleta continua com quatro ou cinco cores).",
              "Mantenha logoSvg abaixo de 700 caracteres, com formas simples. Não inclua explicações fora do JSON."
            ].join(" ")
          : "";
        const brandTokenLimit = provider.name === "Groq"
          ? (compactRetry ? 1400 : 2200)
          : (compactRetry ? 6500 : 9000);
        const maxTokens = stageIsAudit
          ? Math.min(provider.maxTokens, 3200)
          : stageIsBrand
            ? Math.min(provider.maxTokens, brandTokenLimit)
            : provider.maxTokens;

        const response = await fetch(endpoint(provider.baseUrl, "/chat/completions"), {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(provider.apiKey ? { Authorization: "Bearer " + provider.apiKey } : {}),
            ...(provider.name === "OpenRouter" ? { "HTTP-Referer": "https://napsedigital.com.br", "X-Title": "Napse Creative Studio" } : {})
          },
          body: JSON.stringify({
            model: provider.model,
            temperature: stageIsAudit ? 0.2 : stageIsBrand ? 0.45 : 0.55,
            max_tokens: maxTokens,
            response_format: provider.responseFormat === "json_object" ? { type: "json_object" } : responseFormat,
            messages: [
              { role: "system", content: compactInstruction ? baseSystemPrompt + "\n\n" + compactInstruction : baseSystemPrompt },
              { role: "user", content: providerContent }
            ]
          }),
          signal: AbortSignal.timeout(150_000)
        });
        const result = await response.json().catch(() => ({})) as Record<string, unknown>;
        if (!response.ok) {
          const errorObject = safeObject(result.error);
          const metadata = safeObject(errorObject.metadata);
          const detail = clean(errorObject.message ?? result.message, 1000);
          const limitSource = clean(metadata.limit_source, 120).toLowerCase();
          const providerCode = clean(metadata.provider_code, 80);
          const knownDailyLimit = /daily|per.day|requests per day/i.test(limitSource + " " + detail);

          if (response.status === 429 && rateLimitRetries < 1 && !knownDailyLimit) {
            const delay = retryDelayFromResponse(response.headers, detail, Number.POSITIVE_INFINITY);
            const upstreamOpenRouterLimit = provider.name === "OpenRouter"
              && (Boolean(providerCode) || /provider returned error/i.test(detail));
            if ((delay !== null && delay <= 90_000) || (delay === null && upstreamOpenRouterLimit)) {
              rateLimitRetries += 1;
              await sleep(Math.max(250, delay ?? 2_000) + 200);
              continue;
            }
          }

          if (shouldRetryUnavailable(response.status, detail) && availabilityRetries < 2) {
            const hintedDelay = retryDelayFromResponse(response.headers, detail, Number.POSITIVE_INFINITY);
            if (hintedDelay === null || hintedDelay <= 90_000) {
              const backoffDelay = Math.min(6_000, 1_200 * (2 ** availabilityRetries));
              availabilityRetries += 1;
              await sleep(Math.max(250, hintedDelay ?? backoffDelay) + 200);
              continue;
            }
          }

          const providerHint = providerCode ? " (provider_code: " + providerCode + ")" : "";
          const limitHint = limitSource ? " (limit_source: " + limitSource + ")" : "";
          throw new Error("HTTP " + response.status + (detail ? ": " + detail : " " + response.statusText) + providerHint + limitHint);
        }

        const choices = Array.isArray(result.choices) ? result.choices : [];
        const choice = choices[0] as Record<string, unknown> | undefined;
        const finishReason = clean(choice?.finish_reason, 80).toLowerCase();
        const message = choice?.message as Record<string, unknown> | undefined;
        const output = extractText(message?.content);

        if (finishReason === "length" || finishReason === "max_tokens") {
          if (stageIsBrand && !compactRetry) {
            compactRetry = true;
            continue;
          }
          throw new Error("A resposta foi cortada antes de concluir o JSON (finish_reason: " + finishReason + ").");
        }
        if (!output) throw new Error("O provedor retornou uma resposta vazia.");

        let parsedOutput: Record<string, unknown>;
        try {
          parsedOutput = extractJson(output);
        } catch (parseError) {
          if (stageIsBrand && !compactRetry) {
            compactRetry = true;
            continue;
          }
          throw parseError;
        }
        return validateCreativeOutput(parsedOutput, input.stage);
      }
    } catch (error) {
      const message = error instanceof Error
        ? (error.name === "TimeoutError" || error.name === "AbortError" ? "tempo limite excedido" : error.message)
        : "erro desconhecido";
      failures.push(provider.name + " (" + provider.model + "): " + message);
    }
  }

  throw new Error("Nenhum provedor LLM concluiu a etapa de " + (stageIsAudit ? "auditoria da identidade" : stageIsBrand ? "redesign da identidade" : "produção dos entregáveis") + ". " + failures.join(" | "));
}

async function generateMockup(prompt: string): Promise<string> {
  const provider = clean(process.env.CREATIVE_ENGINE_IMAGE_PROVIDER, 40).toLowerCase() || "openai-compatible";

  if (provider === "cloudflare") {
    const accountId = clean(process.env.CLOUDFLARE_ACCOUNT_ID, 80);
    const apiKey = clean(process.env.CLOUDFLARE_API_TOKEN, 500);
    const model = clean(process.env.CREATIVE_ENGINE_IMAGE_MODEL, 160) || "@cf/black-forest-labs/flux-1-schnell";
    const steps = Math.max(1, Math.min(8, Number.parseInt(process.env.CREATIVE_ENGINE_IMAGE_STEPS || "4", 10) || 4));
    if (!/^[a-f0-9]{32}$/i.test(accountId)) throw new Error("Configure CLOUDFLARE_ACCOUNT_ID (32 caracteres hexadecimais).");
    if (!apiKey) throw new Error("Configure CLOUDFLARE_API_TOKEN com permissões Workers AI Read e Workers AI Edit.");
    if (!/^@cf\/[a-z0-9-]+\/[a-z0-9-]+$/i.test(model)) throw new Error("O modelo Cloudflare deve usar o formato @cf/autor/modelo.");

    const url = "https://api.cloudflare.com/client/v4/accounts/" + accountId + "/ai/run/" + model;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + apiKey },
      body: JSON.stringify({ prompt: prompt.slice(0, 2048), steps }),
      signal: AbortSignal.timeout(180_000)
    });
    const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
    const bytes = Buffer.from(await response.arrayBuffer());
    if (!response.ok) {
      let detail = "";
      try {
        const payload = JSON.parse(bytes.toString("utf8")) as Record<string, unknown>;
        const errors = Array.isArray(payload.errors) ? payload.errors : [];
        detail = errors.map((item) => clean(safeObject(item).message, 500)).filter(Boolean).join("; ");
        if (!detail) detail = clean(safeObject(payload.result).error, 500);
      } catch {
        detail = bytes.toString("utf8").slice(0, 500);
      }
      throw new Error("Cloudflare Workers AI (" + response.status + "): " + (detail || response.statusText));
    }
    if (contentType.startsWith("image/")) {
      if (bytes.length > 12 * 1024 * 1024) throw new Error("A imagem gerada excedeu 12 MB.");
      return "data:" + contentType.split(";")[0] + ";base64," + bytes.toString("base64");
    }

    let payload: Record<string, unknown>;
    try { payload = JSON.parse(bytes.toString("utf8")) as Record<string, unknown>; }
    catch { throw new Error("Cloudflare não retornou JSON nem um arquivo de imagem."); }
    const result = safeObject(payload.result);
    const encoded = clean(result.image ?? payload.image, 12_000_000);
    if (!encoded || !/^[a-z0-9+/=\r\n]+$/i.test(encoded)) {
      throw new Error("Cloudflare não retornou result.image em Base64.");
    }
    return "data:image/jpeg;base64," + encoded;
  }

  if (provider !== "openai-compatible") {
    throw new Error("Provedor de imagens desconhecido: " + provider + ". Use cloudflare ou openai-compatible.");
  }

  const baseUrl = clean(process.env.CREATIVE_ENGINE_IMAGE_BASE_URL, 500) || clean(process.env.CREATIVE_ENGINE_LLM_BASE_URL, 500) || "https://api.openai.com/v1";
  const apiKey = clean(process.env.CREATIVE_ENGINE_IMAGE_API_KEY, 500) || clean(process.env.CREATIVE_ENGINE_LLM_API_KEY, 500);
  const model = clean(process.env.CREATIVE_ENGINE_IMAGE_MODEL, 120);
  if (!model) throw new Error("Configure CREATIVE_ENGINE_IMAGE_MODEL para o provedor OpenAI-compatible.");
  if (!apiKey && !isLocalEndpoint(baseUrl)) throw new Error("Configure CREATIVE_ENGINE_IMAGE_API_KEY para o provedor de imagens.");
  const response = await fetch(endpoint(baseUrl, "/images/generations"), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(apiKey ? { Authorization: "Bearer " + apiKey } : {}) },
    body: JSON.stringify({ model, prompt, size: "1024x1024", response_format: "b64_json", n: 1 }),
    signal: AbortSignal.timeout(180_000)
  });
  const result = await response.json().catch(() => ({})) as Record<string, unknown>;
  if (!response.ok) {
    const detail = clean(safeObject(result.error).message, 900);
    throw new Error("Provedor de imagens (" + response.status + "): " + (detail || response.statusText));
  }
  const data = Array.isArray(result.data) ? safeObject(result.data[0]) : {};
  const encoded = clean(data.b64_json, 12_000_000);
  if (!encoded) throw new Error("O provedor de imagens não retornou b64_json.");
  return "data:image/png;base64," + encoded;
}

async function createPdf(input: {
  companyName: string;
  businessProfile: Record<string, unknown>;
  opportunity: Record<string, unknown>;
  brandDirection: Record<string, unknown>;
  identityHtml: string;
  landingHtml: string;
  mockups: Array<{ title: string; dataUrl: string }>;
}): Promise<string> {
  const browser = await chromium.launch({ headless: true });
  try {
    let identityScreenshot = "";
    if (input.identityHtml) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
      await page.route("**/*", async (route) => {
        const requestUrl = route.request().url();
        if (requestUrl === "about:blank" || requestUrl.startsWith("data:")) await route.continue();
        else await route.abort("blockedbyclient");
      });
      await page.setContent(input.identityHtml, { waitUntil: "domcontentloaded", timeout: 15_000 }).catch(() => undefined);
      const screenshot = await page.screenshot({ type: "jpeg", quality: 80, fullPage: true, timeout: 12_000 }).catch(() => Buffer.alloc(0));
      if (screenshot.length) identityScreenshot = "data:image/jpeg;base64," + screenshot.toString("base64");
      await page.close();
    }
    let landingScreenshot = "";
    if (input.landingHtml) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
      await page.route("**/*", async (route) => {
        const requestUrl = route.request().url();
        if (requestUrl === "about:blank" || requestUrl.startsWith("data:")) await route.continue();
        else await route.abort("blockedbyclient");
      });
      await page.setContent(input.landingHtml, { waitUntil: "domcontentloaded", timeout: 20_000 }).catch(() => undefined);
      const screenshot = await page.screenshot({ type: "jpeg", quality: 74, fullPage: true, timeout: 18_000 }).catch(() => Buffer.alloc(0));
      if (screenshot.length) landingScreenshot = "data:image/jpeg;base64," + screenshot.toString("base64");
      await page.close();
    }
    const html = buildPresentationHtml({
      companyName: input.companyName,
      businessProfile: input.businessProfile,
      opportunity: input.opportunity,
      brandDirection: input.brandDirection,
      identityScreenshot,
      landingScreenshot,
      mockups: input.mockups
    });
    const page = await browser.newPage({ viewport: { width: 1200, height: 1600 } });
    await page.setContent(html, { waitUntil: "load", timeout: 25_000 });
    const pdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
    await page.close();
    return "data:application/pdf;base64," + Buffer.from(pdf).toString("base64");
  } finally { await browser.close(); }
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") || "0");
  if (contentLength > MAX_BODY_BYTES) return NextResponse.json({ error: "A solicitação excede 18 MB. Reduza o número ou o tamanho das referências visuais." }, { status: 413 });
  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES) return NextResponse.json({ error: "A solicitação excede 18 MB." }, { status: 413 });
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch { return NextResponse.json({ error: "Envie um JSON válido." }, { status: 400 }); }

  let url: URL;
  try { url = validateInspectionUrl(clean(body.url, 1200)); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "URL inválida." }, { status: 400 }); }

  const deliverables = Array.isArray(body.deliverables)
    ? body.deliverables.filter((item): item is Deliverable => typeof item === "string" && ALLOWED.includes(item as Deliverable))
    : [];
  if (!deliverables.length) return NextResponse.json({ error: "Selecione pelo menos um entregável." }, { status: 400 });

  const siteAnalysis = safeObject(body.siteAnalysis);
  const screenshot = imageDataUrl(body.screenshotDataUrl);
  const references = Array.isArray(body.references) ? body.references.slice(0, 8).map((item) => {
    const reference = safeObject(item);
    return {
      id: clean(reference.id, 100), title: clean(reference.title, 180), url: clean(reference.url, 500),
      category: clean(reference.category, 100), pattern: clean(reference.pattern, 250),
      tags: Array.isArray(reference.tags) ? reference.tags.filter((tag) => typeof tag === "string").slice(0, 12) : [],
      notes: clean(reference.notes, 800),
      siteSnapshot: safeObject(reference.siteSnapshot),
      imageDataUrl: imageDataUrl(reference.imageDataUrl)
    };
  }) : [];

  const requestedMockupIds = Array.isArray(body.selectedMockups)
    ? body.selectedMockups.filter((item): item is string => typeof item === "string")
    : DEFAULT_MOCKUP_IDS;
  const selectedMockups = MOCKUP_CATALOG
    .filter((item) => requestedMockupIds.includes(item.id))
    .slice(0, 6);
  if (deliverables.includes("mockups") && selectedMockups.length === 0) {
    return NextResponse.json({ error: "Selecione ao menos uma aplicação para gerar mockups." }, { status: 400 });
  }

  try {
    const sharedInput = {
      url: url.toString(),
      deliverables,
      siteAnalysis,
      references,
      screenshot,
      refinementPrompt: clean(body.refinementPrompt, 1800),
      previousDirection: safeObject(body.previousDirection),
      previousLandingHtml: clean(body.previousLandingHtml, 18_000)
    };

    // Stage 1: audit the current company identity and external references.
    const auditResult = await callLanguageModel({ ...sharedInput, stage: "audit" });
    const audit = safeObject(auditResult);

    // Stage 2: redesign the identity using the audit as an intermediate brief.
    const brandResult = await callLanguageModel({ ...sharedInput, stage: "brand", brandAudit: audit });
    const profile = safeObject(brandResult.businessProfile);
    const opportunity = safeObject(brandResult.opportunity);
    const brand = safeObject(brandResult.brandDirection);
    const companyName = clean(profile.name, 160) || url.hostname.replace(/^www\./, "");
    const identityHtml = buildIdentityHtml(companyName, brand);

    // Stage 3: produce selected deliverables from the locked master identity.
    const needsProduction = deliverables.includes("landing") || deliverables.includes("mockups");
    const generated = needsProduction
      ? await callLanguageModel({
          ...sharedInput,
          stage: "deliverables",
          brandDirection: brand,
          selectedMockups: deliverables.includes("mockups") ? selectedMockups.map((item) => ({
            id: item.id, title: item.title, category: item.category,
            description: item.description, promptHint: item.promptHint
          })) : []
        })
      : { landingPage: { title: "", html: "" }, mockups: [] };
    const landing = safeObject(generated.landingPage);
    const landingHtml = deliverables.includes("landing") ? sanitizeLandingHtml(landing.html) : "";
    const warnings: string[] = [];
    const mockupImages: Array<{ id: string; title: string; dataUrl: string; prompt: string }> = [];

    if (deliverables.includes("mockups")) {
      const generatedSpecs = Array.isArray(generated.mockups) ? generated.mockups : [];
      const specs = selectedMockups.map((selected) => {
        const match = generatedSpecs.map((entry) => safeObject(entry)).find((entry) => clean(entry.id, 80) === selected.id);
        return {
          id: selected.id,
          title: selected.title,
          prompt: clean(match?.prompt, 1800) || selected.promptHint
        };
      });
      for (let index = 0; index < specs.length; index += 1) {
        const spec = specs[index];
        const palette = Array.isArray(brand.palette) ? brand.palette : [];
        const approvedLogo = clean(brand.logoSvg, 4200);
        const prompt = [
          "Create one premium, photorealistic brand identity application mockup. This is a redesign application for the real company, not a new unrelated brand. One scene only, no collage grid.",
          "Company: " + companyName + ".",
          "MASTER BRAND DIRECTION — LOCKED: " + clean(brand.idea ?? brand.positioning, 500) + ".",
          "Exact master palette (use these brand colors only; do not invent substitute brand colors): " + JSON.stringify(palette) + ".",
          "Master typography: " + JSON.stringify(brand.typography ?? {}) + ".",
          "Master logo concept: " + clean(brand.logoConcept, 400) + ".",
          "Master vector logo reference: " + approvedLogo + ". This is the current master redesign mark. Use it as the exact visual reference; do not invent a second logo. If the image model cannot reproduce small vector details, keep the mark simple and preserve its defining silhouette and geometry.",
          "Master graphic rules: " + JSON.stringify(brand.visualRules ?? []) + ".",
          "Art direction: " + clean(brand.artDirection, 650) + ". Image direction: " + clean(brand.imageryDirection, 400) + ".",
          "Selected object and scene: " + spec.title + " — " + spec.prompt + ".",
          "The object must be physically believable: correct construction, material thickness, texture, scale, lens perspective, natural contact shadows and studio/editorial lighting. The logo and print must look physically applied to the surface, not floating.",
          "Keep the brand composition coherent with the master identity. Neutral photography environment is allowed, but the designed object must use only the approved brand palette.",
          "No placeholder logos, alternate palettes, unrelated graphics, watermarks, misspelled company names or invented contact details. Avoid illegible small copy; leave negative space rather than fabricating it."
        ].join("\n");
        try {
          mockupImages.push({ id: spec.id, title: spec.title, dataUrl: await generateMockup(prompt), prompt });
        } catch (error) {
          const reason = error instanceof Error ? error.message : "falha na geração de imagem.";
          try {
            mockupImages.push({
              id: spec.id, title: spec.title,
              dataUrl: buildFallbackMockupSvg({ companyName, title: spec.title, brandDirection: brand }),
              prompt
            });
            warnings.push(spec.title + ": " + reason + " Foi criado um mockup vetorial local como alternativa; ele não é uma fotografia gerada por IA.");
          } catch (fallbackError) {
            warnings.push(spec.title + ": " + reason + " Falha também no mockup local: " + (fallbackError instanceof Error ? fallbackError.message : "erro desconhecido."));
          }
        }
      }
    }

    let pdfDataUrl = "";
    if (deliverables.includes("pdf")) {
      try {
        pdfDataUrl = await createPdf({
          companyName, businessProfile: profile, opportunity, brandDirection: brand,
          identityHtml: deliverables.includes("identity") ? identityHtml : "",
          landingHtml, mockups: mockupImages
        });
      } catch (error) { warnings.push("PDF não gerado: " + (error instanceof Error ? error.message : "falha ao renderizar PDF.")); }
    }
    return NextResponse.json({
      companyName, url: url.toString(), deliverables, businessProfile: profile, opportunity,
      brandDirection: brand, identityHtml: deliverables.includes("identity") ? identityHtml : "",
      landingHtml, mockups: mockupImages, pdfDataUrl, siteAnalysis,
      referenceIds: references.map((item) => item.id).filter(Boolean), mockupSelection: deliverables.includes("mockups") ? selectedMockups.map((item) => item.id) : [], warnings
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Não foi possível concluir a geração." }, { status: 502 });
  }
}
