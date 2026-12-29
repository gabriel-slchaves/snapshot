import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { CapabilityKey } from "cortexos-contracts/capabilities";
import type { Request } from "express";
import { HttpError } from "../../errors.js";
import { REQUIRED_CAPABILITIES_METADATA } from "./capability.decorator.js";
import { CapabilityService } from "./capability.service.js";

function readClinicId(request: Request) {
  const candidates = [
    request.params?.clinicId,
    request.query?.clinicId,
    request.body?.clinicId,
  ];

  for (const candidate of candidates) {
    const value = String(candidate || "").trim();
    if (value) return value;
  }

  return undefined;
}

@Injectable()
export class CapabilityGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly capabilities: CapabilityService
  ) {}

  async canActivate(context: ExecutionContext) {
    const required = this.reflector.getAllAndOverride<CapabilityKey[]>(
      REQUIRED_CAPABILITIES_METADATA,
      [context.getHandler(), context.getClass()]
    );

    if (!required?.length) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const available = await this.capabilities.isAnyAvailable(
      required,
      readClinicId(request)
    );
    if (!available) {
      throw new HttpError(404, "Capacidade indisponível neste ambiente.");
    }

    return true;
  }
}
