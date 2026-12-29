import { Global, Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { AuthModule } from "../auth/auth.module.js";
import { CapabilityController } from "./capability.controller.js";
import { CapabilityGuard } from "./capability.guard.js";
import { CapabilityService } from "./capability.service.js";

@Global()
@Module({
  imports: [AuthModule],
  controllers: [CapabilityController],
  providers: [
    CapabilityService,
    {
      provide: APP_GUARD,
      useClass: CapabilityGuard,
    },
  ],
  exports: [CapabilityService],
})
export class CapabilitiesModule {}
