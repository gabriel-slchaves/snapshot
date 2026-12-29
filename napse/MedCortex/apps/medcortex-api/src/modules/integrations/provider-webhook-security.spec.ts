import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MetaWebhookVerifier } from "../../integrations/meta/MetaWebhookVerifier.js";
import { config } from "../../config.js";
import { WhatsAppService } from "../whatsapp/service.js";
import { AsaasPaymentGatewayAdapter } from "./asaas/asaas-payment-gateway.adapter.js";
import { GoogleCalendarAdapter } from "./google-calendar/google-calendar.adapter.js";

const originalAsaasToken = config.asaasWebhookToken;
const originalGoogleToken = config.googleCalendarWebhookToken;
const originalEvolutionToken = config.evolutionWebhookToken;

afterEach(() => {
  Object.assign(config, {
    asaasWebhookToken: originalAsaasToken,
    googleCalendarWebhookToken: originalGoogleToken,
    evolutionWebhookToken: originalEvolutionToken,
  });
});

describe("provider webhook authentication and idempotency", () => {
  function whatsappService(metaSecret = "meta-secret") {
    const repository = { upsertWebhookEvents: vi.fn() };
    const service = new WhatsAppService(
      repository as never,
      {} as never,
      {} as never,
      new MetaWebhookVerifier(metaSecret),
      null,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      { error: vi.fn() } as never
    );
    return { repository, service };
  }

  it("rejects a Meta webhook before persistence when its HMAC is invalid", async () => {
    const { repository, service } = whatsappService();

    await expect(
      service.ingestWebhook('{"entry":[]}', "sha256=invalid")
    ).rejects.toMatchObject({ statusCode: 401 });
    expect(repository.upsertWebhookEvents).not.toHaveBeenCalled();
  });

  it("accepts a Meta webhook only with the HMAC of its exact raw body", async () => {
    const { repository, service } = whatsappService();
    const rawBody = '{"entry":[]}';
    const signature = `sha256=${createHmac("sha256", "meta-secret")
      .update(rawBody, "utf8")
      .digest("hex")}`;

    await expect(service.ingestWebhook(rawBody, signature)).resolves.toEqual({
      received: true,
      queued: 1,
    });
    expect(repository.upsertWebhookEvents).toHaveBeenCalledTimes(1);

    await expect(
      service.ingestWebhook(`${rawBody}\n`, signature)
    ).rejects.toMatchObject({ statusCode: 401 });
  });

  it("fails closed when the Meta webhook secret is absent", async () => {
    const { repository, service } = whatsappService("");

    await expect(
      service.ingestWebhook('{"entry":[]}', "sha256=unused")
    ).rejects.toMatchObject({ statusCode: 503 });
    expect(repository.upsertWebhookEvents).not.toHaveBeenCalled();
  });

  it("rejects an Evolution webhook before parsing when its token is invalid", async () => {
    Object.assign(config, { evolutionWebhookToken: "evolution-secret" });
    const { repository, service } = whatsappService();

    await expect(
      service.ingestEvolutionWebhook({
        rawBody: '{"event":"MESSAGES_UPSERT"}',
        headers: { "x-evolution-webhook-token": "wrong-secret" },
      })
    ).rejects.toMatchObject({ statusCode: 401 });
    expect(repository.upsertWebhookEvents).not.toHaveBeenCalled();
  });

  it.each([
    {
      name: "Bearer",
      headers: { authorization: "Bearer evolution-secret" },
    },
    {
      name: "dedicated header",
      headers: { "x-evolution-webhook-token": "evolution-secret" },
    },
  ])(
    "accepts an Evolution webhook authenticated by $name",
    async ({ headers }) => {
      Object.assign(config, { evolutionWebhookToken: "evolution-secret" });
      const { repository, service } = whatsappService();

      await expect(
        service.ingestEvolutionWebhook({
          rawBody: '{"event":"MESSAGES_UPSERT"}',
          headers,
        })
      ).resolves.toMatchObject({ received: true });
      expect(repository.upsertWebhookEvents).toHaveBeenCalledTimes(1);
    }
  );

  it.each([
    { headers: {} },
    { headers: { authorization: "Basic evolution-secret" } },
    {
      headers: {
        authorization: "Bearer evolution-secret",
        "x-evolution-webhook-token": "conflicting-secret",
      },
    },
  ])(
    "rejects missing, malformed or conflicting Evolution credentials",
    async ({ headers }) => {
      Object.assign(config, { evolutionWebhookToken: "evolution-secret" });
      const { repository, service } = whatsappService();

      await expect(
        service.ingestEvolutionWebhook({
          rawBody: '{"event":"MESSAGES_UPSERT"}',
          headers,
        })
      ).rejects.toMatchObject({ statusCode: 401 });
      expect(repository.upsertWebhookEvents).not.toHaveBeenCalled();
    }
  );

  it("rejects Asaas requests with an invalid token", async () => {
    Object.assign(config, { asaasWebhookToken: "asaas-secret" });
    const adapter = new AsaasPaymentGatewayAdapter();

    await expect(
      adapter.parseWebhookToProviderEvent(
        '{"id":"evt-1","event":"PAYMENT_RECEIVED"}',
        { "asaas-access-token": "wrong-secret" },
        "request-1"
      )
    ).rejects.toMatchObject({ statusCode: 401 });
  });

  it("derives the same Asaas event ID for a repeated provider delivery", async () => {
    Object.assign(config, { asaasWebhookToken: "asaas-secret" });
    const adapter = new AsaasPaymentGatewayAdapter();
    const rawBody = JSON.stringify({
      id: "evt-1",
      event: "PAYMENT_RECEIVED",
      payment: { id: "payment-1" },
    });

    const first = await adapter.parseWebhookToProviderEvent(
      rawBody,
      { authorization: "Bearer asaas-secret" },
      "request-1"
    );
    const repeated = await adapter.parseWebhookToProviderEvent(
      rawBody,
      { "asaas-access-token": "asaas-secret" },
      "request-2"
    );

    expect(repeated.providerEventId).toBe(first.providerEventId);
  });

  it("rejects Google Calendar requests with an invalid channel token", async () => {
    Object.assign(config, { googleCalendarWebhookToken: "google-secret" });
    const adapter = new GoogleCalendarAdapter();

    await expect(
      adapter.parseWebhook(
        "",
        {
          "x-goog-channel-token": "wrong-secret",
          "x-goog-channel-id": "channel-1",
          "x-goog-resource-id": "resource-1",
        },
        "request-1"
      )
    ).rejects.toMatchObject({ statusCode: 401 });
  });

  it("derives a stable Google Calendar idempotency key", async () => {
    Object.assign(config, { googleCalendarWebhookToken: "google-secret" });
    const adapter = new GoogleCalendarAdapter();
    const headers = {
      "x-goog-channel-token": "google-secret",
      "x-goog-channel-id": "channel-1",
      "x-goog-resource-id": "resource-1",
      "x-goog-resource-state": "exists",
    };

    const first = await adapter.parseWebhook("", headers, "request-1");
    const repeated = await adapter.parseWebhook("", headers, "request-2");

    expect(repeated.idempotencyKey).toBe(first.idempotencyKey);
    expect(repeated.idempotencyKey).toHaveLength(64);
  });
});
