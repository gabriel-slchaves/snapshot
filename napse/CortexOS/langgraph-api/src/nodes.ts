import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { ChatOpenRouter } from "@langchain/openrouter";

import {
  type CortexOSCategory,
  type CortexOSOutput,
  type CortexOSStateType,
  categoryValues,
} from "./state.js";

const categoryHints: Record<CortexOSCategory, readonly string[]> = {
  project: ["projeto", "project", "entrega", "roadmap", "kanban", "milestone"],
  task: ["tarefa", "task", "todo", "fazer", "prazo", "deadline"],
  resource: ["link", "arquivo", "file", "referencia", "resource", "pdf", "template"],
  note: ["nota", "note", "anotacao", "diario", "registro"],
  idea: ["ideia", "idea", "conceito", "brainstorm", "hipotese"],
  unknown: [],
};

const categoryPriority: readonly CortexOSCategory[] = [
  "project",
  "task",
  "resource",
  "note",
  "idea",
  "unknown",
];

const systemPrompt = `Voce e o estruturador do cortexOS.
Classifique a entrada do usuario e transforme-a em uma estrutura acionavel.
Responda somente JSON valido com estas chaves:
category: uma de idea, project, resource, task, note, unknown
summary: resumo curto em portugues
next_steps: lista com 3 a 5 proximos passos praticos
connections: lista curta de ideias, arquivos, areas ou projetos relacionados
vault_target: destino sugerido no vault, por exemplo Inbox, Vault/Ideias ou Work/Projetos ativos`;

export function classifyInput(state: CortexOSStateType): Partial<CortexOSStateType> {
  const text = (state.input ?? "").toLowerCase();
  const scores = Object.fromEntries(
    categoryValues.map((category) => [
      category,
      categoryHints[category].filter((hint) => text.includes(hint)).length,
    ]),
  ) as Record<CortexOSCategory, number>;

  let category = categoryPriority.reduce((best, current) =>
    scores[current] > scores[best] ? current : best,
  );

  if (scores[category] === 0) {
    category = text.split(/\s+/).filter(Boolean).length > 6 ? "idea" : "unknown";
  }

  return { category };
}

export async function structureInput(
  state: CortexOSStateType,
): Promise<Partial<CortexOSStateType>> {
  const text = (state.input ?? "").trim();
  const category = state.category ?? "unknown";
  const fallback = fallbackStructure(text, category);
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();

  try {
    if (!apiKey) {
      const output: CortexOSOutput = {
        ...fallback,
        model_status: "fallback",
        error: "OPENROUTER_API_KEY is not configured",
      };

      return graphUpdate(output);
    }

    const llm = new ChatOpenRouter({
      model: process.env.OPENROUTER_MODEL ?? "openai/gpt-oss-20b:free",
      apiKey,
      baseURL: process.env.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1",
      temperature: 0.1,
      maxTokens: 700,
      siteName: process.env.OPENROUTER_SITE_NAME ?? "cortexOS",
      siteUrl: process.env.OPENROUTER_SITE_URL ?? "http://localhost:8123",
    });

    const response = await llm.invoke([
      new SystemMessage(systemPrompt),
      new HumanMessage(
        `Entrada:\n${text}\n\nCategoria inicial sugerida: ${category}`,
      ),
    ]);

    const parsed = parseJsonResponse(messageContentToText(response.content));
    const output = normalizeOutput(parsed, fallback);
    output.model_status = "openrouter";

    return graphUpdate(output);
  } catch (error) {
    const output: CortexOSOutput = {
      ...fallback,
      model_status: "fallback",
      error: error instanceof Error ? `${error.name}: ${error.message}` : String(error),
    };

    return graphUpdate(output);
  }
}

function graphUpdate(output: CortexOSOutput): Partial<CortexOSStateType> {
  return {
    category: output.category,
    summary: output.summary,
    nextSteps: output.next_steps,
    modelStatus: output.model_status,
    error: output.error,
    output,
  };
}

function parseJsonResponse(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();

  try {
    return JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    const match = trimmed.match(/\{[\s\S]*\}/);
    if (!match) {
      throw new Error("OpenRouter response did not contain JSON");
    }
    return JSON.parse(match[0]) as Record<string, unknown>;
  }
}

function normalizeOutput(
  parsed: Record<string, unknown>,
  fallback: CortexOSOutput,
): CortexOSOutput {
  const parsedCategory = parsed.category;
  const category = isCategory(parsedCategory) ? parsedCategory : fallback.category;
  const summary = asText(parsed.summary) || fallback.summary;
  const nextSteps = asStringList(parsed.next_steps);
  const connections = asStringList(parsed.connections);
  const vaultTarget = asText(parsed.vault_target) || fallback.vault_target;

  return {
    category,
    summary,
    next_steps: nextSteps.length > 0 ? nextSteps.slice(0, 5) : fallback.next_steps,
    connections:
      connections.length > 0 ? connections.slice(0, 6) : fallback.connections,
    vault_target: vaultTarget,
    model_status: fallback.model_status,
  };
}

function fallbackStructure(
  text: string,
  category: CortexOSCategory,
): CortexOSOutput {
  const vaultTargetByCategory: Record<CortexOSCategory, string> = {
    idea: "Vault/Ideias",
    project: "Work/Projetos ativos",
    resource: "Vault/Recursos",
    task: "Work/Tarefas",
    note: "Vault/Notas",
    unknown: "Inbox",
  };

  return {
    category,
    summary: summarize(text),
    next_steps: [
      "Salvar a entrada no Inbox do cortexOS.",
      "Adicionar tags e contexto minimo para busca futura.",
      "Conectar com projetos, recursos ou areas existentes.",
      "Decidir se vira projeto, tarefa, nota ou recurso arquivado.",
    ],
    connections: ["Inbox", "Vault", "Work"],
    vault_target: vaultTargetByCategory[category],
    model_status: "fallback",
  };
}

function summarize(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) {
    return "Entrada vazia.";
  }
  return clean.length <= 180 ? clean : `${clean.slice(0, 177).trimEnd()}...`;
}

function asText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function asStringList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.map(String).map((item) => item.trim()).filter(Boolean)
    : [];
}

function isCategory(value: unknown): value is CortexOSCategory {
  return typeof value === "string" && categoryValues.includes(value as CortexOSCategory);
}

function messageContentToText(content: unknown): string {
  if (typeof content === "string") {
    return content;
  }

  if (Array.isArray(content)) {
    return content
      .map((block) => {
        if (typeof block === "string") {
          return block;
        }
        if (
          block &&
          typeof block === "object" &&
          "text" in block &&
          typeof block.text === "string"
        ) {
          return block.text;
        }
        return "";
      })
      .filter(Boolean)
      .join("\n");
  }

  return String(content ?? "");
}
