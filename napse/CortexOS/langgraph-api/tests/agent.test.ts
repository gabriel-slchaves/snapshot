import assert from "node:assert/strict";
import test from "node:test";

import { agent } from "../src/agent.js";
import type { CortexOSStateType } from "../src/state.js";

test("graph returns deterministic fallback output when OpenRouter is unavailable", async () => {
  process.env.OPENROUTER_API_KEY = "";
  process.env.OPENROUTER_BASE_URL = "http://127.0.0.1:1";

  const result = (await agent.invoke({
    input: "Criar um projeto para organizar ideias do cortexOS",
  })) as CortexOSStateType;

  assert.equal(result.output.category, "project");
  assert.equal(result.output.model_status, "fallback");
  assert.ok(result.output.summary.length > 0);
  assert.ok(result.output.next_steps.length > 0);
});
