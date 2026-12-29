import { expect, test } from "@playwright/test";
import { mockAuthenticatedApp } from "./authenticatedAppMock";

async function openDashboard(
  page: Parameters<typeof mockAuthenticatedApp>[0],
  initialTheme: "light" | "dark" | "forest" | "emerald" = "light"
) {
  const diagnostics = await mockAuthenticatedApp(page, { initialTheme });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return diagnostics;
}

test("desktop sidebar reflows content and persists its collapsed state", async ({
  page,
}) => {
  const diagnostics = await openDashboard(page);
  const sidebar = page
    .getByRole("complementary", { name: "Navegação principal" })
    .first();
  const content = page.getByRole("main");

  await expect(sidebar).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Abrir navegação" })
  ).toBeHidden();
  await expect(sidebar).toHaveScreenshot("desktop-sidebar-expanded.png");

  const expandedBox = await content.boundingBox();
  expect(expandedBox?.x).toBeGreaterThanOrEqual(320);

  await page.getByRole("button", { name: "Recolher navegação" }).click();
  await expect(
    page.getByRole("button", { name: "Expandir navegação" })
  ).toBeVisible();

  await expect
    .poll(
      async () => (await content.boundingBox())?.x ?? Number.POSITIVE_INFINITY
    )
    .toBeLessThan(320);
  const collapsedBox = await content.boundingBox();
  expect(collapsedBox?.x).toBeGreaterThanOrEqual(96);
  await expect
    .poll(() =>
      page.evaluate(() =>
        window.localStorage.getItem("medcortex:sidebar-collapsed")
      )
    )
    .toBe("true");

  await page.reload();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Expandir navegação" })
  ).toBeVisible();
  expect(diagnostics.unexpectedRequests).toEqual([]);
  expect(diagnostics.pageErrors).toEqual([]);
});

