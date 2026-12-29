import { getCsrfHeaders } from "@/lib/authApi";
import { getInternalServiceUrl } from "@/lib/internalServiceOrigin";
import {
  ONBOARDING_STATE_VERSION,
  type OnboardingStep,
} from "cortexos-contracts/onboarding";

async function request<T>(path: string, init?: RequestInit) {
  const headers = new Headers(init?.headers);
  headers.set("Content-Type", "application/json");
  if (init?.method && init.method !== "GET") {
    Object.entries(getCsrfHeaders()).forEach(([key, value]) =>
      headers.set(key, value)
    );
  }
  const response = await fetch(getInternalServiceUrl("clinics", path), {
    ...init,
    credentials: "include",
    headers,
  });
  const payload = await response.json().catch(() => ({}));
  const value = payload?.ok === true ? payload.data : payload;
  if (!response.ok || payload?.ok === false) {
    throw new Error(
      payload?.error?.message || "Nao foi possivel carregar dados da clinica."
    );
  }
  return value as T;
}

type ReadRequestOptions = Pick<RequestInit, "signal">;

export const listMyClinics = (options?: ReadRequestOptions) =>
  request<Array<Record<string, any>>>("", options);
export const createClinicDraft = (input: Record<string, unknown>) =>
  request<Record<string, any>>("", {
    method: "POST",
    body: JSON.stringify(input),
  });
export const getClinic = (clinicId: string, options?: ReadRequestOptions) =>
  request<Record<string, any>>(`/${encodeURIComponent(clinicId)}`, options);
export const updateClinic = (
  clinicId: string,
  input: Record<string, unknown>
) =>
  request<Record<string, any>>(`/${encodeURIComponent(clinicId)}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
export const transitionOnboarding = (
  clinicId: string,
  input: { toStep: OnboardingStep; complete?: boolean }
) =>
  request<{
    version: number;
    step: OnboardingStep;
    completedAt: string | null;
    changed: boolean;
  }>(`/${encodeURIComponent(clinicId)}/onboarding/transitions`, {
    method: "POST",
    body: JSON.stringify({
      version: ONBOARDING_STATE_VERSION,
      toStep: input.toStep,
      complete: Boolean(input.complete),
    }),
  });
export const listServices = (clinicId: string) =>
  request<Array<Record<string, any>>>(
    `/${encodeURIComponent(clinicId)}/services`
  );
export const listProfessionals = (clinicId: string) =>
  request<Array<{ id: string; name: string; role: "owner" | "doctor" }>>(
    `/${encodeURIComponent(clinicId)}/professionals`
  );
export const createService = (
  clinicId: string,
  input: Record<string, unknown>
) =>
  request<Record<string, any>>(`/${encodeURIComponent(clinicId)}/services`, {
    method: "POST",
    body: JSON.stringify(input),
  });
export const updateService = (
  clinicId: string,
  id: string,
  input: Record<string, unknown>
) =>
  request<Record<string, any>>(
    `/${encodeURIComponent(clinicId)}/services/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify(input) }
  );
export const deleteService = (clinicId: string, id: string) =>
  request<{ deleted: true; linkedAppointments: number }>(
    `/${encodeURIComponent(clinicId)}/services/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
export const listPatients = (clinicId: string) =>
  request<Array<Record<string, any>>>(
    `/${encodeURIComponent(clinicId)}/patients`
  );
export const createPatient = (
  clinicId: string,
  input: Record<string, unknown>
) =>
  request<Record<string, any>>(`/${encodeURIComponent(clinicId)}/patients`, {
    method: "POST",
    body: JSON.stringify(input),
  });
export const updatePatient = (
  clinicId: string,
  id: string,
  input: Record<string, unknown>
) =>
  request<Record<string, any>>(
    `/${encodeURIComponent(clinicId)}/patients/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify(input) }
  );
export const deletePatient = (clinicId: string, id: string) =>
  request<{ deleted: true }>(
    `/${encodeURIComponent(clinicId)}/patients/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
export const listAppointments = (clinicId: string) =>
  request<Array<Record<string, any>>>(
    `/${encodeURIComponent(clinicId)}/appointments`
  );
export const createAppointment = (
  clinicId: string,
  input: Record<string, unknown>
) =>
  request<Record<string, any>>(
    `/${encodeURIComponent(clinicId)}/appointments`,
    { method: "POST", body: JSON.stringify(input) }
  );
export const updateAppointment = (
  clinicId: string,
  id: string,
  input: Record<string, unknown>
) =>
  request<Record<string, any>>(
    `/${encodeURIComponent(clinicId)}/appointments/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify(input) }
  );
export const deleteAppointment = (clinicId: string, id: string) =>
  request<{ deleted: true }>(
    `/${encodeURIComponent(clinicId)}/appointments/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
export const listNotifications = (clinicId: string) =>
  request<Array<Record<string, any>>>(
    `/${encodeURIComponent(clinicId)}/notifications`
  );
