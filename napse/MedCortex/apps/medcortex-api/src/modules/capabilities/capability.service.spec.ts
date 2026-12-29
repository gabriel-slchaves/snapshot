import { afterEach, describe, expect, it } from "vitest";
import { config } from "../../config.js";
import { CapabilityService } from "./capability.service.js";

const originalCapabilityFlags = {
  whatsappEvolution: config.capabilityFlags.whatsappEvolution,
  whatsappMeta: config.capabilityFlags.whatsappMeta,
  chat: config.capabilityFlags.chat,
};

afterEach(() => {
  Object.assign(config.capabilityFlags, originalCapabilityFlags);
});

describe("CapabilityService WhatsApp provider flags", () => {
  it("keeps Evolution and Meta flags independent in both directions", () => {
    const service = new CapabilityService({} as never);

    Object.assign(config.capabilityFlags, {
      whatsappEvolution: true,
      whatsappMeta: false,
    });
    const evolutionPrimary = service.getGlobalCapabilities();
    expect(evolutionPrimary.whatsapp_evolution.checks.flagEnabled).toBe(true);
    expect(evolutionPrimary.whatsapp_meta.checks.flagEnabled).toBe(false);

    Object.assign(config.capabilityFlags, {
      whatsappEvolution: false,
      whatsappMeta: true,
    });
    const metaFallback = service.getGlobalCapabilities();
    expect(metaFallback.whatsapp_evolution.checks.flagEnabled).toBe(false);
    expect(metaFallback.whatsapp_meta.checks.flagEnabled).toBe(true);
  });

  it("exposes the dedicated Chat surface only when its flag is enabled", () => {
    const service = new CapabilityService({} as never);

    config.capabilityFlags.chat = false;
    expect(service.getGlobalCapabilities().chat).toMatchObject({
      available: false,
      reason: "disabled_by_flag",
      checks: { implemented: true },
    });

    config.capabilityFlags.chat = true;
    expect(service.getGlobalCapabilities().chat).toMatchObject({
      available: true,
      reason: "enabled",
      checks: { implemented: true },
    });
  });
});
