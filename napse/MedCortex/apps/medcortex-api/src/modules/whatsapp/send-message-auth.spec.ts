import { afterEach, describe, expect, it, vi } from "vitest";
import { config } from "../../config.js";
import { HttpError } from "../../errors.js";
import type { ConnectionRow, WhatsAppMessageRow } from "./shared.js";
import { WhatsAppService } from "./service.js";

const originalDrainToken = config.whatsappDrainToken;

afterEach(() => {
  Object.assign(config, { whatsappDrainToken: originalDrainToken });
});

function message(
  overrides: Partial<WhatsAppMessageRow> = {}
): WhatsAppMessageRow {
  const now = "2026-07-26T00:00:00.000Z";
  return {
    id: "message-1",
    clinic_id: "clinic-1",
    connection_id: "connection-1",
    provider: "evolution_api",
    provider_message_id: "provider-message-1",
    contact_wa_id: "5511999999999",
    from_me: false,
    message_type: "text",
    text_body: "Olá",
    provider_message_status: "delivered",
    provider_timestamp: now,
    conversation_category: null,
    pricing_payload: null,
    error_code: null,
    error_message: null,
    raw_json: {},
    received_at: now,
    created_at: now,
    updated_at: now,
    reply_to_message_id: null,
    origin_job_id: null,
    agent_run_id: null,
    send_state: null,
    ...overrides,
  };
}

function connection(overrides: Partial<ConnectionRow> = {}): ConnectionRow {
  const now = "2026-07-26T00:00:00.000Z";
  return {
    id: "connection-1",
    clinic_id: "clinic-1",
    provider: "evolution_api",
    operational_status: "active",
    onboarding_status: "completed",
    verification_status: "verified",
    webhook_status: "subscribed",
    business_account_id: null,
    waba_id: null,
    phone_number_id: "instance-1",
    display_phone_number: null,
    verified_name: null,
    onboarding_state: null,
    onboarding_started_at: null,
    last_error: null,
    last_event_code: null,
    last_event_message: null,
    last_event_at: null,
    last_webhook_at: null,
    connection_metadata: { evolutionInstanceName: "instance-1" },
    created_at: now,
    updated_at: now,
    deleted_at: null,
    ...overrides,
  };
}

function buildService(input?: {
  sourceMessage?: WhatsAppMessageRow;
  whatsappConnection?: ConnectionRow;
  existingOutbound?: WhatsAppMessageRow | null;
}) {
  const sourceMessage = input?.sourceMessage ?? message();
  const whatsappConnection = input?.whatsappConnection ?? connection();
  const existingOutbound =
    input?.existingOutbound === undefined
      ? message({
          id: "outbound-1",
          from_me: true,
          origin_job_id: "job-1",
          reply_to_message_id: sourceMessage.id,
        })
      : input.existingOutbound;
  const repository = {
    getMessageById: vi.fn().mockResolvedValue(sourceMessage),
    getConnectionById: vi.fn().mockResolvedValue(whatsappConnection),
    getOutboundByOriginJobId: vi.fn().mockResolvedValue(existingOutbound),
    upsertMessage: vi.fn(),
  };
  const identity = {
    authenticateAccessToken: vi.fn().mockResolvedValue({ id: "user-1" }),
    ensureClinicAccess: vi.fn().mockResolvedValue({
      role: "staff",
      is_admin: false,
    }),
  };
  const evolutionAdapter = {
    sendText: vi.fn(),
  };
  const service = new WhatsAppService(
    repository as never,
    identity as never,
    {} as never,
    {} as never,
    null,
    evolutionAdapter as never,
    {} as never,
    {} as never,
    {} as never,
    { error: vi.fn(), warn: vi.fn() } as never
  );

  return { evolutionAdapter, identity, repository, service };
}

const sendInput = {
  authorizationHeader: "Bearer session-token",
  sourceMessageId: "message-1",
  originJobId: "job-1",
  agentRunId: "agent-run-1",
  text: "Resposta",
};

describe("WhatsAppService authenticated send", () => {
  it("authorizes the user against the source clinic and preserves idempotency", async () => {
    const { evolutionAdapter, identity, repository, service } = buildService();

    await expect(service.sendMessage(sendInput)).resolves.toMatchObject({
      id: "outbound-1",
      origin_job_id: "job-1",
    });
    expect(identity.authenticateAccessToken).toHaveBeenCalledWith(
      "session-token"
    );
    expect(identity.ensureClinicAccess).toHaveBeenCalledWith(
      "user-1",
      "clinic-1"
    );
    expect(repository.getOutboundByOriginJobId).toHaveBeenCalledWith("job-1");
    expect(evolutionAdapter.sendText).not.toHaveBeenCalled();
  });

  it("rejects a missing session before looking up WhatsApp resources", async () => {
    const { repository, service } = buildService();

    await expect(
      service.sendMessage({ ...sendInput, authorizationHeader: null })
    ).rejects.toMatchObject({ statusCode: 401 });
    expect(repository.getMessageById).not.toHaveBeenCalled();
  });

  it("does not accept the internal drain secret as a user session", async () => {
    Object.assign(config, { whatsappDrainToken: "internal-drain-secret" });
    const { identity, repository, service } = buildService();
    identity.authenticateAccessToken.mockRejectedValue(
      new HttpError(401, "Sessão inválida.")
    );

    await expect(
      service.sendMessage({
        ...sendInput,
        authorizationHeader: "Bearer internal-drain-secret",
      })
    ).rejects.toMatchObject({ statusCode: 401 });
    expect(identity.authenticateAccessToken).toHaveBeenCalledWith(
      "internal-drain-secret"
    );
    expect(repository.getMessageById).not.toHaveBeenCalled();
  });

  it("rejects a user without access to the source clinic", async () => {
    const { identity, repository, service } = buildService();
    identity.ensureClinicAccess.mockRejectedValue(
      new HttpError(403, "Sem acesso à clínica.")
    );

    await expect(service.sendMessage(sendInput)).rejects.toMatchObject({
      statusCode: 403,
    });
    expect(repository.getOutboundByOriginJobId).not.toHaveBeenCalled();
  });

  it("rejects a message whose connection belongs to another clinic", async () => {
    const { evolutionAdapter, identity, repository, service } = buildService({
      whatsappConnection: connection({ clinic_id: "clinic-2" }),
    });

    await expect(service.sendMessage(sendInput)).rejects.toMatchObject({
      statusCode: 409,
    });
    expect(identity.ensureClinicAccess).not.toHaveBeenCalled();
    expect(repository.getOutboundByOriginJobId).not.toHaveBeenCalled();
    expect(evolutionAdapter.sendText).not.toHaveBeenCalled();
  });
});
