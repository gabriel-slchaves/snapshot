import { expect, test } from "@playwright/test";
import { mockAuthenticatedApp } from "./authenticatedAppMock";

test("Evolution QR precedes mandatory billing in onboarding", async ({
  page,
}) => {
  const diagnostics = await mockAuthenticatedApp(page, {
    onboardingState: { step: 7, completedAt: null },
    availableCapabilities: [
      "whatsapp_evolution",
      "subscription_billing",
    ],
    billingSubscriptionConfigured: false,
  });

  await page.goto("/onboarding");

  await expect(page).toHaveURL(/\/onboarding\/7$/);
  await expect(
    page.getByRole("heading", { name: "Conecte seu WhatsApp" })
  ).toBeVisible();
  await expect(page.getByText("Evolution API", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Gerar QR Code" }).click();
  await expect(
    page.getByRole("img", {
      name: "QR Code para conectar o WhatsApp pela Evolution API",
    })
  ).toBeVisible();

  await page
    .getByRole("button", { name: "Continuar", exact: true })
    .click();
  await expect(page).toHaveURL(new RegExp(`/onboarding/8$`));
  await expect(
    page.getByRole("heading", { name: "Ative seus 14 dias grátis" })
  ).toBeVisible();
  await expect(page.getByLabel("Número do cartão")).toBeVisible();

  expect(diagnostics.unexpectedRequests).toEqual([]);
  expect(diagnostics.pageErrors).toEqual([]);
});