test("mobile navigation is complete and operable with the keyboard", async ({
  page,
}) => {
  const diagnostics = await mockAuthenticatedApp(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  const trigger = page.getByRole("button", { name: "Abrir navegação" });
  await expect(trigger).toBeVisible();
  await trigger.focus();
  await page.keyboard.press("Enter");

  const drawer = page.getByRole("dialog");
  await expect(drawer).toBeVisible();
  for (const label of [
    "Dashboard",
    "Pacientes",
    "Agenda",
    "Serviços",
    "CortexAI",
    "Configurações",
  ]) {
    await expect(
      drawer.getByRole("link", { name: label, exact: true })
    ).toBeVisible();
  }
  await expect(drawer.getByRole("link", { name: "Financeiro" })).toHaveCount(0);
  await expect(drawer).toHaveScreenshot("mobile-navigation-drawer.png");

  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(trigger).toBeFocused();
  expect(diagnostics.unexpectedRequests).toEqual([]);
  expect(diagnostics.pageErrors).toEqual([]);
});

test("canonical themes expose distinct tokens and legacy emerald migrates before render", async ({
  page,
}) => {
  const diagnostics = await openDashboard(page, "emerald");
  const themeTokens = new Map<string, string>();

  await expect(page.locator("html")).toHaveAttribute("data-cc-theme", "forest");
  await expect
    .poll(() => page.evaluate(() => window.localStorage.getItem("cc_theme")))
    .toBe("forest");
  await expect
    .poll(() =>
      page.evaluate(() =>
        window.localStorage.getItem(
          "cc_user_theme:22222222-2222-4222-8222-222222222222"
        )
      )
    )
    .toBe("forest");

  await page.getByRole("link", { name: "Configurações", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Configurações do sistema" })
  ).toBeVisible();

  const themeLabels = {
    light: /^Claro\b/,
    dark: /^Escuro\b/,
    forest: /^Verde floresta\b/,
  } as const;

  for (const theme of ["light", "dark", "forest"] as const) {
    await page.getByRole("button", { name: themeLabels[theme] }).click();
    await expect(page.locator("html")).toHaveAttribute("data-cc-theme", theme);
    themeTokens.set(
      theme,
      await page
        .locator("html")
        .evaluate(element =>
          getComputedStyle(element).getPropertyValue("--cc-bg-base").trim()
        )
    );
  }

  expect(new Set(themeTokens.values()).size).toBe(3);

  expect(diagnostics.unexpectedRequests).toEqual([]);
  expect(diagnostics.pageErrors).toEqual([]);
});

test("settings follows the clinic-first hierarchy and persists the real profile", async ({
  page,
}) => {
  const diagnostics = await mockAuthenticatedApp(page);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/configuracoes");
  await expect(
    page.getByRole("heading", { name: "Configurações do sistema" })
  ).toBeVisible();

  const sectionHeadings = [
    "Perfil da clínica",
    "Horários de funcionamento",
    "Assinatura",
    "Integrações",
    "Gestão de equipe",
    "Aparência",
    "Segurança",
  ];
  const verticalPositions: number[] = [];
  for (const name of sectionHeadings) {
    const heading = page.getByRole("heading", { name, exact: true });
    await expect(heading).toBeVisible();
    verticalPositions.push((await heading.boundingBox())?.y ?? -1);
  }
  expect(verticalPositions).toEqual(
    [...verticalPositions].sort((left, right) => left - right)
  );

  await expect(page.getByLabel("Nome da clínica")).toHaveValue(
    "Clínica MedCortex"
  );
  await expect(page.getByLabel("Endereço")).toHaveValue("Rua das Flores, 10");
  await expect(page.getByLabel("Cidade")).toHaveValue("São Paulo");
  await expect(page.getByLabel("UF")).toHaveValue("SP");
  await expect(page.getByLabel("Telefone")).toHaveValue("(11) 3333-4444");
  await expect(page.getByText("CNPJ: 12.345.678/0001-90")).toHaveCount(0);
  await expect(page.getByText("Profissionais 1/1")).toBeVisible();
  await expect(page.getByText("Secretárias 0/1")).toBeVisible();
  await expect(page.getByText("Medicina", { exact: true })).toBeVisible();
  await expect(page.getByText("Clínica Geral", { exact: true })).toBeVisible();
  await expect(page.getByText("Área não definida")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Assinatura indisponível" })
  ).toBeDisabled();

  await page.getByRole("button", { name: "Adicionar membro" }).click();
  const accessLevel = page.getByLabel("Nível de acesso");
  await expect(accessLevel).toHaveValue("secretary");
  await expect(accessLevel.locator('option[value="doctor"]')).toBeDisabled();
  await page.getByRole("button", { name: "Cancelar" }).click();

  await page.getByLabel("Endereço").fill("Avenida Central, 200");
  await page.getByLabel("Telefone").fill("(11) 98888-7777");
  const saveCard = page.getByRole("region", {
    name: "Salvar alterações pendentes",
  });
  await expect(saveCard).toBeVisible();
  expect(
    await saveCard.evaluate(element => getComputedStyle(element).position)
  ).toBe("fixed");
  await page.getByRole("button", { name: "Salvar", exact: true }).click();

  await expect(page.getByText("Salvo", { exact: true })).toBeVisible();
  await expect(saveCard).toBeHidden();
  await expect.poll(() => diagnostics.clinicPatchRequests.length).toBe(1);
  expect(diagnostics.clinicPatchRequests[0]).toMatchObject({
    name: "Clínica MedCortex",
    address: "Avenida Central, 200",
    city: "São Paulo",
    state: "SP",
    phone: "(11) 98888-7777",
  });
  expect(diagnostics.unexpectedRequests).toEqual([]);
  expect(diagnostics.pageErrors).toEqual([]);
});

test("SaaS billing has its own capability-gated route", async ({ page }) => {
  const diagnostics = await mockAuthenticatedApp(page, {
    availableCapabilities: ["ai_agent", "subscription_billing"],
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/configuracoes");

  const manageSubscription = page.getByRole("button", {
    name: "Gerenciar assinatura",
  });
  await expect(manageSubscription).toBeEnabled();
  await manageSubscription.click();

  await expect(page).toHaveURL(/\/billing$/);
  await expect(
    page.getByRole("heading", {
      name: "Gerencie assinatura e cobrança",
    })
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Histórico da assinatura" })
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Financeiro", exact: true })
  ).toHaveCount(0);

  expect(diagnostics.unexpectedRequests).toEqual([]);
  expect(diagnostics.pageErrors).toEqual([]);
});
