import { Global, Module } from "@nestjs/common";

import { PostgresModule } from "../persistence/postgres/postgres.module.js";
import { AuditService } from "./audit.service.js";

@Global()
@Module({
  imports: [PostgresModule],
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
