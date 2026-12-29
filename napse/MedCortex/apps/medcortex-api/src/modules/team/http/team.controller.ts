import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Req,
} from "@nestjs/common";
import type { Request } from "express";
import { z } from "zod";
import { getRequestId } from "../../../common/http/request-id.middleware.js";
import {
  createTeamMemberSchema,
  updateTeamMemberSchema,
} from "../../../common/validation/team-member.schemas.js";
import { ZodValidationPipe } from "../../../common/validation/zod.pipe.js";
import { HttpError } from "../../../errors.js";
import { AuditService } from "../../audit/audit.service.js";
import type { AuditEventInput } from "../../audit/audit.types.js";
import { AuthService } from "../../auth/application/auth.service.js";
import { TeamModuleService } from "../service.js";

const updatePlanBodySchema = z.object({
  planId: z.string().trim().min(1),
});

type CreateMemberBody = z.infer<typeof createTeamMemberSchema>;
type UpdateMemberBody = z.infer<typeof updateTeamMemberSchema>;
type UpdatePlanBody = z.infer<typeof updatePlanBodySchema>;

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

@Controller("team/clinics/:clinicId")
export class TeamController {
  constructor(
    @Inject(AuthService)
    private readonly authService: AuthService,
    @Inject(TeamModuleService)
    private readonly teamService: TeamModuleService,
    private readonly audit: AuditService
  ) {}

  private async getUserId(request: Request) {
    const user = await this.authService.authenticateRequest(request);
    return user.id;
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

  @Get("plans")
  async listPlans(
    @Req() request: Request,
    @Param("clinicId") clinicId: string
  ) {
    return this.teamService.listPlans(
      requirePathParam(clinicId, "clinicId"),
      await this.getUserId(request)
    );
  }

  @Patch("plan")
  async updatePlan(
    @Req() request: Request,
    @Param("clinicId") clinicId: string,
    @Body(new ZodValidationPipe(updatePlanBodySchema)) body: UpdatePlanBody
  ) {
    await this.authService.assertMutationRequest(request);
    const normalizedClinicId = requirePathParam(clinicId, "clinicId");
    const userId = await this.getUserId(request);
    const result = await this.teamService.updatePlan(
      normalizedClinicId,
      userId,
      body.planId
    );
    await this.recordAudit(request, {
      domain: "team",
      action: "team.plan_updated",
      outcome: "success",
      actorType: "user",
      actorId: userId,
      clinicId: normalizedClinicId,
      targetType: "clinic",
      targetId: normalizedClinicId,
      metadata: { planId: body.planId },
    });
    return result;
  }

  @Get("members")
  async listMembers(
    @Req() request: Request,
    @Param("clinicId") clinicId: string
  ) {
    return this.teamService.listMembers(
      requirePathParam(clinicId, "clinicId"),
      await this.getUserId(request)
    );
  }

  @Post("members")
  async createMember(
    @Req() request: Request,
    @Param("clinicId") clinicId: string,
    @Body(new ZodValidationPipe(createTeamMemberSchema)) body: CreateMemberBody
  ) {
    await this.authService.assertMutationRequest(request);
    const normalizedClinicId = requirePathParam(clinicId, "clinicId");
    const userId = await this.getUserId(request);
    const member = await this.teamService.createMember(
      normalizedClinicId,
      userId,
      {
        fullName: body.fullName,
        email: body.email,
        accessLevel: body.accessLevel,
        areaId: body.areaId ?? null,
        specialties: body.specialties,
        licenseCode: body.licenseCode ?? null,
      }
    );
    const memberId = getTargetId(member);
    await this.recordAudit(request, {
      domain: "team",
      action: "team.member_created",
      outcome: "success",
      actorType: "user",
      actorId: userId,
      clinicId: normalizedClinicId,
      targetType: "team_member",
      ...(memberId ? { targetId: memberId } : {}),
      metadata: { accessLevel: body.accessLevel },
    });

    return { member };
  }

  @Patch("members/:memberId")
  async updateMember(
    @Req() request: Request,
    @Param("clinicId") clinicId: string,
    @Param("memberId") memberId: string,
    @Body(new ZodValidationPipe(updateTeamMemberSchema)) body: UpdateMemberBody
  ) {
    await this.authService.assertMutationRequest(request);
    const normalizedClinicId = requirePathParam(clinicId, "clinicId");
    const normalizedMemberId = requirePathParam(memberId, "memberId");
    const userId = await this.getUserId(request);
    const member = await this.teamService.updateMember(
      normalizedClinicId,
      normalizedMemberId,
      userId,
      {
        fullName: body.fullName,
        accessLevel: body.accessLevel,
        areaId: body.areaId ?? null,
        specialties: body.specialties,
        licenseCode: body.licenseCode ?? null,
      }
    );
    await this.recordAudit(request, {
      domain: "team",
      action: "team.member_updated",
      outcome: "success",
      actorType: "user",
      actorId: userId,
      clinicId: normalizedClinicId,
      targetType: "team_member",
      targetId: normalizedMemberId,
      metadata: { changedFields: Object.keys(body).sort() },
    });

    return { member };
  }
}
