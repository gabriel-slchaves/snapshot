import { expect, test } from "@playwright/test";
import { mockAuthenticatedApp } from "./authenticatedAppMock";

test("onboarding navigates only after the transition is persisted", async ({
  page,
}) => {
  const diagnostics = await mockAuthenticatedApp(page, {
    clinicOperationsScenario: "populated",
    onboardingState: { step: 5, completedAt: null },
    onboardingTransitionDelayMs: 1_500,
  });

  await page.goto("/onboarding/5");
  const continueButton = page.getByRole("button", { name: "Continuar" });
  await expect(continueButton).toBeEnabled();

  await continueButton.click();
  await expect(page).toHaveURL(/\/onboarding\/5$/);
  await expect(page.getByRole("button", { name: /Salvando/ })).toBeVisible({
    timeout: 1_000,
  });
  await expect
    .poll(() => diagnostics.onboardingTransitionRequests.length)
    .toBe(1);
  await expect(page).toHaveURL(/\/onboarding\/5$/);

  await expect(page).toHaveURL(/\/onboarding\/6$/);
  expect(diagnostics.onboardingTransitionRequests).toEqual([
    { version: 1, toStep: 6, complete: false },
  ]);
  expect(diagnostics.unexpectedRequests).toEqual([]);
  expect(diagnostics.pageErrors).toEqual([]);
});

test("a failed onboarding transition stays put and can be retried", async ({
  page,
}) => {
  const diagnostics = await mockAuthenticatedApp(page, {
    clinicOperationsScenario: "populated",
    onboardingState: { step: 5, completedAt: null },
    onboardingTransitionFailures: 1,
  });

  await page.goto("/onboarding/5");
  const continueButton = page.getByRole("button", { name: "Continuar" });
  await expect(continueButton).toBeEnabled();

  await continueButton.click();
  await expect(page).toHaveURL(/\/onboarding\/5$/);
  await expect(page.getByText(/Não foi possível salvar/)).toBeVisible();

  await continueButton.click();
  await expect(page).toHaveURL(/\/onboarding\/6$/);

  expect(diagnostics.onboardingTransitionRequests).toEqual([
    { version: 1, toStep: 6, complete: false },
    { version: 1, toStep: 6, complete: false },
  ]);
  expect(diagnostics.unexpectedRequests).toEqual([]);
  expect(diagnostics.pageErrors).toEqual([]);
});
