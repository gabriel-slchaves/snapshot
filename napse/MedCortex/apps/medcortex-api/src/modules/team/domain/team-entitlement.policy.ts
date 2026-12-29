export type TeamSeatKind = "doctor" | "secretary";

export type TeamSeatLimits = {
  readonly maxDoctors: number;
  readonly maxSecretaries: number;
};

export type TeamSeatUsage = {
  readonly usedDoctors: number;
  readonly usedSecretaries: number;
};

export type TeamSeatDecision =
  | { readonly allowed: true }
  | {
      readonly allowed: false;
      readonly reason:
        | "entitlement_unavailable"
        | "doctor_limit_reached"
        | "secretary_limit_reached";
    };

function hasAvailableSeat(used: number, maximum: number) {
  return maximum < 0 || used < maximum;
}

export function evaluateTeamSeatChange({
  limits,
  usage,
  currentKind,
  requestedKind,
}: {
  readonly limits: TeamSeatLimits | null;
  readonly usage: TeamSeatUsage;
  readonly currentKind?: TeamSeatKind;
  readonly requestedKind: TeamSeatKind;
}): TeamSeatDecision {
  if (currentKind === requestedKind) {
    return { allowed: true };
  }

  if (!limits) {
    return { allowed: false, reason: "entitlement_unavailable" };
  }

  if (requestedKind === "doctor") {
    return hasAvailableSeat(usage.usedDoctors, limits.maxDoctors)
      ? { allowed: true }
      : { allowed: false, reason: "doctor_limit_reached" };
  }

  return hasAvailableSeat(usage.usedSecretaries, limits.maxSecretaries)
    ? { allowed: true }
    : { allowed: false, reason: "secretary_limit_reached" };
}
