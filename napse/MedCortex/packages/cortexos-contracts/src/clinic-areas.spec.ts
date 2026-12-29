import { describe, expect, it } from "vitest";
import {
  normalizeClinicAreaId,
  normalizeClinicSpecialties,
} from "./clinic-areas.js";

describe("clinic area compatibility contract", () => {
  it.each([
    ["medicina", "medicina"],
    ["medicine", "medicina"],
    ["clínica geral", "medicina"],
    ["dermatologia", "medicina"],
    ["nutrition", "nutricao"],
    ["physical-therapy", "fisioterapia"],
  ] as const)("normalizes %s to %s", (legacy, canonical) => {
    expect(normalizeClinicAreaId(legacy)).toBe(canonical);
  });

  it("returns null for unknown areas instead of inventing a value", () => {
    expect(normalizeClinicAreaId("astrologia")).toBeNull();
  });

  it("canonicalizes, deduplicates and infers legacy specialties", () => {
    expect(
      normalizeClinicSpecialties({
        areaId: "medicina",
        legacyAreaId: "clinica_geral",
        specialties: ["Clinica geral", "cardiologia", "Cardiologia"],
      })
    ).toEqual(["Clínica Geral", "Cardiologia"]);
  });
});
