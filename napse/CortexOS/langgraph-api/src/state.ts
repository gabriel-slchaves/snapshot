import { Annotation } from "@langchain/langgraph";

export type CortexOSCategory =
  | "idea"
  | "project"
  | "resource"
  | "task"
  | "note"
  | "unknown";

export type CortexOSOutput = {
  category: CortexOSCategory;
  summary: string;
  next_steps: string[];
  connections: string[];
  vault_target: string;
  model_status: "openrouter" | "fallback";
  error?: string;
};

export const categoryValues = [
  "idea",
  "project",
  "resource",
  "task",
  "note",
  "unknown",
] as const satisfies readonly CortexOSCategory[];

export const CortexOSState = Annotation.Root({
  input: Annotation<string>(),
  category: Annotation<CortexOSCategory>(),
  summary: Annotation<string>(),
  nextSteps: Annotation<string[]>(),
  output: Annotation<CortexOSOutput>(),
  modelStatus: Annotation<"openrouter" | "fallback">(),
  error: Annotation<string | undefined>(),
});

export type CortexOSStateType = typeof CortexOSState.State;
