import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  Post,
  Req,
  Res,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { z } from "zod";
import { getRequestId } from "../../../common/http/request-id.middleware.js";
import { config } from "../../../config.js";
import { HttpError } from "../../../errors.js";
import { AuditService } from "../../audit/audit.service.js";
import type { AuditEventInput } from "../../audit/audit.types.js";
import { invitationSchema } from "../../../common/validation/team-member.schemas.js";
import { ZodValidationPipe } from "../../../common/validation/zod.pipe.js";
import { AuthService } from "../application/auth.service.js";
import type { IssuedSession } from "../../identity-access/domain/identity-access.port.js";

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8),
});
const signupSchema = loginSchema.extend({
  fullName: z.string().trim().min(2),
  whatsappE164: z.string().trim().nullable().optional(),
  termsAcceptedAt: z.string().datetime(),
});
const bootstrapSchema = loginSchema.extend({
  fullName: z.string().trim().min(2),
  clinicName: z.string().trim().min(2),
  termsAcceptedAt: z.string().datetime().nullable().optional(),
});
const tokenPasswordSchema = z.object({
  token: z.string().trim().min(20),
  password: z.string().min(8),
});
const resetRequestSchema = z.object({ email: z.string().trim().email() });

function cookieOptions() {
  return {
    httpOnly: true,
    secure: config.appEnvironment !== "local",
    sameSite: "lax" as const,
    path: "/",
    maxAge: config.sessionTtlHours * 60 * 60 * 1000,
  };
}

function getClientIp(request: Request) {
  return request.ip;
}

@Controller("auth")
export class AuthController {
  constructor(
    @Inject(AuthService)
    private readonly auth: AuthService,
    private readonly audit: AuditService
  ) {}

  private establish(response: Response, session: IssuedSession) {
    response.cookie(config.sessionCookieName, session.token, cookieOptions());
    response.cookie(config.csrfCookieName, session.csrfToken, {
      ...cookieOptions(),
      httpOnly: false,
    });
    return {
      user: session.user,
      memberships: session.memberships,
      expiresAt: session.expiresAt,
    };
  }

  private async recordAudit(
    request: Request,
    input: Omit<AuditEventInput, "requestId">
  ): Promise<void> {
    await this.audit.record({
      ...input,
      requestId: getRequestId(request),
    });
  }

  @Post("signup")
  async signup(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body(new ZodValidationPipe(signupSchema))
    body: z.infer<typeof signupSchema>
  ) {
    const issued = await this.auth
      .port()
      .signup(body, request.headers["user-agent"], getClientIp(request));
    await this.recordAudit(request, {
      domain: "auth",
      action: "auth.signup",
      outcome: "success",
      actorType: "user",
      actorId: issued.user.id,
      clinicId: issued.memberships[0]?.clinicId,
      targetType: "user",
      targetId: issued.user.id,
    });
    return this.establish(response, issued);
  }

  @Post("bootstrap")
  async bootstrap(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body(new ZodValidationPipe(bootstrapSchema))
    body: z.infer<typeof bootstrapSchema>
  ) {
    const bootstrapToken = String(
      request.headers["x-bootstrap-token"] || ""
    ).trim();
    const issued = await this.auth.port().bootstrapAdmin({
      bootstrapToken,
      ...body,
    });
    await this.recordAudit(request, {
      domain: "auth",
      action: "auth.bootstrap",
      outcome: "success",
      actorType: "user",
      actorId: issued.user.id,
      clinicId: issued.memberships[0]?.clinicId,
      targetType: "user",
      targetId: issued.user.id,
    });
    return this.establish(response, issued);
  }

  @Post("login")
  @HttpCode(200)
  async login(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body(new ZodValidationPipe(loginSchema)) body: z.infer<typeof loginSchema>
  ) {
    try {
      const issued = await this.auth
        .port()
        .login(
          body.email,
          body.password,
          request.headers["user-agent"],
          request.ip
        );
      await this.recordAudit(request, {
        domain: "auth",
        action: "auth.login",
        outcome: "success",
        actorType: "user",
        actorId: issued.user.id,
        clinicId: issued.memberships[0]?.clinicId,
        targetType: "user",
        targetId: issued.user.id,
      });
      return this.establish(response, issued);
    } catch (error) {
      try {
        await this.recordAudit(request, {
          domain: "auth",
          action: "auth.login",
          outcome: "denied",
          actorType: "anonymous",
          metadata: {
            reasonCode:
              error instanceof HttpError && error.statusCode === 401
                ? "invalid_credentials"
                : "login_failed",
          },
        });
      } catch {}
      throw error;
    }
  }

