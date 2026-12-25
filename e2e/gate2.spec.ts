import { mkdirSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";

const PROOF_DIR = process.env.PROOF_DIR ?? "test-results/proof";
const STORAGE_KEY = "bingo-familia-santos:v1";

/** Deterministic draws: 1, 2, 3, ... in order (same trick as the Gate 1 spec). */
async function deterministicRandom(page: Page) {
  await page.addInitScript(() => {
    Crypto.prototype.getRandomValues = <T extends ArrayBufferView | null>(array: T): T => {
      if (array !== null && ArrayBuffer.isView(array)) {
        new Uint8Array(array.buffer, array.byteOffset, array.byteLength).fill(0);
      }
      return array;
    };
  });
}

async function proof(page: Page, name: string, testInfo: { project: { name: string } }) {
  mkdirSync(PROOF_DIR, { recursive: true });
  const suffix = testInfo.project.name.startsWith("tablet") ? "-tablet" : "-mobile";
  await page.screenshot({ path: `${PROOF_DIR}/${name}${suffix}.png`, fullPage: true });
}

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    const body = document.body;
    return Math.max(doc.scrollWidth - doc.clientWidth, body.scrollWidth - doc.clientWidth);
  });
  expect(overflow).toBeLessThanOrEqual(0);
}

async function expectMinTouchTarget(locator: ReturnType<Page["locator"]>, min = 44) {
  const count = await locator.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i += 1) {
    const box = await locator.nth(i).boundingBox();
    expect(box).not.toBeNull();
    if (box !== null) {
      expect(box.height).toBeGreaterThanOrEqual(min);
      expect(box.width).toBeGreaterThanOrEqual(min);
    }
  }
}

async function startRound(page: Page, mode: 75 | 90, prendas: number[] = []) {
  await page.goto("/");
  await expect(page.getByTestId("setup")).toBeVisible();
  await page.getByRole("button", { name: new RegExp(`^${mode} bolas`) }).click();
  for (const p of prendas) {
    await page.getByRole("button", { name: `Prenda ${p}`, exact: true }).click();
  }
  await page.getByRole("button", { name: "Iniciar rodada" }).click();
  await expect(page.getByTestId("round")).toBeVisible();
}

async function draw(page: Page, times: number) {
  for (let i = 0; i < times; i += 1) {
    await page.getByRole("button", { name: "Sortear", exact: true }).click();
  }
}

async function waitForServiceWorker(page: Page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}

async function storedState(page: Page) {
  return page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
  }, STORAGE_KEY);
}

/** Snapshot of everything the caller sees, to compare before/after a reload. */
async function visibleRound(page: Page) {
  const text = async (id: string) =>
    (await page.getByTestId(id).count()) === 0 ? null : page.getByTestId(id).innerText();
  return {
    counter: await text("counter"),
    current: await text("current-number"),
    letter: await text("current-letter"),
    history: await page.getByTestId("history").locator("li").allInnerTexts(),
    board: await page
      .getByTestId("board")
      .locator("li")
      .evaluateAll((cells) =>
        cells.map((c) => `${c.getAttribute("data-state")}:${c.getAttribute("data-prenda")}`),
      ),
    prendas: await text("prenda-summary"),
    paused: await page.getByTestId("paused-banner").count(),
    checks: await page.getByTestId("check-results").locator("li").allInnerTexts(),
    callout: await page.getByTestId("prenda-callout").count(),
  };
}

test.beforeEach(async ({ page }) => {
  await deterministicRandom(page);
});

test("AC-6 hard reload restores an active round exactly", async ({ page }, testInfo) => {
  await startRound(page, 75, [3, 7, 12]);
  await draw(page, 7);
  await expect(page.getByTestId("counter")).toHaveText("7 / 75");
  await expect(page.getByTestId("prenda-callout")).toBeVisible();
  const before = await visibleRound(page);
  const storedBefore = await storedState(page);
  expect(storedBefore).toMatchObject({ version: 1, state: { status: "active", mode: 75 } });

  await page.reload();
  await expect(page.getByTestId("round")).toBeVisible();
  await expect(page.getByTestId("counter")).toHaveText("7 / 75");
  expect(await visibleRound(page)).toEqual(before);
  expect(await storedState(page)).toEqual(storedBefore);
  await expectNoHorizontalOverflow(page);
  await proof(page, "ac6-reload-active-round", testInfo);

  // Drawing continues from the restored pool without repeats.
  await draw(page, 1);
  await expect(page.getByTestId("counter")).toHaveText("8 / 75");
  await expect(page.getByTestId("current-number")).toHaveText("8");
});

