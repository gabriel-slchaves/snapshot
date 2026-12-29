import { Injectable } from "@nestjs/common";
import {
  CAPABILITY_KEYS,
  type CapabilityKey,
  type CapabilityProviderHealth,
  type CapabilityState,
  type ClinicCapabilities,
} from "cortexos-contracts/capabilities";
import { config, getMetaEmbeddedSignupConfigIssues } from "../../config.js";
import { HttpError } from "../../errors.js";
import { PostgresDatabase } from "../persistence/postgres/postgres.database.js";
import {
  resolveCapabilityState,
  type CapabilityChecks,
} from "./capability.policy.js";

type ClinicPlanRow = {
  plan_key: string | null;
  entitlement_status: string | null;
};

const ACTIVE_ENTITLEMENT_STATUSES = new Set(["active", "trial", "trialing"]);

function normalized(value: string | null | undefined) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function providerHealth(
  value: CapabilityProviderHealth | undefined
): CapabilityProviderHealth {
  return value ?? "not_applicable";
}

@Injectable()
export class CapabilityService {
  constructor(private readonly db: PostgresDatabase) {}

  private runtimeChecks(
    key: CapabilityKey,
    entitlementStatus: string | null
  ): CapabilityChecks {
    const planEligible =
      key === "subscription_billing" ||
      !entitlementStatus ||
      ACTIVE_ENTITLEMENT_STATUSES.has(normalized(entitlementStatus));

    switch (key) {
      case "whatsapp_evolution":
        return {
          flagEnabled: config.capabilityFlags.whatsappEvolution,
          implemented: true,
          configured: Boolean(
            config.evolutionApiBaseUrl &&
              config.evolutionApiKey &&
              config.evolutionWebhookToken
          ),
          planEligible,
          providerHealth: providerHealth(
            config.capabilityProviderHealth.whatsappEvolution
          ),
        };
      case "whatsapp_meta":
        return {
          flagEnabled: config.capabilityFlags.whatsappMeta,
          implemented: true,
          configured: Boolean(
            getMetaEmbeddedSignupConfigIssues().length === 0 &&
              config.metaWebhookVerifyToken &&
              config.metaWebhookAppSecret &&
              config.whatsappTokenEncryptionKey
          ),
          planEligible,
          providerHealth: providerHealth(
            config.capabilityProviderHealth.whatsappMeta
          ),
        };
      case "ai_agent":
        return {
          flagEnabled: config.capabilityFlags.aiAgent,
          implemented: false,
          configured: Boolean(config.geminiApiKey),
          planEligible,
          providerHealth: providerHealth(
            config.capabilityProviderHealth.aiAgent
          ),
        };
      case "chat":
        return {
          flagEnabled: config.capabilityFlags.chat,
          implemented: true,
          configured: true,
          planEligible,
          providerHealth: "not_applicable",
        };
      case "finance":
        return {
          flagEnabled: config.capabilityFlags.finance,
          implemented: false,
          configured: true,
          planEligible,
          providerHealth: "not_applicable",
        };
      case "google_oauth":
        return {
          flagEnabled: config.capabilityFlags.googleOauth,
          implemented: false,
          configured: Boolean(
            config.googleCalendarClientId && config.googleCalendarClientSecret
          ),
          planEligible,
          providerHealth: providerHealth(
            config.capabilityProviderHealth.googleOauth
          ),
        };
      case "google_calendar_sync":
        return {
          flagEnabled: config.capabilityFlags.googleCalendarSync,
          implemented: false,
          configured: Boolean(
            config.googleCalendarClientId &&
              config.googleCalendarClientSecret &&
              config.googleCalendarWebhookToken
          ),
          planEligible,
          providerHealth: providerHealth(
            config.capabilityProviderHealth.googleCalendarSync
          ),
        };
      case "subscription_billing":
        return {
          flagEnabled: config.capabilityFlags.subscriptionBilling,
          implemented: true,
          configured: Boolean(config.asaasApiKey && config.asaasWebhookToken),
          planEligible,
          providerHealth: providerHealth(
            config.capabilityProviderHealth.subscriptionBilling
          ),
        };
    }
  }

  private buildStates(entitlementStatus: string | null) {
    return Object.fromEntries(
      CAPABILITY_KEYS.map(key => [
        key,
        resolveCapabilityState(key, this.runtimeChecks(key, entitlementStatus)),
      ])
    ) as Record<CapabilityKey, CapabilityState>;
  }

  async getClinicCapabilities(clinicId: string): Promise<ClinicCapabilities> {
    const result = await this.db.query<ClinicPlanRow>(
      `select coalesce(entitlement.plan_key, clinic.desired_plan) as plan_key,
              entitlement.status as entitlement_status
       from clinics clinic
       left join clinic_entitlements entitlement
         on entitlement.clinic_id = clinic.id
       where clinic.id = $1
       limit 1`,
      [clinicId]
    );
    const plan = result.rows[0];
    if (!plan) {
      throw new HttpError(404, "Clínica não encontrada.");
    }

    return {
      clinicId,
      environment: config.appEnvironment,
      plan: {
        key: plan.plan_key,
        status: plan.entitlement_status,
      },
      capabilities: this.buildStates(plan.entitlement_status),
    };
  }

  getGlobalCapabilities() {
    return this.buildStates(null);
  }

  async isAnyAvailable(
    keys: CapabilityKey[],
    clinicId?: string
  ): Promise<boolean> {
    const capabilities = clinicId
      ? (await this.getClinicCapabilities(clinicId)).capabilities
      : this.getGlobalCapabilities();

    return keys.some(key => capabilities[key].available);
  }
}
