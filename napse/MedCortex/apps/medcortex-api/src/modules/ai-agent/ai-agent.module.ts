import { Module } from "@nestjs/common";
import { AuditModule } from "../audit/audit.module.js";
import { ClinicOperationsModule } from "../clinic-operations/clinic-operations.module.js";
import {
  AGENT_TOOL_SERVICE,
  AgentToolService,
} from "./application/agent-tool.service.js";
import { AgentSafetyPolicy } from "./application/agent-safety-policy.js";

@Module({
  imports: [AuditModule, ClinicOperationsModule],
  providers: [
    AgentSafetyPolicy,
    AgentToolService,
    {
      provide: AGENT_TOOL_SERVICE,
      useExisting: AgentToolService,
    },
  ],
  exports: [AGENT_TOOL_SERVICE, AgentSafetyPolicy, AgentToolService],
})
export class AiAgentModule {}
