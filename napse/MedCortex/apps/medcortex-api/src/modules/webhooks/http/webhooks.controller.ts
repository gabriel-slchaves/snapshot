import { Inject, Controller, Param, Post, Req, HttpCode } from "@nestjs/common";
import type { Request } from "express";
import { getRequestId } from "../../../common/http/request-id.middleware.js";
import { AuditService } from "../../audit/audit.service.js";
import type { AuditEventInput } from "../../audit/audit.types.js";
import { BillingModuleService } from "../../billing/application/billing.service.js";
import { RequiresAnyCapability } from "../../capabilities/capability.decorator.js";
import {
  CALENDAR_PROVIDER,
  type CalendarProviderPort,
} from "../../integrations/google-calendar/calendar-provider.port.js";
import {
  QUEUE_PUBLISHER,
  type QueuePublisherPort,
} from "../../queues/queue.publisher.js";
import type { WhatsAppService } from "../../whatsapp/service.js";
import { WHATSAPP_SERVICE } from "../../whatsapp/whatsapp.tokens.js";

function getRawBody(request: Request) {
  const rawBody = (request as Request & { rawBody?: Buffer }).rawBody;
  if (Buffer.isBuffer(rawBody)) return rawBody.toString("utf8");
  if (typeof rawBody === "string") return rawBody;
  if (request.body && typeof request.body === "object") {
    return JSON.stringify(request.body);
  }
  return "";
}

function extractSignatureHeader(
  headers: Record<string, string | string[] | undefined>
) {
  const primary = headers["x-hub-signature-256"];
  const fallback = headers["x-hub-signature"];
  const value = Array.isArray(primary)
    ? primary[0]
    : primary || (Array.isArray(fallback) ? fallback[0] : fallback);
  const normalized = String(value || "").trim();
  return normalized || undefined;
}

@Controller("webhooks")
export class WebhooksController {
  constructor(
    @Inject(WHATSAPP_SERVICE)
    private readonly whatsAppService: WhatsAppService,
    @Inject(BillingModuleService)
    private readonly billingService: BillingModuleService,
    @Inject(CALENDAR_PROVIDER)
    private readonly calendarProvider: CalendarProviderPort,
    @Inject(QUEUE_PUBLISHER)
    private readonly queuePublisher: QueuePublisherPort,
    private readonly audit: AuditService
  ) {}

  private recordAudit(
    request: Request,
    input: Omit<AuditEventInput, "requestId">
  ) {
    return this.audit.record({
      ...input,
      requestId: getRequestId(request),
    });
  }

  @Post("meta")
  @HttpCode(200)
  @RequiresAnyCapability("whatsapp_meta")
  async receiveMeta(@Req() request: Request) {
    const result = await this.whatsAppService.ingestWebhook(
      getRawBody(request),
      extractSignatureHeader(request.headers)
    );
    await this.recordAudit(request, {
      domain: "integrations",
      action: "integrations.meta_webhook_received",
      outcome: "success",
      actorType: "provider",
      actorId: "meta",
      targetType: "webhook",
    });
    return result;
  }

  @Post("evolution")
  @HttpCode(200)
  @RequiresAnyCapability("whatsapp_evolution")
  async receiveEvolution(@Req() request: Request) {
    const result = await this.whatsAppService.ingestEvolutionWebhook({
      rawBody: getRawBody(request),
      headers: request.headers,
    });
    await this.recordAudit(request, {
      domain: "integrations",
      action: "integrations.evolution_webhook_received",
      outcome: "success",
      actorType: "provider",
      actorId: "evolution",
      targetType: "webhook",
    });
    return result;
  }

  @Post("evolution/:eventSlug")
  @HttpCode(200)
  @RequiresAnyCapability("whatsapp_evolution")
  async receiveEvolutionEvent(
    @Req() request: Request,
    @Param("eventSlug") eventSlug: string
  ) {
    const result = await this.whatsAppService.ingestEvolutionWebhook({
      rawBody: getRawBody(request),
      headers: request.headers,
      eventSlug,
    });
    await this.recordAudit(request, {
      domain: "integrations",
      action: "integrations.evolution_webhook_received",
      outcome: "success",
      actorType: "provider",
      actorId: "evolution",
      targetType: "webhook",
      metadata: { eventRoute: "provider_named_event" },
    });
    return result;
  }

  @Post("asaas")
  @HttpCode(200)
  @RequiresAnyCapability("subscription_billing")
  async receiveAsaas(@Req() request: Request) {
    const result = await this.billingService.ingestProviderWebhook({
      provider: "asaas",
      rawBody: getRawBody(request),
      headers: request.headers,
      requestId: getRequestId(request),
    });
    await this.recordAudit(request, {
      domain: "finance",
      action: "finance.asaas_webhook_received",
      outcome: "success",
      actorType: "provider",
      actorId: "asaas",
      targetType: "webhook",
    });
    return result;
  }

  @Post("google-calendar")
  @HttpCode(200)
  @RequiresAnyCapability("google_calendar_sync")
  async receiveGoogleCalendar(@Req() request: Request) {
    const event = await this.calendarProvider.parseWebhook(
      getRawBody(request),
      request.headers,
      getRequestId(request)
    );
    const queued = await this.queuePublisher.publishEvent(
      "calendar-sync-events",
      event
    );
    const result = { received: true, queued };
    await this.recordAudit(request, {
      domain: "integrations",
      action: "integrations.google_calendar_webhook_received",
      outcome: "success",
      actorType: "provider",
      actorId: "google_calendar",
      targetType: "webhook",
    });
    return result;
  }
}
