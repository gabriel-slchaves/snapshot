import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import {
  SCHEDULING_PORT,
  type SchedulingPort,
} from "./application/scheduling.port.js";
import { SchedulingUseCases } from "./application/scheduling.use-cases.js";
import { CLINIC_OPERATIONS_PORT } from "./domain/clinic-operations.port.js";
import { ClinicOperationsController } from "./http/clinic-operations.controller.js";
import { PostgresClinicOperationsAdapter } from "./infrastructure/postgres-clinic-operations.adapter.js";

@Module({
  imports: [AuthModule],
  controllers: [ClinicOperationsController],
  providers: [
    PostgresClinicOperationsAdapter,
    {
      provide: CLINIC_OPERATIONS_PORT,
      useExisting: PostgresClinicOperationsAdapter,
    },
    {
      provide: SCHEDULING_PORT,
      useExisting: PostgresClinicOperationsAdapter,
    },
    {
      provide: SchedulingUseCases,
      useFactory: (port: SchedulingPort) => new SchedulingUseCases(port),
      inject: [SCHEDULING_PORT],
    },
  ],
  exports: [CLINIC_OPERATIONS_PORT, SCHEDULING_PORT, SchedulingUseCases],
})
export class ClinicOperationsModule {}
