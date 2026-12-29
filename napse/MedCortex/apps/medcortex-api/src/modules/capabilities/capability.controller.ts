import { Controller, Get, Param, Req } from "@nestjs/common";
import type { Request } from "express";
import { AuthService } from "../auth/application/auth.service.js";
import { CapabilityService } from "./capability.service.js";

@Controller("clinics/:clinicId/capabilities")
export class CapabilityController {
  constructor(
    private readonly auth: AuthService,
    private readonly capabilities: CapabilityService
  ) {}

  @Get()
  async getCapabilities(
    @Req() request: Request,
    @Param("clinicId") clinicId: string
  ) {
    await this.auth.resolveClinicRequestAccess(request, clinicId);
    return this.capabilities.getClinicCapabilities(clinicId);
  }
}
