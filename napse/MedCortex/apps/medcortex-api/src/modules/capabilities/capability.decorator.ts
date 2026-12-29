import { SetMetadata } from "@nestjs/common";
import type { CapabilityKey } from "cortexos-contracts/capabilities";

export const REQUIRED_CAPABILITIES_METADATA = "medcortex:required-capabilities";

export const RequiresAnyCapability = (...capabilities: CapabilityKey[]) =>
  SetMetadata(REQUIRED_CAPABILITIES_METADATA, capabilities);
