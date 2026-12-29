import { describe, expect, it, vi } from "vitest";
import { AgentSafetyPolicy } from "../ai-agent/application/agent-safety-policy.js";
import {
  sendOfficialWhatsAppMessage,
  type AgentRuntimeDependencies,
} from "./agent.js";

const OCCURRED_AT = "2026-08-07T13:00:00.000Z";

function createRuntime() {
  let outbound: Record<string, unknown> | null = null;
  const sourceMessage = {
    id: "message-inbound",
    clinic_id: "11111111-1111-4111-8111-111111111111",
    connection_id: "connection-a",
    contact_wa_id: "5511999999999",
    provider_message_id: "provider-inbound",
    from_me: false,
  };
  const repository = {
    getMessageById: vi.fn().mockResolvedValue(sourceMessage),
    getConnectionById: vi.fn().mockResolvedValue({
      id: "connection-a",
      phone_number_id: "phone-number-a",
    }),
    getConnectionCredentials: vi.fn().mockResolvedValue({
      encrypted_access_token: "encrypted-token",
    }),
    createOutboundDraft: vi.fn(async (input: Record<string, unknown>) => {
      if (!outbound) {
        outbound = {
          id: "message-outbound",
          ...input,
          provider_message_id: null,
          send_state: "dispatching",
        };
        return { message: outbound, dispatchClaimed: true };
      }
      return { message: outbound, dispatchClaimed: false };
    }),
    upsertMessage: vi.fn(async (input: Record<string, unknown>) => {
      outbound = { id: "message-outbound", ...input };
      return outbound;
    }),
  };
  const sendTextMessage = vi.fn().mockResolvedValue({
    providerMessageId: "provider-outbound",
    raw: { messages: [{ id: "provider-outbound" }] },
  });
  const dependencies = {
    repository,
    graphClient: { sendTextMessage },
    aiModelProvider: {},
    safetyPolicy: new AgentSafetyPolicy(),
    crypto: { decrypt: vi.fn().mockReturnValue("access-token") },
    graphVersion: "v23.0",
    geminiApiKey: "local-test-key",
    agentModel: "test-model",
    historyLimit: 10,
    fetchFn: vi.fn(),
    now: () => new Date(OCCURRED_AT),
    randomUUID: () => "worker-a",
    log: { warn: vi.fn(), error: vi.fn() },
  } as unknown as AgentRuntimeDependencies;

  return { dependencies, repository, sendTextMessage };
}

describe("WhatsApp outbound reliability", () => {
  it("sends once for concurrent delivery and provider retry of the same job", async () => {
    const { dependencies, repository, sendTextMessage } = createRuntime();
    const input = {
      sourceMessageId: "message-inbound",
      originJobId: "job-a",
      agentRunId: "run-a",
      text: "Sua consulta foi agendada.",
    };

    await Promise.all([
      sendOfficialWhatsAppMessage(dependencies, input),
      sendOfficialWhatsAppMessage(dependencies, input),
    ]);
    await sendOfficialWhatsAppMessage(dependencies, input);

    expect(repository.createOutboundDraft).toHaveBeenCalledTimes(3);
    expect(sendTextMessage).toHaveBeenCalledOnce();
    expect(repository.upsertMessage).toHaveBeenCalledOnce();
    expect(repository.upsertMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        origin_job_id: "job-a",
        provider_message_id: "provider-outbound",
        send_state: "sent",
      })
    );
  });
});
