import { describe, expect, it, vi } from "vitest";
import { PostgresMessagingAdapter } from "./postgres-messaging.adapter.js";

function messageInput(overrides: Record<string, unknown> = {}) {
  return {
    clinic_id: "clinic-1",
    connection_id: "connection-1",
    provider: "meta_cloud_api" as const,
    provider_message_id: "provider-message-1",
    contact_wa_id: "5511999999999",
    from_me: true,
    message_type: "text",
    text_body: "Ola",
    raw_json: {},
    received_at: "2026-05-26T00:00:00.000Z",
    ...overrides,
  };
}

describe("PostgresMessagingAdapter outbound idempotency", () => {
  it("deduplicates outbound drafts using origin_job_id before provider send", async () => {
    const query = vi.fn().mockResolvedValue({ rows: [{ id: "message-1" }] });
    const adapter = new PostgresMessagingAdapter({ query } as never);

    await adapter.upsertMessage(
      messageInput({ provider_message_id: null, origin_job_id: "job-1" })
    );

    expect(String(query.mock.calls[0][0])).toContain(
      "on conflict (origin_job_id) where origin_job_id is not null"
    );
  });

  it("deduplicates received/provider-status messages using provider message id", async () => {
    const query = vi.fn().mockResolvedValue({ rows: [{ id: "message-1" }] });
    const adapter = new PostgresMessagingAdapter({ query } as never);

    await adapter.upsertMessage(messageInput());

    expect(String(query.mock.calls[0][0])).toContain(
      "on conflict (connection_id,provider_message_id)"
    );
  });

  it("deduplicates provider webhook deliveries by their stable event hash", async () => {
    const query = vi.fn().mockResolvedValue({ rows: [] });
    const adapter = new PostgresMessagingAdapter({ query } as never);

    await adapter.upsertWebhookEvents([
      {
        connection_id: "connection-1",
        clinic_id: "clinic-1",
        provider: "meta_cloud_api",
        provider_object: "whatsapp_business_account",
        provider_event_hash: "event-hash-1",
        event_kind: "messages",
        payload: {},
        received_at: "2026-07-26T00:00:00.000Z",
      },
    ]);

    expect(String(query.mock.calls[0][0])).toContain(
      "on conflict (provider_event_hash) do nothing"
    );
    expect(query.mock.calls[0][1]).toContain("event-hash-1");
  });

  it.each([
    ["first writer", true],
    ["concurrent duplicate", false],
  ])(
    "atomically identifies the %s for an outbound job",
    async (_case, claimed) => {
      const query = vi.fn().mockResolvedValue({
        rows: [
          {
            id: "message-1",
            origin_job_id: "job-1",
            send_state: "dispatching",
            dispatch_claimed: claimed,
          },
        ],
      });
      const adapter = new PostgresMessagingAdapter({ query } as never);

      const result = await adapter.createOutboundDraft(
        messageInput({
          provider_message_id: null,
          origin_job_id: "job-1",
          send_state: "dispatching",
        })
      );

      expect(result).toEqual({
        message: {
          id: "message-1",
          origin_job_id: "job-1",
          send_state: "dispatching",
        },
        dispatchClaimed: claimed,
      });
      expect(result?.message).not.toHaveProperty("dispatch_claimed");
      const sql = String(query.mock.calls[0]?.[0]);
      expect(sql).toContain(
        "on conflict (origin_job_id) where origin_job_id is not null"
      );
      expect(sql).toContain("(xmax = 0) as dispatch_claimed");
    }
  );
});
