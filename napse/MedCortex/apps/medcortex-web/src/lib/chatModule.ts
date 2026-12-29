import type { CapabilityKey } from "cortexos-contracts/capabilities";

type InternalModuleDescriptor = Readonly<{
  route: string;
  capability: CapabilityKey;
  experience: "conversation" | "configuration";
}>;

export const CHAT_MODULE = Object.freeze({
  route: "/chat",
  capability: "chat",
  experience: "conversation",
} satisfies InternalModuleDescriptor);

export const CORTEX_AI_MODULE = Object.freeze({
  route: "/cortexai",
  capability: "ai_agent",
  experience: "configuration",
} satisfies InternalModuleDescriptor);
