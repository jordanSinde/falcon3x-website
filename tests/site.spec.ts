import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";

const widths = [360, 390, 768, 1024, 1440, 1920];
const paths = [
  "/",
  "/a-propos/",
  "/contact/",
  "/methode/",
  "/politique-confidentialite/",
  "/expertises/",
  "/services/",
  "/solutions/",
  "/secteurs/",
];

test("navigation, largeur et console sur six tailles d’écran", async ({
  page,
  browserName,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const width of widths) {
    await page.setViewportSize({ width, height: 880 });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await expect(
      page.getByRole("link", { name: "Voir nos solutions" }),
    ).toBeVisible();
  }
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/");
  await page.keyboard.press(
    browserName === "webkit" && process.platform === "darwin"
      ? "Alt+Tab"
      : "Tab",
  );
  await expect(page.getByText("Aller au contenu")).toBeFocused();
  const mobile = page.getByLabel("Menu de navigation");
  await mobile.focus();
  await page.keyboard.press("Space");
  await expect(
    page.getByRole("navigation", { name: "Navigation mobile" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(mobile).toBeFocused();
  await expect(
    page.getByRole("navigation", { name: "Navigation mobile" }),
  ).toBeHidden();
  await mobile.click();
  await page
    .getByRole("navigation", { name: "Navigation mobile" })
    .getByText("Solutions")
    .click();
  await expect(page).toHaveURL(/\/solutions\/$/);
  expect(errors).toEqual([]);
});

test("HTML sans JavaScript, canonical, indexation et liens internes", async ({
  browser,
  request,
  baseURL,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    baseURL,
  });
  const page = await context.newPage();
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: "Ingénierie agile et intégration SI",
      exact: true,
    }),
  ).toBeVisible();
  const linked = await page
    .locator("a[href^='/']")
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")!));
  const discovered = new Set([...paths, ...linked]);
  for (const path of discovered) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const html = await response.text();
    for (const match of html.matchAll(
      /href="(\/(?:[a-z0-9-]+\/)+)(?:\?[^"]*)?"/g,
    )) {
      discovered.add(match[1]);
    }
    expect(html.match(/<h1[\s>]/g), path).toHaveLength(1);
    expect(html, path).toContain(
      `rel="canonical" href="${baseURL}${new URL(path, baseURL).pathname}"`,
    );
    expect(html, path).toContain("noindex, nofollow");
  }
  expect(await (await request.get("/robots.txt")).text()).toContain(
    "Disallow: /",
  );
  const sitemap = await request.get("/sitemap-index.xml");
  expect(sitemap.status()).toBe(404);
  const missing = await page.goto("/inconnue/");
  expect(missing?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "Page introuvable." }),
  ).toBeVisible();
  for (const draft of ["/realisations/", "/ressources/", "/mentions-legales/"])
    expect((await request.get(draft)).status()).toBe(404);
  await context.close();
});

test("accessibilité automatique de l’accueil et méthode au clavier avec mouvement réduit", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "chromium", "Axe est exécuté sur Chromium");
  await page.route("https://challenges.cloudflare.com/**", (route) =>
    route.abort(),
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const layer = page.locator("[data-layer]").first();
  const original = await layer.getAttribute("transform");
  await page.evaluate(() => window.scrollBy(0, 400));
  expect(await layer.getAttribute("transform")).toBe(original);
  await expect(page.getByRole("tab", { name: "1 Cadrage" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await page.getByRole("tab", { name: "1 Cadrage" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "2 Architecture" })).toBeFocused();
  await expect(page.getByRole("tabpanel")).toContainText(
    "modélisation des données",
  );
  const scan = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    scan.violations.map(({ id, nodes }) => ({
      id,
      targets: nodes.map(({ target }) => target),
    })),
  ).toEqual([]);
});

