import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Req,
} from "@nestjs/common";
import type { Request } from "express";
import {
  ONBOARDING_STATE_VERSION,
  onboardingStepSchema,
} from "cortexos-contracts/onboarding";
import { z } from "zod";
import { getRequestId } from "../../../common/http/request-id.middleware.js";
import {
  appointmentCreateSchema,
  appointmentUpdateSchema,
  clinicTimezoneSchema,
  patientCreateSchema,
  patientUpdateSchema,
  serviceCreateSchema,
  serviceUpdateSchema,
} from "../../../common/validation/clinic-operations.schemas.js";
import { ZodValidationPipe } from "../../../common/validation/zod.pipe.js";
import { AuditService } from "../../audit/audit.service.js";
import type { AuditEventInput } from "../../audit/audit.types.js";
import { AuthService } from "../../auth/application/auth.service.js";
import {
  CLINIC_OPERATIONS_PORT,
  type ClinicOperationsPort,
} from "../domain/clinic-operations.port.js";

const clinicDraftSchema = z.object({
  name: z.string().trim().min(2),
  phone: z.string().trim().nullable().optional(),
  desiredPlan: z.string().trim().min(1).nullable().optional(),
});
const patchSchema = z
  .record(z.string(), z.unknown())
  .superRefine((value, context) => {
    for (const field of [
      "onboarding_step",
      "onboarding_completed_at",
      "onboarding_version",
    ]) {
      if (!Object.prototype.hasOwnProperty.call(value, field)) continue;
      context.addIssue({
        code: "custom",
        path: [field],
        message:
          "Use a operação de transição do onboarding para alterar o progresso.",
      });
    }
    if (Object.prototype.hasOwnProperty.call(value, "timezone")) {
      const timezone = clinicTimezoneSchema.safeParse(value.timezone);
      if (!timezone.success) {
        context.addIssue({
          code: "custom",
          path: ["timezone"],
          message:
            timezone.error.issues[0]?.message || "Fuso horário inválido.",
        });
      }
    }
  });
const onboardingTransitionSchema = z.object({
  version: z.literal(ONBOARDING_STATE_VERSION),
  toStep: onboardingStepSchema,
  complete: z.boolean().optional(),
});
@Controller("clinics")
export class ClinicOperationsController {
  constructor(
    @Inject(AuthService) private readonly auth: AuthService,
    @Inject(CLINIC_OPERATIONS_PORT)
    private readonly clinics: ClinicOperationsPort,
    private readonly audit: AuditService
  ) {}

