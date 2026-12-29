import { describe, expect, it, vi } from "vitest";
import { HttpError } from "../../../errors.js";
import { PostgresBillingAdapter } from "./postgres-billing.adapter.js";

const baseSubscription = {
  clinicId: "clinic-1",
  provider: "asaas" as const,
  status: "trialing" as const,
};

describe("PostgresBillingAdapter subscription idempotency", () => {
  it("uses checkout session as the first idempotency key", async () => {
    const query = vi.fn().mockResolvedValue({ rows: [{ id: "sub-1" }] });
    const adapter = new PostgresBillingAdapter({ query } as never);

    await adapter.upsertSubscription({
      ...baseSubscription,
      providerCheckoutSessionId: "checkout-1",
    });

    expect(String(query.mock.calls[0][0])).toContain(
      "on conflict (provider,provider_checkout_session_id)"
    );
  });

  it("merges a later checkout value into an existing provider subscription", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce({ rows: [{ id: "sub-1" }] })
      .mockResolvedValueOnce({ rows: [{ id: "sub-1" }] });
    const adapter = new PostgresBillingAdapter({ query } as never);

    await adapter.upsertSubscription({
      ...baseSubscription,
      providerSubscriptionId: "remote-sub-1",
      providerCheckoutSessionId: "checkout-1",
    });

    expect(String(query.mock.calls[1][0])).toContain(
      "on conflict (provider,provider_subscription_id)"
    );
  });

  it("rejects subscriptions without a provider idempotency identifier", async () => {
    const adapter = new PostgresBillingAdapter({ query: vi.fn() } as never);

    await expect(adapter.upsertSubscription(baseSubscription)).rejects.toBeInstanceOf(
      HttpError
    );
  });

  it("deduplicates repeated billing webhooks by provider event ID", async () => {
    const query = vi.fn().mockResolvedValue({ rows: [{ id: "event-1" }] });
    const adapter = new PostgresBillingAdapter({ query } as never);

    await adapter.recordBillingEvent({
      provider: "asaas",
      providerEventId: "provider-event-1",
      eventType: "PAYMENT_RECEIVED",
      clinicId: "clinic-1",
      providerCustomerId: "customer-1",
      providerSubscriptionId: "subscription-1",
      providerInvoiceId: "payment-1",
      externalReference: "clinic-1",
      normalizedStatus: "active",
      occurredAt: "2026-07-26T00:00:00.000Z",
      payload: {},
    });

    expect(String(query.mock.calls[0][0])).toContain(
      "on conflict (provider,provider_event_id)"
    );
    expect(query.mock.calls[0][1]).toContain("provider-event-1");
  });
});
