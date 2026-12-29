import { expect, test } from "@playwright/test";
import {
  mockAuthenticatedApp,
  PATIENT_ID,
  PROFESSIONAL_ID,
  SERVICE_ID,
} from "./authenticatedAppMock";

test("dashboard opens the Agenda form and persists a new appointment once", async ({
  page,
}) => {
  const diagnostics = await mockAuthenticatedApp(page, {
    clinicOperationsScenario: "populated",
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard");

  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Exportar" })).toHaveCount(0);

  await page.getByRole("button", { name: "Nova consulta" }).click();

  await expect(page).toHaveURL(/\/agenda$/);
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("heading", { name: "Nova consulta" })
  ).toBeVisible();

  await dialog.getByLabel("Paciente").selectOption(PATIENT_ID);
  await dialog
    .getByLabel("Serviço")
    .selectOption({ label: "Consulta inicial" });
  await expect(dialog.getByLabel("Profissional")).toHaveValue(PROFESSIONAL_ID);
  await dialog.getByLabel("Início").fill("2026-07-27T10:00");
  await dialog.getByLabel("Fim").fill("2026-07-27T10:30");
  await dialog.getByRole("button", { name: "Salvar" }).click();

  await expect(dialog).toBeHidden();
  await expect.poll(() => diagnostics.appointmentPostRequests.length).toBe(1);
  expect(diagnostics.appointmentPostRequests[0]).toMatchObject({
    patient_id: PATIENT_ID,
    patient_name: "Ana Souza",
    professional_member_id: PROFESSIONAL_ID,
    service_id: SERVICE_ID,
    service_name: "Consulta inicial",
    status: "scheduled",
  });
  await expect(page.getByText(/Ana Souza/).first()).toBeVisible();

  expect(diagnostics.unexpectedRequests).toEqual([]);
  expect(diagnostics.pageErrors).toEqual([]);
});