test("AC-6 hard reload restores a paused verification round exactly", async ({
  page,
}, testInfo) => {
  await startRound(page, 90, [5, 88]);
  await draw(page, 15);
  await page.getByRole("button", { name: "BINGO! Conferir" }).click();
  await page.getByRole("button", { name: "Conferir 15", exact: true }).click();
  await page.getByRole("button", { name: "Conferir 42", exact: true }).click();
  await expect(page.getByTestId("verify")).toBeVisible();
  const before = await visibleRound(page);
  const storedBefore = await storedState(page);
  expect(storedBefore).toMatchObject({
    version: 1,
    state: { status: "paused", mode: 90, checked: [15, 42] },
  });

  await page.reload();
  await expect(page.getByTestId("verify")).toBeVisible();
  await expect(page.getByTestId("paused-banner")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sortear", exact: true })).toBeDisabled();
  await expect(page.locator('[data-ball="15"][data-result="drawn"]')).toBeVisible();
  await expect(page.locator('[data-ball="42"][data-result="not-drawn"]')).toBeVisible();
  expect(await visibleRound(page)).toEqual(before);
  expect(await storedState(page)).toEqual(storedBefore);
  await expectNoHorizontalOverflow(page);
  await proof(page, "ac6-reload-paused-verification", testInfo);

  await page.getByRole("button", { name: "Retomar rodada" }).click();
  await expect(page.getByTestId("counter")).toHaveText("15 / 90");
  await page.reload();
  await expect(page.getByTestId("round")).toBeVisible();
  await expect(page.getByTestId("verify")).toHaveCount(0);
  await expect(page.getByTestId("counter")).toHaveText("15 / 90");
});

test("AC-6 corrupt or invalid stored state falls back to setup", async ({ page }) => {
  await page.goto("/");
  for (const raw of [
    "{broken",
    JSON.stringify({ version: 99, state: { mode: 75 } }),
    JSON.stringify({
      version: 1,
      state: { mode: 75, status: "active", prendas: [], drawn: [76], checked: [] },
    }),
  ]) {
    await page.evaluate(
      ([key, value]) => localStorage.setItem(key ?? "", value ?? ""),
      [STORAGE_KEY, raw],
    );
    await page.reload();
    await expect(page.getByTestId("setup")).toBeVisible();
    await expect(page.getByRole("button", { name: /^75 bolas/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  }
});

test("AC-6 service worker active, manifest valid and icons served", async ({ page }, testInfo) => {
  await page.goto("/");
  await waitForServiceWorker(page);
  const sw = await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    const keys = await caches.keys();
    const cached: string[] = [];
    for (const key of keys) {
      const cache = await caches.open(key);
      for (const request of await cache.keys()) cached.push(new URL(request.url).pathname);
    }
    return {
      active: registration.active?.state ?? null,
      script: registration.active?.scriptURL ?? null,
      controlled: navigator.serviceWorker.controller !== null,
      cached,
    };
  });
  expect(sw.active).toBe("activated");
  expect(sw.script).toContain("/sw.js");
  expect(sw.controlled).toBe(true);
  for (const asset of ["/index.html", "/manifest.webmanifest", "/pwa-192x192.png"]) {
    expect(sw.cached).toContain(asset);
  }
  expect(sw.cached.some((path) => path.endsWith(".js") && path.startsWith("/assets/"))).toBe(true);
  expect(sw.cached.some((path) => path.endsWith(".css"))).toBe(true);

  const manifestHref = await page.locator('link[rel="manifest"]').getAttribute("href");
  expect(manifestHref).toBe("/manifest.webmanifest");
  const manifestResponse = await page.request.get("/manifest.webmanifest");
  expect(manifestResponse.status()).toBe(200);
  const manifest = await manifestResponse.json();
  expect(manifest).toMatchObject({
    name: "Bingo da Família Santos",
    short_name: "Bingo Santos",
    display: "standalone",
    lang: "pt-BR",
    theme_color: "#3d3a5c",
    background_color: "#faf6ef",
  });
  const icons: { src: string; sizes: string; purpose?: string }[] = manifest.icons;
  expect(icons.map((icon) => icon.sizes)).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  expect(icons.some((icon) => icon.purpose === "maskable")).toBe(true);
  for (const icon of icons) {
    const response = await page.request.get(`/${icon.src.replace(/^\//, "")}`);
    expect(response.status(), icon.src).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/png");
  }
  for (const asset of ["/apple-touch-icon.png", "/favicon.svg", "/favicon.ico", "/sw.js"]) {
    expect((await page.request.get(asset)).status(), asset).toBe(200);
  }
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
    "href",
    "/apple-touch-icon.png",
  );
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#3d3a5c");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await proof(page, "ac6-service-worker-manifest-setup", testInfo);
});

test("AC-6 full draw + pause + verify works offline after first load", async ({
  page,
  context,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.goto("/");
  await waitForServiceWorker(page);
  await context.setOffline(true);
  expect(await page.evaluate(() => navigator.onLine)).toBe(false);

  // Reload while offline: served from the precache.
  await page.reload();
  await expect(page.getByTestId("setup")).toBeVisible();
  await page.getByRole("button", { name: /^75 bolas/ }).click();
  for (const p of [3, 7]) {
    await page.getByRole("button", { name: `Prenda ${p}`, exact: true }).click();
  }
  await expectNoHorizontalOverflow(page);
  await page.getByRole("button", { name: "Iniciar rodada" }).click();
  await draw(page, 3);
  await expect(page.getByTestId("counter")).toHaveText("3 / 75");
  await expect(page.getByTestId("prenda-callout")).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await proof(page, "ac6-offline-draw-prenda", testInfo);

  await draw(page, 4);
  await page.getByRole("button", { name: "BINGO! Conferir" }).click();
  await expect(page.getByTestId("verify")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sortear", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Conferir 7", exact: true }).click();
  await page.getByRole("button", { name: "Conferir 20", exact: true }).click();
  await expect(page.locator('[data-ball="7"][data-result="drawn"]')).toContainText("Sorteada");
  await expect(page.locator('[data-ball="20"][data-result="not-drawn"]')).toContainText(
    "Não sorteada",
  );
  await expectNoHorizontalOverflow(page);
  await proof(page, "ac6-offline-paused-verification", testInfo);

  // Offline reload keeps the paused verification.
  await page.reload();
  await expect(page.getByTestId("verify")).toBeVisible();
  await expect(page.locator('[data-ball="20"][data-result="not-drawn"]')).toBeVisible();

  await page.getByRole("button", { name: "Retomar rodada" }).click();
  await draw(page, 1);
  await expect(page.getByTestId("counter")).toHaveText("8 / 75");
  await page.getByRole("button", { name: "BINGO! Conferir" }).click();
  await page.getByRole("button", { name: "Finalizar rodada" }).click();
  await expect(page.getByTestId("summary")).toBeVisible();
  await expect(page.getByTestId("summary-drawn")).toHaveText("8 / 75");
  await expectNoHorizontalOverflow(page);
  await proof(page, "ac6-offline-finished-summary", testInfo);

  expect(await page.evaluate(() => navigator.onLine)).toBe(false);
  expect(errors).toEqual([]);
  await context.setOffline(false);
});

for (const mode of [75, 90] as const) {
  test(`AC-7 ergonomics across all flows (${mode} bolas)`, async ({ page }, testInfo) => {
    await page.goto("/");
    await page.getByRole("button", { name: new RegExp(`^${mode} bolas`) }).click();
    await expectMinTouchTarget(page.getByTestId("prenda-selector").getByRole("button"));
    await expectNoHorizontalOverflow(page);
    await proof(page, `ac7-setup-${mode}`, testInfo);
    for (const p of [3, 7]) {
      await page.getByRole("button", { name: `Prenda ${p}`, exact: true }).click();
    }
    await page.getByRole("button", { name: "Iniciar rodada" }).click();

    const sortear = page.getByRole("button", { name: "Sortear", exact: true });
    const conferir = page.getByRole("button", { name: "BINGO! Conferir" });
    await expectMinTouchTarget(sortear);
    await expectMinTouchTarget(conferir);
    await expectMinTouchTarget(page.getByRole("button", { name: "Desfazer última pedra" }));

    await draw(page, 3);
    await expect(page.getByTestId("prenda-callout")).toBeVisible();
    // Current ball readable at arm's length: at least 72px tall glyphs.
    const ballBox = await page.getByTestId("current-number").boundingBox();
    expect(ballBox).not.toBeNull();
    if (ballBox !== null) expect(ballBox.height).toBeGreaterThanOrEqual(72);
    await expectNoHorizontalOverflow(page);
    await proof(page, `ac7-active-draw-prenda-${mode}`, testInfo);

    await draw(page, 4);
    await page.getByRole("button", { name: "Desfazer última pedra" }).click();
    await expect(page.getByTestId("undo-dialog")).toBeVisible();
    await expectMinTouchTarget(page.getByTestId("undo-dialog").getByRole("button"));
    await expectNoHorizontalOverflow(page);
    await proof(page, `ac7-undo-confirmation-${mode}`, testInfo);
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("undo-dialog")).toHaveCount(0);

    await conferir.click();
    await expect(page.getByTestId("verify")).toBeVisible();
    await expectMinTouchTarget(page.getByTestId("verify-grid").getByRole("button"));
    await expectMinTouchTarget(page.getByRole("button", { name: "Conferir número" }));
    await expectMinTouchTarget(page.getByRole("button", { name: "Retomar rodada" }));
    await expectMinTouchTarget(page.getByRole("button", { name: "Finalizar rodada" }));
    const input = await page.getByLabel("Número da cartela").boundingBox();
    expect(input).not.toBeNull();
    if (input !== null) expect(input.height).toBeGreaterThanOrEqual(44);
    await page.getByRole("button", { name: "Conferir 3", exact: true }).click();
    await page.getByRole("button", { name: `Conferir ${mode}`, exact: true }).click();
    await expectMinTouchTarget(page.getByRole("button", { name: "Limpar conferência" }));
    await expectNoHorizontalOverflow(page);
    await proof(page, `ac7-verification-${mode}`, testInfo);

    await page.getByRole("button", { name: "Finalizar rodada" }).click();
    await expect(page.getByTestId("summary")).toBeVisible();
    await expectMinTouchTarget(page.getByRole("button", { name: "Nova rodada" }));
    await expectNoHorizontalOverflow(page);
    await proof(page, `ac7-summary-${mode}`, testInfo);

    expect(await page.locator("audio, video").count()).toBe(0);
  });
}

