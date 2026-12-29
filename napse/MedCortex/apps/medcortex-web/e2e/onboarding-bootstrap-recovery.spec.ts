import { expect, test } from "@playwright/test";
import { mockAuthenticatedApp } from "./authenticatedAppMock";

test("onboarding bootstrap recovers from a failed initial load", async ({
  page,
}) => {
  const diagnostics = await mockAuthenticatedApp(page, {
    clinicOperationsScenario: "populated",
    onboardingState: { step: 5, completedAt: null },
    // The stored-clinic lookup falls back to memberships. Failing both clinic
    // reads exposes recovery; the next attempt succeeds.
    onboardingClinicGetFailures: 2,
  });

  await page.goto("/onboarding/5");

  await expect(
    page.getByRole("alert").getByText("Não foi possível retomar seu onboarding")
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Tentar novamente" })
  ).toBeVisible();
  expect(diagnostics.clinicGetRequests).toBe(2);

  await page.getByRole("button", { name: "Tentar novamente" }).click();

  await expect(page).toHaveURL(/\/onboarding\/5$/);
  await expect(
    page.getByRole("heading", { name: "Consultas e procedimentos" })
  ).toBeVisible();
  await expect.poll(() => diagnostics.clinicGetRequests).toBeGreaterThan(1);
  expect(diagnostics.unexpectedRequests).toEqual([]);
  expect(diagnostics.pageErrors).toEqual([]);
});
