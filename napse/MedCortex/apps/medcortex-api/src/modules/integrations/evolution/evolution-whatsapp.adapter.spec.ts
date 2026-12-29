import { describe, expect, it, vi, afterEach } from "vitest";
import { HttpError } from "../../../errors.js";
import { EvolutionWhatsAppAdapter } from "./evolution-whatsapp.adapter.js";

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("EvolutionWhatsAppAdapter", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends apikey header and extracts key.id from sendText", async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ key: { id: "msg-1" } }));
    vi.stubGlobal("fetch", fetchMock);

    const adapter = new EvolutionWhatsAppAdapter({
      baseUrl: "https://evolution.example.com/",
      apiKey: "test-key",
    });

    const result = await adapter.sendText({
      instanceName: "cc-demo",
      number: "5511999999999",
      text: "Ola",
    });

    expect(result.providerMessageId).toBe("msg-1");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://evolution.example.com/message/sendText/cc-demo",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ apikey: "test-key" }),
        body: JSON.stringify({
          number: "5511999999999",
          text: "Ola",
        }),
      })
    );
  });

  it("creates a WHATSAPP-BAILEYS instance with QR enabled", async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({
        instance: "cc-demo",
        qrcode: { base64: "aW1hZ2U=" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const adapter = new EvolutionWhatsAppAdapter({
      baseUrl: "https://evolution.example.com",
      apiKey: "test-key",
    });

    const result = await adapter.createQrInstance({
      instanceName: "cc-demo",
    });

    expect(result.alreadyExists).toBe(false);
    expect(result.qrCode).toBe("data:image/png;base64,aW1hZ2U=");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://evolution.example.com/instance/create",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          instanceName: "cc-demo",
          integration: "WHATSAPP-BAILEYS",
          qrcode: true,
        }),
      })
    );
  });

  it("normalizes the QR returned by the connect endpoint", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({
          base64: "data:image/png;base64,aW1hZ2U=",
          pairingCode: "ABCD1234",
        })
      )
    );

    const adapter = new EvolutionWhatsAppAdapter({
      baseUrl: "https://evolution.example.com",
      apiKey: "test-key",
    });

    await expect(adapter.connectInstance("cc-demo")).resolves.toEqual({
      raw: {
        base64: "data:image/png;base64,aW1hZ2U=",
        pairingCode: "ABCD1234",
      },
      qrCode: "data:image/png;base64,aW1hZ2U=",
      pairingCode: "ABCD1234",
    });
  });

  it("configures the v2 webhook envelope with the MedCortex bearer token", async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ enabled: true }, 201));
    vi.stubGlobal("fetch", fetchMock);

    const adapter = new EvolutionWhatsAppAdapter({
      baseUrl: "https://evolution.example.com",
      apiKey: "test-key",
    });

    await adapter.setWebhook({
      instanceName: "cc-demo",
      url: "https://api.example.com/webhooks/evolution",
      token: "webhook-token",
      events: ["MESSAGES_UPSERT", "CONNECTION_UPDATE"],
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://evolution.example.com/webhook/set/cc-demo",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          webhook: {
            enabled: true,
            url: "https://api.example.com/webhooks/evolution",
            webhookByEvents: true,
            webhookBase64: false,
            headers: {
              authorization: "Bearer webhook-token",
              "Content-Type": "application/json",
            },
            events: ["MESSAGES_UPSERT", "CONNECTION_UPDATE"],
          },
        }),
      })
    );
  });

  it("maps upstream errors to public HttpError", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse({ message: "invalid" }, 401))
    );

    const adapter = new EvolutionWhatsAppAdapter({
      baseUrl: "https://evolution.example.com",
      apiKey: "test-key",
    });

    await expect(
      adapter.getConnectionState("cc-demo")
    ).rejects.toBeInstanceOf(HttpError);
  });
});
