import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHAT_MODULE, CORTEX_AI_MODULE } from "./chatModule.js";

describe("Chat module boundary", () => {
  it("keeps Chat conversation and CortexAI configuration separate", () => {
    expect(CHAT_MODULE).toEqual({
      route: "/chat",
      capability: "chat",
      experience: "conversation",
    });
    expect(CORTEX_AI_MODULE).toEqual({
      route: "/cortexai",
      capability: "ai_agent",
      experience: "configuration",
    });
    expect(CHAT_MODULE.route).not.toBe(CORTEX_AI_MODULE.route);
    expect(CHAT_MODULE.capability).not.toBe(CORTEX_AI_MODULE.capability);
  });

  it("does not couple the Chat page to onboarding prompt configuration", () => {
    const source = readFileSync(
      new URL("../pages/Chat.tsx", import.meta.url),
      "utf8"
    );
    expect(source).not.toContain("Step6AiConfig");
    expect(source).not.toContain("useCortexAIConfig");
    expect(source).not.toContain("localStorage");
    expect(source).not.toContain("sessionStorage");
  });
});
