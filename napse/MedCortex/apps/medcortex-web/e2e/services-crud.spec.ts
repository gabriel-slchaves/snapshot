import { expect, test } from "@playwright/test";
import {
  CREATED_SERVICE_ID,
  mockAuthenticatedApp,
  SERVICE_ID,
} from "./authenticatedAppMock";

test("services supports create, edit and linked soft delete", async ({ page }) => {
  const diagnostics = await mockAuthenticatedApp(page, {
    clinicOperationsScenario: "populated",
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/servicos");

  await expect(page.getByRole("heading", { name: "Serviços" })).toBeVisible();

  await page.getByLabel("Nome do serviço").fill("Retorno");
  await page.getByRole("spinbutton", { name: "Duração" }).fill("45");
  await page.getByLabel("Valor do serviço").fill("180,00");
  await page.getByRole("button", { name: "Salvar serviço" }).click();

  const createdCard = page.getByRole("article", {
    name: "Serviço Retorno",
  });
  await expect(createdCard).toBeVisible();
  await expect.poll(() => diagnostics.servicePostRequests.length).toBe(1);
  expect(diagnostics.servicePostRequests[0]).toMatchObject({
    name: "Retorno",
    mode: "in_person",
    duration_minutes: 45,
    price_brl: 180,
  });

  await createdCard.getByRole("button", { name: "Editar serviço" }).click();
  await page.getByLabel("Nome do serviço").fill("Retorno prioritário");
  await page.getByRole("button", { name: "Atualizar serviço" }).click();

  await expect(
    page.getByRole("article", { name: "Serviço Retorno prioritário" })
  ).toBeVisible();
  await expect.poll(() => diagnostics.servicePatchRequests.length).toBe(1);
  expect(diagnostics.servicePatchRequests[0]).toMatchObject({
    id: CREATED_SERVICE_ID,
    name: "Retorno prioritário",
  });

  const linkedCard = page.getByRole("article", {
    name: "Serviço Consulta inicial",
  });
  await linkedCard.getByRole("button", { name: "Remover serviço" }).click();

  const confirmation = page.getByRole("dialog", {
    name: "Confirmar remoção de serviço",
  });
  await expect(
    confirmation.getByText("Este serviço está vinculado a 2 consultas.")
  ).toBeVisible();
  await confirmation.getByRole("button", { name: "Remover" }).click();

  await expect(confirmation).toBeHidden();
  await expect(linkedCard).toHaveCount(0);
  expect(diagnostics.serviceDeleteRequests).toEqual([SERVICE_ID]);
  expect(diagnostics.unexpectedRequests).toEqual([]);
  expect(diagnostics.pageErrors).toEqual([]);
});