  @Get("session")
  async session(@Req() request: Request) {
    return this.auth
      .port()
      .getSession(this.auth.getRequestSessionToken(request));
  }

  @Post("logout")
  @HttpCode(204)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response
  ) {
    await this.auth.assertMutationRequest(request);
    const user = await this.auth.authenticateRequest(request);
    await this.auth.port().logout(this.auth.getRequestSessionToken(request));
    await this.recordAudit(request, {
      domain: "auth",
      action: "auth.logout",
      outcome: "success",
      actorType: "user",
      actorId: user.id,
      targetType: "session",
    });
    response.clearCookie(config.sessionCookieName, cookieOptions());
    response.clearCookie(config.csrfCookieName, {
      ...cookieOptions(),
      httpOnly: false,
    });
  }

  @Post("invitations")
  async invite(
    @Req() request: Request,
    @Body(new ZodValidationPipe(invitationSchema))
    body: z.infer<typeof invitationSchema>
  ) {
    await this.auth.assertMutationRequest(request);
    const user = await this.auth.authenticateRequest(request);
    const member = await this.auth
      .port()
      .createClinicMember(body.clinicId, user.id, {
        fullName: body.fullName,
        email: body.email,
        accessLevel: body.accessLevel,
        areaId: body.areaId ?? null,
        specialties: body.specialties,
        licenseCode: body.licenseCode ?? null,
      });
    const memberId =
      typeof member === "object" &&
      member !== null &&
      "id" in member &&
      typeof member.id === "string" &&
      member.id.trim().length > 0
        ? member.id
        : undefined;
    await this.recordAudit(request, {
      domain: "team",
      action: "team.member_invited",
      outcome: "success",
      actorType: "user",
      actorId: user.id,
      clinicId: body.clinicId,
      targetType: "team_member",
      ...(memberId ? { targetId: memberId } : {}),
    });
    return { member };
  }

  @Post("invitations/accept")
  @HttpCode(204)
  async acceptInvitation(
    @Req() request: Request,
    @Body(new ZodValidationPipe(tokenPasswordSchema))
    body: z.infer<typeof tokenPasswordSchema>
  ) {
    const result = await this.auth
      .port()
      .acceptInvitation(body.token, body.password);
    await this.recordAudit(request, {
      domain: "auth",
      action: "auth.invitation_accepted",
      outcome: "success",
      actorType: "anonymous",
      targetType: "invitation",
    });
    return result;
  }

  @Post("password-reset/request")
  @HttpCode(202)
  async requestReset(
    @Req() request: Request,
    @Body(new ZodValidationPipe(resetRequestSchema))
    body: z.infer<typeof resetRequestSchema>
  ) {
    const result = await this.auth.port().requestPasswordReset(body.email);
    await this.recordAudit(request, {
      domain: "auth",
      action: "auth.password_reset_requested",
      outcome: "success",
      actorType: "anonymous",
      targetType: "password_reset",
    });
    return result;
  }

  @Post("password-reset/confirm")
  @HttpCode(204)
  async resetPassword(
    @Req() request: Request,
    @Body(new ZodValidationPipe(tokenPasswordSchema))
    body: z.infer<typeof tokenPasswordSchema>
  ) {
    const result = await this.auth
      .port()
      .resetPassword(body.token, body.password);
    await this.recordAudit(request, {
      domain: "auth",
      action: "auth.password_reset_completed",
      outcome: "success",
      actorType: "anonymous",
      targetType: "password_reset",
    });
    return result;
  }

  @Post("sessions/:id/revoke")
  @HttpCode(204)
  async revoke(@Req() request: Request, @Param("id") sessionId: string) {
    await this.auth.assertMutationRequest(request);
    const user = await this.auth.authenticateRequest(request);
    const result = await this.auth.port().revokeSession(sessionId, user.id);
    await this.recordAudit(request, {
      domain: "auth",
      action: "auth.session_revoked",
      outcome: "success",
      actorType: "user",
      actorId: user.id,
      targetType: "session",
      targetId: sessionId,
    });
    return result;
  }
}
