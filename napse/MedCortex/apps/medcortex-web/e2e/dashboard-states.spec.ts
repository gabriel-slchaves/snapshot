import { expect, test } from "@playwright/test";
import { mockAuthenticatedApp } from "./authenticatedAppMock";

test("dashboard distinguishes loading from an empty clinic", async ({ page }) => {
  const diagnostics = await mockAuthenticatedApp(page, {
    clinicOperationsScenario: "empty",
    dashboardResponseDelayMs: 750,
  });
  const navigation = page.goto("/dashboard");

  await expect(
    page.getByRole("status", { name: "Carregando métricas do dashboard" })
  ).toBeVisible();
  await navigation;
  await expect(page.getByText("Nenhum paciente cadastrado")).toBeVisible();
  await expect(
    page.getByRole("status", { name: "Carregando métricas do dashboard" })
  ).toBeHidden();

  expect(diagnostics.unexpectedRequests).toEqual([]);
  expect(diagnostics.pageErrors).toEqual([]);
});

test("dashboard exposes a recoverable error state", async ({ page }) => {
  const diagnostics = await mockAuthenticatedApp(page, {
    clinicOperationsScenario: "error",
  });
  await page.goto("/dashboard");

  const alert = page.getByRole("alert");
  await expect(
    alert.getByText("Não foi possível carregar o dashboard")
  ).toBeVisible();
  await expect(
    alert.getByRole("button", { name: "Tentar novamente" })
  ).toBeVisible();

  expect(diagnostics.unexpectedRequests).toEqual([]);
  expect(diagnostics.pageErrors).toEqual([]);
});
