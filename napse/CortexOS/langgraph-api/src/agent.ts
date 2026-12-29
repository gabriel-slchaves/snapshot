import { END, START, StateGraph } from "@langchain/langgraph";

import { classifyInput, structureInput } from "./nodes.js";
import {
  CortexOSState,
  type CortexOSOutput,
  type CortexOSStateType,
} from "./state.js";

export function buildGraph() {
  return new StateGraph(CortexOSState)
    .addNode("classify", classifyInput)
    .addNode("structure", structureInput)
    .addEdge(START, "classify")
    .addEdge("classify", "structure")
    .addEdge("structure", END)
    .compile();
}

export const agent = buildGraph();

export async function runCortexOS(input: string): Promise<CortexOSOutput> {
  const state = (await agent.invoke({ input })) as CortexOSStateType;

  if (!state.output) {
    throw new Error("LangGraph finished without output");
  }

  return state.output;
}