test("la scène rapproche les quatre couches au défilement", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto("/");
    const layers = page.locator("[data-layer]");
    const first = layers.first();
    await expect(layers).toHaveCount(4);
    await expect(first).toHaveAttribute(
      "transform",
      "translate(-20 0) rotate(-7)",
    );
    await page.evaluate(
      (y) => window.scrollTo(0, y),
      width === 390 ? 350 : 200,
    );
    await expect(first).toHaveAttribute(
      "transform",
      "translate(0 -67.5) rotate(0)",
    );
  }
});

async function mockWidget(page: Page, token = "test-pass") {
  await page.route("https://challenges.cloudflare.com/**", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: `window.turnstile = { render(el, opts) { this.options = opts; return "mock"; }, execute() { this.options.callback(${JSON.stringify(token)}); }, reset() {} };`,
    }),
  );
}
async function fillForm(page: Page, message: string) {
  await page.getByLabel("Nom complet").fill("Camille Laurent");
  await page.getByLabel("Email professionnel").fill("camille@example.test");
  await page.getByLabel("Message", { exact: true }).fill(message);
}

test("présentation préremplie, validation et traitement accepté par Resend simulé", async ({
  page,
}) => {
  await mockWidget(page);
  await page.goto("/solutions/retail/");
  await page
    .getByRole("link", { name: "Demander une présentation" })
    .first()
    .click();
  await expect(page.getByLabel("Besoin principal")).toHaveValue("retail");
  await page.getByRole("button", { name: "Envoyer ma demande" }).click();
  await expect(page.getByLabel("Nom complet")).toBeFocused();
  await fillForm(page, "Nous souhaitons étudier la gestion de nos stocks.");
  await page.getByLabel("Téléphone international").fill("123");
  await page.getByRole("button", { name: "Envoyer ma demande" }).click();
  await expect(page.locator("[data-status]")).toContainText(
    "indicatif international",
  );
  await page.getByLabel("Téléphone international").fill("+237 612345678");
  await page.getByRole("button", { name: "Envoyer ma demande" }).click();
  await expect(page.locator("[data-status]")).toContainText(
    "Votre demande a été transmise",
  );
  await expect(page.getByLabel("Nom complet")).toHaveValue("");
});

test("refus Resend simulé et conservation des champs", async ({ page }) => {
  await mockWidget(page);
  await page.goto("/contact/?besoin=retail");
  const message = "Simuler un refus Resend pour cette demande.";
  await fillForm(page, message);
  await page.getByRole("button", { name: "Envoyer ma demande" }).click();
  await expect(page.locator("[data-status]")).toContainText(
    "n’a pas pu être transmise",
  );
  await expect(page.getByLabel("Message", { exact: true })).toHaveValue(
    message,
  );
  await expect(
    page.getByRole("button", { name: "Envoyer ma demande" }),
  ).toBeEnabled();
});

test("jeton anti-spam refusé par la vérification simulée", async ({ page }) => {
  await mockWidget(page, "test-fail");
  await page.goto("/contact/?besoin=integration");
  await fillForm(page, "Nous souhaitons connecter deux outils de gestion.");
  await page.getByRole("button", { name: "Envoyer ma demande" }).click();
  await expect(page.locator("[data-status]")).toContainText(
    "a expiré ou échoué",
  );
});

test("captures desktop et mobile", async ({ page }, info) => {
  test.skip(
    info.project.name !== "chromium",
    "Captures de référence sur Chromium",
  );
  await page.route("https://challenges.cloudflare.com/**", (route) =>
    route.abort(),
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  const output = process.env.FALCON_CAPTURE_DIR ?? info.outputDir;
  await mkdir(output, { recursive: true });
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.evaluate(async () => {
      for (const image of document.images) image.loading = "eager";
      await Promise.all(
        Array.from(document.images, (image) =>
          image.decode().catch(() => null),
        ),
      );
      await document.fonts.ready;
    });
    await page.screenshot({
      path: `${output}/accueil-${width}.jpg`,
      fullPage: true,
      type: "jpeg",
      quality: 80,
      animations: "disabled",
    });
  }
});
