import { Module } from "@nestjs/common";
import { AiAgentModule } from "./modules/ai-agent/ai-agent.module.js";
import { AuthModule } from "./modules/auth/auth.module.js";
import { BillingModule } from "./modules/billing/billing.module.js";
import { CacheModule } from "./modules/cache/cache.module.js";
import { CalendarModule } from "./modules/calendar/calendar.module.js";
import { HealthModule } from "./modules/health/health.module.js";
import { IntegrationsModule } from "./modules/integrations/integrations.module.js";
import { QueueModule } from "./modules/queues/queue.module.js";
import { TeamModule } from "./modules/team/team.module.js";
import { WebhooksModule } from "./modules/webhooks/webhooks.module.js";
import { WhatsAppModule } from "./modules/whatsapp/whatsapp.module.js";
import { PostgresModule } from "./modules/persistence/postgres/postgres.module.js";
import { ClinicOperationsModule } from "./modules/clinic-operations/clinic-operations.module.js";

@Module({
  imports: [
    PostgresModule,
    HealthModule,
    AuthModule,
    IntegrationsModule,
    QueueModule,
    CacheModule,
    TeamModule,
    ClinicOperationsModule,
    WhatsAppModule,
    AiAgentModule,
    BillingModule,
    CalendarModule,
    WebhooksModule,
  ],
})
export class AppModule {}