  private async access(
    request: Request,
    clinicId: string,
    mutate = false,
    requireManage = false
  ) {
    if (mutate) await this.auth.assertMutationRequest(request);
    return this.auth.resolveClinicRequestAccess(
      request,
      clinicId,
      requireManage
    );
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
  @Get()
  async list(@Req() request: Request) {
    const user = await this.auth.authenticateRequest(request);
    return this.clinics.listClinicsForUser(user.id);
  }
  @Post()
  async create(
    @Req() request: Request,
    @Body(new ZodValidationPipe(clinicDraftSchema))
    body: z.infer<typeof clinicDraftSchema>
  ) {
    await this.auth.assertMutationRequest(request);
    const user = await this.auth.authenticateRequest(request);
    return this.clinics.createClinicDraft(user.id, {
      name: body.name,
      phone: body.phone ?? null,
      desiredPlan: body.desiredPlan ?? null,
    });
  }
  @Get(":clinicId")
  async get(@Req() request: Request, @Param("clinicId") clinicId: string) {
    await this.access(request, clinicId);
    return this.clinics.getClinic(clinicId);
  }
  @Patch(":clinicId")
  async update(
    @Req() request: Request,
    @Param("clinicId") clinicId: string,
    @Body(new ZodValidationPipe(patchSchema)) body: Record<string, unknown>
  ) {
    await this.access(request, clinicId, true, true);
    return this.clinics.updateClinic(clinicId, body);
  }
  @Post(":clinicId/onboarding/transitions")
  async transitionOnboarding(
    @Req() request: Request,
    @Param("clinicId") clinicId: string,
    @Body(new ZodValidationPipe(onboardingTransitionSchema))
    body: z.infer<typeof onboardingTransitionSchema>
  ) {
    await this.access(request, clinicId, true, true);
    return this.clinics.transitionOnboarding(clinicId, body);
  }
  @Get(":clinicId/services")
  async services(@Req() request: Request, @Param("clinicId") clinicId: string) {
    await this.access(request, clinicId);
    return this.clinics.listServices(clinicId);
  }
  @Get(":clinicId/professionals")
  async professionals(
    @Req() request: Request,
    @Param("clinicId") clinicId: string
  ) {
    await this.access(request, clinicId);
    return this.clinics.listProfessionals(clinicId);
  }
  @Post(":clinicId/services")
  async createService(
    @Req() request: Request,
    @Param("clinicId") clinicId: string,
    @Body(new ZodValidationPipe(serviceCreateSchema))
    body: Record<string, unknown>
  ) {
    await this.access(request, clinicId, true, true);
    return this.clinics.createService(clinicId, body);
  }
  @Patch(":clinicId/services/:id")
  async updateService(
    @Req() request: Request,
    @Param("clinicId") clinicId: string,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(serviceUpdateSchema))
    body: Record<string, unknown>
  ) {
    await this.access(request, clinicId, true, true);
    return this.clinics.updateService(clinicId, id, body);
  }
  @Delete(":clinicId/services/:id")
  async deleteService(
    @Req() request: Request,
    @Param("clinicId") clinicId: string,
    @Param("id") id: string
  ) {
    await this.access(request, clinicId, true, true);
    const result = await this.clinics.deleteService(clinicId, id);
    return { deleted: true, ...result };
  }
  @Get(":clinicId/patients")
  async patients(@Req() request: Request, @Param("clinicId") clinicId: string) {
    await this.access(request, clinicId);
    return this.clinics.listPatients(clinicId);
  }
  @Post(":clinicId/patients")
  async createPatient(
    @Req() request: Request,
    @Param("clinicId") clinicId: string,
    @Body(new ZodValidationPipe(patientCreateSchema))
    body: Record<string, unknown>
  ) {
    await this.access(request, clinicId, true);
    return this.clinics.createPatient(clinicId, body);
  }
  @Patch(":clinicId/patients/:id")
  async updatePatient(
    @Req() request: Request,
    @Param("clinicId") clinicId: string,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(patientUpdateSchema))
    body: Record<string, unknown>
  ) {
    await this.access(request, clinicId, true);
    return this.clinics.updatePatient(clinicId, id, body);
  }
  @Delete(":clinicId/patients/:id")
  async deletePatient(
    @Req() request: Request,
    @Param("clinicId") clinicId: string,
    @Param("id") id: string
  ) {
    await this.access(request, clinicId, true);
    await this.clinics.deletePatient(clinicId, id);
    return { deleted: true };
  }
  @Get(":clinicId/appointments")
  async appointments(
    @Req() request: Request,
    @Param("clinicId") clinicId: string
  ) {
    await this.access(request, clinicId);
    return this.clinics.listAppointments(clinicId);
  }
  @Post(":clinicId/appointments")
  async createAppointment(
    @Req() request: Request,
    @Param("clinicId") clinicId: string,
    @Body(new ZodValidationPipe(appointmentCreateSchema))
    body: Record<string, unknown>
  ) {
    const access = await this.access(request, clinicId, true);
    const appointment = await this.clinics.createAppointment(clinicId, body);
    const appointmentId =
      typeof appointment.id === "string" && appointment.id.trim()
        ? appointment.id
        : undefined;
    await this.recordAudit(request, {
      domain: "scheduling",
      action: "scheduling.appointment_created",
      outcome: "success",
      actorType: "user",
      actorId: access.userId,
      clinicId,
      targetType: "appointment",
      ...(appointmentId ? { targetId: appointmentId } : {}),
      metadata: { changedFields: Object.keys(body).sort() },
    });
    return appointment;
  }
  @Patch(":clinicId/appointments/:id")
  async updateAppointment(
    @Req() request: Request,
    @Param("clinicId") clinicId: string,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(appointmentUpdateSchema))
    body: Record<string, unknown>
  ) {
    const access = await this.access(request, clinicId, true);
    const appointment = await this.clinics.updateAppointment(
      clinicId,
      id,
      body
    );
    await this.recordAudit(request, {
      domain: "scheduling",
      action: "scheduling.appointment_updated",
      outcome: "success",
      actorType: "user",
      actorId: access.userId,
      clinicId,
      targetType: "appointment",
      targetId: id,
      metadata: { changedFields: Object.keys(body).sort() },
    });
    return appointment;
  }
  @Delete(":clinicId/appointments/:id")
  async deleteAppointment(
    @Req() request: Request,
    @Param("clinicId") clinicId: string,
    @Param("id") id: string
  ) {
    const access = await this.access(request, clinicId, true);
    await this.clinics.deleteAppointment(clinicId, id);
    await this.recordAudit(request, {
      domain: "scheduling",
      action: "scheduling.appointment_deleted",
      outcome: "success",
      actorType: "user",
      actorId: access.userId,
      clinicId,
      targetType: "appointment",
      targetId: id,
    });
    return { deleted: true };
  }
  @Get(":clinicId/notifications")
  async notifications(
    @Req() request: Request,
    @Param("clinicId") clinicId: string
  ) {
    await this.access(request, clinicId);
    return this.clinics.listNotifications(clinicId);
  }
}
