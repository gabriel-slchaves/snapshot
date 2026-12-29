export const NEW_APPOINTMENT_PATH = "/agenda?new=1";

const NEW_APPOINTMENT_QUERY_KEY = "new";

export function hasNewAppointmentIntent(search: string) {
  return new URLSearchParams(search).get(NEW_APPOINTMENT_QUERY_KEY) === "1";
}

export function removeNewAppointmentIntent(search: string) {
  const params = new URLSearchParams(search);
  params.delete(NEW_APPOINTMENT_QUERY_KEY);
  const query = params.toString();
  return query ? `?${query}` : "";
}