test("Gate 1 nit: undo dialog closes on Escape and traps focus", async ({ page }, testInfo) => {
  await startRound(page, 75, [3]);
  await draw(page, 3);
  const undoButton = page.getByRole("button", { name: "Desfazer última pedra" });
  await undoButton.click();
  const dialog = page.getByTestId("undo-dialog");
  await expect(dialog).toBeVisible();
  const cancel = dialog.getByRole("button", { name: "Cancelar" });
  const confirm = dialog.getByRole("button", { name: "Desfazer", exact: true });
  await expect(cancel).toBeFocused();

  await page.keyboard.press("Tab");
  await expect(confirm).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(cancel).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(confirm).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(cancel).toBeFocused();
  await proof(page, "nit-undo-dialog-focus-trap", testInfo);

  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId("counter")).toHaveText("3 / 75");
  await expect(undoButton).toBeFocused();
});

test("Gate 1 nit: 90-ball history shows draw order as #n · ball", async ({ page }, testInfo) => {
  await startRound(page, 90);
  await draw(page, 3);
  const items = page.getByTestId("history").locator("li");
  await expect(items).toHaveCount(3);
  await expect(items.nth(0)).toHaveText(/#1\s*·\s*1/);
  await expect(items.nth(1)).toHaveText(/#2\s*·\s*2/);
  await expect(items.nth(2)).toHaveText(/#3\s*·\s*3/);
  await expect(items.nth(0)).not.toHaveText(/^\s*1\.\s*1/);
  await proof(page, "nit-history-90-order", testInfo);
});

test("Gate 1 nit: drawn prenda star is light on the deep indigo tile", async ({
  page,
}, testInfo) => {
  await startRound(page, 75, [2, 5]);
  await draw(page, 3);
  const star = page.getByTestId("star-2");
  await expect(page.getByTestId("cell-2")).toHaveAttribute("data-state", "drawn");
  const colors = await star.evaluate((el) => {
    const cell = el.closest("li");
    return {
      star: getComputedStyle(el).color,
      cell: cell === null ? null : getComputedStyle(cell).backgroundColor,
    };
  });
  // gold-light #e8b84b on indigo #3d3a5c
  expect(colors.star).toBe("rgb(232, 184, 75)");
  expect(colors.cell).toBe("rgb(61, 58, 92)");
  await page.getByTestId("board").scrollIntoViewIfNeeded();
  await proof(page, "nit-board-drawn-prenda-star", testInfo);
});
