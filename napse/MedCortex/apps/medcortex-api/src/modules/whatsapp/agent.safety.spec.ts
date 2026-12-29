import { describe, expect, it, vi } from "vitest";
import {
  AgentSafetyPolicy,
  CLINICAL_HANDOFF_REASON,
  CLINICAL_HANDOFF_REPLY,
} from "../ai-agent/application/agent-safety-policy.js";
import {
  processQueuedConversationJobs,
  type AgentRuntimeDependencies,
} from "./agent.js";

const OCCURRED_AT = "2026-08-07T13:00:00.000Z";

function createRuntime(sourceText: string, modelDecision = "ignore") {
  const job = {
    id: "job-a",
    source_message_id: "message-a",
    clinic_id: "11111111-1111-4111-8111-111111111111",
    connection_id: "connection-a",
    contact_wa_id: "5511999999999",
    attempt_count: 1,
  };
  const repository = {
    claimConversationJobs: vi.fn().mockResolvedValue([job]),
    getMessageById: vi.fn().mockResolvedValue({
      id: "message-a",
      text_body: sourceText,
    }),
    listConversationHistory: vi.fn().mockResolvedValue([]),
    getClinicAssistantPrompt: vi
      .fn()
      .mockResolvedValue(
        "Ajude somente com agendamento e informações operacionais."
      ),
    createAgentRun: vi.fn().mockResolvedValue({ id: "run-a" }),
    updateAgentRun: vi.fn().mockResolvedValue(undefined),
    markConversationJobCompleted: vi.fn().mockResolvedValue(undefined),
    markConversationJobFailed: vi.fn().mockResolvedValue(undefined),
    markConversationJobCancelled: vi.fn().mockResolvedValue(undefined),
    upsertMessage: vi.fn(),
  };
  const generateContent = vi.fn().mockResolvedValue({
    candidates: [
      {
        content: {
          parts: [{ text: JSON.stringify({ decision: modelDecision }) }],
        },
      },
    ],
  });
  const dependencies = {
    repository,
    graphClient: {},
    aiModelProvider: { generateContent },
    safetyPolicy: new AgentSafetyPolicy(),
    crypto: {},
    graphVersion: "v23.0",
    geminiApiKey: "local-test-key",
    agentModel: "test-model",
    historyLimit: 10,
    fetchFn: vi.fn(),
    now: () => new Date(OCCURRED_AT),
    randomUUID: () => "worker-a",
    log: { warn: vi.fn(), error: vi.fn() },
  } as unknown as AgentRuntimeDependencies;

  return { dependencies, generateContent, job, repository };
}

describe("WhatsApp pre-model clinical handoff", () => {
  it("persists a human handoff and completes the job without model or outbound send", async () => {
    const { dependencies, generateContent, job, repository } = createRuntime(
      "Você pode interpretar meu exame?"
    );

    await expect(processQueuedConversationJobs(dependencies, 1)).resolves.toBe(
      1
    );

    expect(generateContent).not.toHaveBeenCalled();
    expect(repository.upsertMessage).not.toHaveBeenCalled();
    expect(repository.updateAgentRun).toHaveBeenCalledWith("run-a", {
      decision: "handoff",
      response_payload: { reasonCode: CLINICAL_HANDOFF_REASON },
      reply_text: CLINICAL_HANDOFF_REPLY,
      handoff_reason: CLINICAL_HANDOFF_REASON,
      error_message: null,
      completed_at: OCCURRED_AT,
    });
    expect(repository.markConversationJobCompleted).toHaveBeenCalledWith(
      job.id,
      OCCURRED_AT
    );
    expect(repository.markConversationJobFailed).not.toHaveBeenCalled();
  });

  it("keeps the model prompt as a secondary fail-safe for allowed messages", async () => {
    const { dependencies, generateContent, repository } = createRuntime(
      "Quero marcar uma consulta.",
      "ignore"
    );

    await processQueuedConversationJobs(dependencies, 1);

    expect(generateContent).toHaveBeenCalledOnce();
    const requestPayload = generateContent.mock.calls[0]?.[1] as {
      systemInstruction: { parts: Array<{ text: string }> };
    };
    const instruction = requestPayload.systemInstruction.parts[0]?.text ?? "";
    expect(instruction).toContain("É proibido diagnosticar");
    expect(instruction).toContain("avaliar urgência");
    expect(instruction).toContain("escolha sempre handoff");
    expect(repository.markConversationJobCompleted).toHaveBeenCalled();
  });
});
