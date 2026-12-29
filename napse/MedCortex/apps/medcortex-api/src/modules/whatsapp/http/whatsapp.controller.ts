import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Inject,
  Param,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import type { Request } from "express";
import { z } from "zod";
import { getRequestId } from "../../../common/http/request-id.middleware.js";
import { SkipResponseEnvelope } from "../../../common/http/skip-envelope.decorator.js";
import { batchQuerySchema } from "../../../common/validation/schemas.js";
import { ZodValidationPipe } from "../../../common/validation/zod.pipe.js";
import { HttpError } from "../../../errors.js";
import { AuditService } from "../../audit/audit.service.js";
import type { AuditEventInput } from "../../audit/audit.types.js";
import { AuthService } from "../../auth/application/auth.service.js";
import { RequiresAnyCapability } from "../../capabilities/capability.decorator.js";
import { extractSignatureHeader, WhatsAppService } from "../service.js";
import { WHATSAPP_SERVICE } from "../whatsapp.tokens.js";

const onboardingSessionBodySchema = z.object({
  clinicId: z.string().trim().min(1),
  clinicName: z.string().trim().nullable().optional(),
  provider: z.enum(["evolution", "meta"]).nullable().optional(),
});

const connectionStatusQuerySchema = z.object({
  clinicId: z.string().trim().min(1),
});

const completeOnboardingBodySchema = z.object({
  connectionId: z.string().trim().min(1),
  state: z.string().trim().min(1),
  authorizationCode: z.string().trim().nullable().optional(),
  accessToken: z.string().trim().nullable().optional(),
  businessAccountId: z.string().trim().nullable().optional(),
  wabaId: z.string().trim().nullable().optional(),
  phoneNumberId: z.string().trim().nullable().optional(),
  displayPhoneNumber: z.string().trim().nullable().optional(),
  verifiedName: z.string().trim().nullable().optional(),
  grantedScopes: z.array(z.string().trim()).nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).nullable().optional(),
  tokenExpiresAt: z.string().trim().nullable().optional(),
  tokenExpiresInSeconds: z.number().finite().positive().nullable().optional(),
});

const sendMessageBodySchema = z.object({
  sourceMessageId: z.string().trim().min(1),
  originJobId: z.string().trim().min(1),
  agentRunId: z.string().trim().min(1),
  text: z.string().trim().min(1),
});

type OnboardingSessionBody = z.infer<typeof onboardingSessionBodySchema>;
type ConnectionStatusQuery = z.infer<typeof connectionStatusQuerySchema>;
type CompleteOnboardingBody = z.infer<typeof completeOnboardingBodySchema>;
type BatchQuery = z.infer<typeof batchQuerySchema>;
type SendMessageBody = z.infer<typeof sendMessageBodySchema>;

function toUrlSearchParams(query: Record<string, unknown>) {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(query)) {
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item !== undefined && item !== null)
          params.append(key, String(item));
      }
      continue;
    }

    if (value !== undefined && value !== null) {
      params.set(key, String(value));
    }
  }

  return params;
}

function getRawBody(request: Request) {
  const rawBody = (request as Request & { rawBody?: Buffer }).rawBody;
  if (Buffer.isBuffer(rawBody)) return rawBody.toString("utf8");
  if (typeof rawBody === "string") return rawBody;
  if (request.body && typeof request.body === "object") {
    return JSON.stringify(request.body);
  }
  return "";
}

function requirePathParam(value: string | undefined, name: string) {
  const normalized = String(value || "").trim();
  if (!normalized) throw new HttpError(400, `${name} é obrigatório.`);
  return normalized;
}

function getTargetId(value: unknown) {
  if (
    typeof value !== "object" ||
    value === null ||
    !("id" in value) ||
    typeof value.id !== "string"
  ) {
    return undefined;
  }
  const normalized = value.id.trim();
  return normalized || undefined;
}

@Controller("whatsapp")
export class WhatsAppController {
  constructor(
    @Inject(WHATSAPP_SERVICE)
    private readonly whatsappService: WhatsAppService,
    @Inject(AuthService)
    private readonly authService: AuthService,
    private readonly audit: AuditService
  ) {}

  private cookieAuthorization(request: Request) {
    return `Bearer ${this.authService.getRequestSessionToken(request)}`;
  }

  private recordAudit(
    request: Request,
    input: Omit<AuditEventInput, "requestId">
  ) {
    return this.audit.record({
      ...input,
      requestId: getRequestId(request),
    });
  }

