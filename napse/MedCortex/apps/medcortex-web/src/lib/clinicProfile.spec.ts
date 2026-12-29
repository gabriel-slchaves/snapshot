import { describe, expect, it } from "vitest";
import {
  createClinicProfileDraft,
  normalizeClinicProfile,
  validateClinicProfile,
} from "./clinicProfile";

describe("clinic profile", () => {
  it("normalizes persisted values at the domain boundary", () => {
    expect(
      normalizeClinicProfile(
        createClinicProfileDraft({
          name: "  Clínica Central  ",
          phone: "  (11) 99999-0000  ",
          address: "  Rua das Flores, 10  ",
          city: "  São Paulo  ",
          state: "sp",
        })
      )
    ).toEqual({
      name: "Clínica Central",
      phone: "(11) 99999-0000",
      address: "Rua das Flores, 10",
      city: "São Paulo",
      state: "SP",
    });
  });

  it("maps empty optional values to null", () => {
    expect(
      normalizeClinicProfile(
        createClinicProfileDraft({ name: "Clínica Central" })
      )
    ).toEqual({
      name: "Clínica Central",
      phone: null,
      address: null,
      city: null,
      state: null,
    });
  });

  it("requires a valid clinic name", () => {
    expect(
      validateClinicProfile(createClinicProfileDraft({ name: "A" }))
    ).toMatch(/nome de clínica/i);
  });

  it("validates phone and state when provided", () => {
    expect(
      validateClinicProfile(
        createClinicProfileDraft({
          name: "Clínica Central",
          phone: "123",
        })
      )
    ).toMatch(/telefone válido/i);
    expect(
      validateClinicProfile(
        createClinicProfileDraft({
          name: "Clínica Central",
          state: "São Paulo",
        })
      )
    ).toMatch(/UF/i);
  });
});
