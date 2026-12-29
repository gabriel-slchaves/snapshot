import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { MetaWebhookVerifier } from "./MetaWebhookVerifier.js";

function sign(secret: string, payload: string) {
  return `sha256=${createHmac("sha256", secret)
    .update(payload, "utf8")
    .digest("hex")}`;
}

describe("MetaWebhookVerifier", () => {
  it("accepts the HMAC of the exact raw request body", () => {
    const secret = "meta-app-secret";
    const rawBody = '{"object":"whatsapp_business_account","entry":[]}';
    const verifier = new MetaWebhookVerifier(secret);

    expect(verifier.verify(rawBody, sign(secret, rawBody))).toBe(true);
  });

  it("rejects a valid signature when the body was changed", () => {
    const secret = "meta-app-secret";
    const original = '{"event":"one"}';
    const verifier = new MetaWebhookVerifier(secret);

    expect(verifier.verify('{"event":"two"}', sign(secret, original))).toBe(
      false
    );
  });

  it("rejects missing and malformed signatures without throwing", () => {
    const verifier = new MetaWebhookVerifier("meta-app-secret");

    expect(verifier.verify("{}", undefined)).toBe(false);
    expect(verifier.verify("{}", "sha256=short")).toBe(false);
  });

  it("fails closed when the provider secret is absent", () => {
    const verifier = new MetaWebhookVerifier();

    expect(verifier.hasSecret()).toBe(false);
    expect(verifier.verify("{}", sign("unknown", "{}"))).toBe(false);
  });
});
