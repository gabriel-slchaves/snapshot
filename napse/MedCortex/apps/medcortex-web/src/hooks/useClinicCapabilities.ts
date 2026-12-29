import { queryOptions, useQuery } from "@tanstack/react-query";
import { getClinicCapabilities } from "@/lib/capabilitiesApi";

export const clinicCapabilitiesQueryOptions = (clinicId: string) =>
  queryOptions({
    queryKey: ["clinicCapabilities", clinicId] as const,
    queryFn: () => getClinicCapabilities(clinicId),
    staleTime: 60_000,
  });

export function useClinicCapabilities(clinicId: string | null) {
  return useQuery({
    ...clinicCapabilitiesQueryOptions(clinicId || ""),
    enabled: Boolean(clinicId),
  });
}