  @Post("connections/onboarding/session")
  @HttpCode(200)
  @RequiresAnyCapability("whatsapp_evolution", "whatsapp_meta")
  async startOnboardingSession(
    @Req() request: Request,
    @Body(new ZodValidationPipe(onboardingSessionBodySchema))
    body: OnboardingSessionBody
  ) {
    await this.authService.assertMutationRequest(request);
    const user = await this.authService.authenticateRequest(request);
    const result = await this.whatsappService.startOnboardingSession({
      authorizationHeader: this.cookieAuthorization(request),
      clinicId: body.clinicId,
      clinicName: body.clinicName ?? null,
      provider: body.provider ?? null,
    });
    const connectionId = getTargetId(result);
    await this.recordAudit(request, {
      domain: "integrations",
      action: "integrations.whatsapp_onboarding_started",
      outcome: "success",
      actorType: "user",
      actorId: user.id,
      clinicId: body.clinicId,
      targetType: "whatsapp_connection",
      ...(connectionId ? { targetId: connectionId } : {}),
    });
    return result;
  }

  @Get("connections/status")
  @RequiresAnyCapability("whatsapp_evolution", "whatsapp_meta")
  getConnectionStatus(
    @Req() request: Request,
    @Query(new ZodValidationPipe(connectionStatusQuerySchema))
    query: ConnectionStatusQuery
  ) {
    return this.whatsappService.getConnectionStatus({
      authorizationHeader: this.cookieAuthorization(request),
      clinicId: query.clinicId,
    });
  }

  @Post("connections/onboarding/complete")
  @HttpCode(200)
  @RequiresAnyCapability("whatsapp_evolution", "whatsapp_meta")
  async completeOnboarding(
    @Req() request: Request,
    @Body(new ZodValidationPipe(completeOnboardingBodySchema))
    body: CompleteOnboardingBody
  ) {
    await this.authService.assertMutationRequest(request);
    const user = await this.authService.authenticateRequest(request);
    const result = await this.whatsappService.completeOnboarding({
      authorizationHeader: this.cookieAuthorization(request),
      ...body,
    });
    await this.recordAudit(request, {
      domain: "integrations",
      action: "integrations.whatsapp_onboarding_completed",
      outcome: "success",
      actorType: "user",
      actorId: user.id,
      targetType: "whatsapp_connection",
      targetId: body.connectionId,
    });
    return result;
  }

  @Get("meta/webhook")
  @Header("Content-Type", "text/plain; charset=utf-8")
  @SkipResponseEnvelope()
  @RequiresAnyCapability("whatsapp_meta")
  verifyWebhookHandshake(@Query() query: Record<string, unknown>) {
    return this.whatsappService.verifyWebhookHandshake(
      toUrlSearchParams(query)
    );
  }

  @Post("meta/webhook")
  @HttpCode(200)
  @RequiresAnyCapability("whatsapp_meta")
  async ingestWebhook(@Req() request: Request) {
    const result = await this.whatsappService.ingestWebhook(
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

  @Post("_drain")
  @HttpCode(200)
  @RequiresAnyCapability("whatsapp_evolution", "whatsapp_meta")
  async drainWebhookQueue(
    @Req() request: Request,
    @Query(new ZodValidationPipe(batchQuerySchema)) query: BatchQuery
  ) {
    const result = await this.whatsappService.drainWebhookQueue({
      authorizationHeader: request.headers.authorization,
      batchSize: query.batchSize ?? null,
    });
    await this.recordAudit(request, {
      domain: "integrations",
      action: "integrations.whatsapp_webhook_queue_drained",
      outcome: "success",
      actorType: "system",
      actorId: "whatsapp-drain",
      targetType: "queue",
      targetId: "whatsapp-webhooks",
      metadata: { batchSize: query.batchSize ?? null },
    });
    return result;
  }

  @Post("agent/_drain")
  @HttpCode(200)
  @RequiresAnyCapability("ai_agent")
  async drainConversationQueue(
    @Req() request: Request,
    @Query(new ZodValidationPipe(batchQuerySchema)) query: BatchQuery
  ) {
    const result = await this.whatsappService.drainConversationQueue({
      authorizationHeader: request.headers.authorization,
      batchSize: query.batchSize ?? null,
    });
    await this.recordAudit(request, {
      domain: "agent",
      action: "agent.conversation_queue_drained",
      outcome: "success",
      actorType: "system",
      actorId: "agent-drain",
      targetType: "queue",
      targetId: "agent-conversations",
      metadata: { batchSize: query.batchSize ?? null },
    });
    return result;
  }

  @Post("messages/send")
  @HttpCode(200)
  @RequiresAnyCapability("whatsapp_evolution", "whatsapp_meta")
  async sendMessage(
    @Req() request: Request,
    @Body(new ZodValidationPipe(sendMessageBodySchema)) body: SendMessageBody
  ) {
    await this.authService.assertMutationRequest(request);
    const user = await this.authService.authenticateRequest(request);
    const message = await this.whatsappService.sendMessage({
      authorizationHeader: this.cookieAuthorization(request),
      ...body,
    });
    const messageId = getTargetId(message);
    await this.recordAudit(request, {
      domain: "agent",
      action: "agent.message_sent",
      outcome: "success",
      actorType: "user",
      actorId: user.id,
      targetType: "message",
      ...(messageId ? { targetId: messageId } : {}),
    });
    return { message };
  }
}
