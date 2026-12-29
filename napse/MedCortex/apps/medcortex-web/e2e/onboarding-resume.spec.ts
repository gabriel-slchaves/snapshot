import { expect, test } from "@playwright/test";
import { mockAuthenticatedApp } from "./authenticatedAppMock";

test("onboarding resumes at AI configuration after Services", async ({
  page,
}) => {
  const diagnostics = await mockAuthenticatedApp(page, {
    clinicOperationsScenario: "populated",
    onboardingState: { step: 6, completedAt: null },
    availableCapabilities: ["ai_agent"],
  });

  await page.goto("/onboarding");

  await expect(page).toHaveURL(/\/onboarding\/6$/);
  await expect(
    page.getByRole("heading", { name: "IA pronta para começar" })
  ).toBeVisible();
  expect(diagnostics.unexpectedRequests).toEqual([]);
  expect(diagnostics.pageErrors).toEqual([]);
});

test("agent context stays visible when AI runtime is disabled", async ({
  page,
}) => {
  const diagnostics = await mockAuthenticatedApp(page, {
    onboardingState: { step: 3, completedAt: null },
    availableCapabilities: [],
  });

  await page.goto("/onboarding");

  await expect(page).toHaveURL(/\/onboarding\/3$/);
  await expect(
    page.getByRole("heading", {
      name: "Configure o contexto da Secretária de IA",
    })
  ).toBeVisible();

  expect(diagnostics.unexpectedRequests).toEqual([]);
  expect(diagnostics.pageErrors).toEqual([]);
});

test("prompt configuration stays visible when AI runtime is disabled", async ({
  page,
}) => {
  const diagnostics = await mockAuthenticatedApp(page, {
    onboardingState: { step: 6, completedAt: null },
    availableCapabilities: [],
  });

  await page.goto("/onboarding");

  await expect(page).toHaveURL(/\/onboarding\/6$/);
  await expect(
    page.getByRole("heading", { name: "IA pronta para começar" })
  ).toBeVisible();
  expect(diagnostics.unexpectedRequests).toEqual([]);
  expect(diagnostics.pageErrors).toEqual([]);
});

test("a failed final transition releases its lock for a manual retry", async ({
  page,
}) => {
  const diagnostics = await mockAuthenticatedApp(page, {
    clinicOperationsScenario: "populated",
    onboardingState: { step: 8, completedAt: null },
    availableCapabilities: ["subscription_billing"],
    onboardingTransitionFailures: 1,
  });

  await page.goto("/onboarding/8");
  const continueButton = page.getByRole("button", { name: "Continuar" });
  await expect(continueButton).toBeEnabled();

  await continueButton.click();
  await page.getByRole("button", { name: "Decolar" }).click();
  await expect(page).toHaveURL(/\/onboarding\/8$/);
  await expect(page.getByText(/Não foi possível salvar/)).toBeVisible();

  await continueButton.click();
  await page.getByRole("button", { name: "Decolar" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  expect(diagnostics.onboardingTransitionRequests).toEqual([
    { version: 1, toStep: 8, complete: true },
    { version: 1, toStep: 8, complete: true },
  ]);
  expect(diagnostics.unexpectedRequests).toEqual([]);
  expect(diagnostics.pageErrors).toEqual([
    "Não foi possível salvar a etapa.",
  ]);
});
