import { expect, test } from "@playwright/test";

test("shows a simple URL-to-deliverables creation flow", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByLabel("LINK DO SITE OU INSTAGRAM")).toBeVisible();
  await expect(page.getByRole("heading", { name: /Uma empresa/ })).toBeVisible();

  await expect(page.getByRole("button", { name: /Identidade visual/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: /Landing page/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: /Mockups/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: /Apresentação PDF/ })).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: /Landing page/ }).click();
  await expect(page.getByRole("button", { name: /Landing page/ })).toHaveAttribute("aria-pressed", "false");
});

test("stores a reusable visual reference outside a client workspace", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Referências/ }).click();
  await page.getByRole("button", { name: /Adicionar referência/ }).click();

  await page.getByPlaceholder("Ex.: Identidade editorial").fill("Editorial property homepage");
  await page.getByPlaceholder("https://site-de-referencia.com").fill("https://example.com/reference");
  await page.getByPlaceholder("O que vale observar nesta referência?").fill("Composição editorial e fotografia.");
  await page.getByRole("button", { name: /Salvar referência/ }).click();

  await expect(page.getByText("Editorial property homepage", { exact: true })).toBeVisible();
  await expect(page.getByText("https://example.com/reference", { exact: true })).toBeVisible();
});
