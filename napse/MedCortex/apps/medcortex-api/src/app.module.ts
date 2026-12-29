import { Module } from "@nestjs/common";
import { AiAgentModule } from "./modules/ai-agent/ai-agent.module.js";
import { AuditModule } from "./modules/audit/audit.module.js";
import { AuthModule } from "./modules/auth/auth.module.js";
import { BillingModule } from "./modules/billing/billing.module.js";
import { CacheModule } from "./modules/cache/cache.module.js";
import { CapabilitiesModule } from "./modules/capabilities/capabilities.module.js";
import { CalendarModule } from "./modules/calendar/calendar.module.js";
import { ChatModule } from "./modules/chat/chat.module.js";
import { HealthModule } from "./modules/health/health.module.js";
import { IntegrationsModule } from "./modules/integrations/integrations.module.js";
import { QueueModule } from "./modules/queues/queue.module.js";
import { TeamModule } from "./modules/team/team.module.js";
import { WebhooksModule } from "./modules/webhooks/webhooks.module.js";
import { WhatsAppModule } from "./modules/whatsapp/whatsapp.module.js";
import { PostgresModule } from "./modules/persistence/postgres/postgres.module.js";
import { ClinicOperationsModule } from "./modules/clinic-operations/clinic-operations.module.js";
import { EventosModule } from "./modules/eventos/eventos.module.js";

@Module({
  imports: [
    PostgresModule,
    AuditModule,
    HealthModule,
    AuthModule,
    CapabilitiesModule,
    QueueModule,
    CacheModule,
    TeamModule,
    ClinicOperationsModule,
    EventosModule,
    IntegrationsModule,
    WhatsAppModule,
    AiAgentModule,
    ChatModule,
    BillingModule,
    CalendarModule,
    WebhooksModule,
  ],
})
export class AppModule {}
