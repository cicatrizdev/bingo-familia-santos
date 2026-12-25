import { mkdirSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";

const PROOF_DIR = process.env.PROOF_DIR ?? "test-results/proof";

/**
 * Makes crypto.getRandomValues fill zeros, so every random index is 0 and the
 * engine draws the smallest remaining ball: 1, 2, 3, ... in order.
 */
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
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

async function expectTouchTarget(page: Page, name: string) {
  const box = await page.getByRole("button", { name, exact: true }).boundingBox();
  expect(box).not.toBeNull();
  if (box !== null) {
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.width).toBeGreaterThanOrEqual(44);
  }
}

/** Opens a fresh setup screen, discarding any round persisted by Gate 2 storage. */
async function freshSetup(page: Page) {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByTestId("setup")).toBeVisible();
}

async function startRound(page: Page, mode: 75 | 90, prendas: number[] = []) {
  await freshSetup(page);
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

test.beforeEach(async ({ page }) => {
  await deterministicRandom(page);
});

test("AC-1 setup screen, random prendas, fresh 75 and 90 boards", async ({ page }, testInfo) => {
  await freshSetup(page);
  await expect(page.getByRole("heading", { name: "Bingo da Família Santos" })).toBeVisible();
  await page.getByLabel("Quantidade aleatória").fill("4");
  await page.getByRole("button", { name: "Sortear prendas" }).click();
  await expect(page.getByTestId("setup-prendas")).toContainText("Prendas escolhidas (4)");
  // Random prendas stay editable: remove one manually.
  const text = (await page.getByTestId("setup-prendas").textContent()) ?? "";
  const numbers = (text.split(":")[1] ?? "").match(/\d+/g) ?? [];
  expect(numbers).toHaveLength(4);
  await page.getByRole("button", { name: `Prenda ${numbers[0]}`, exact: true }).click();
  await expect(page.getByTestId("setup-prendas")).toContainText("Prendas escolhidas (3)");
  await page.getByRole("button", { name: "Limpar prendas" }).click();
  for (const p of [7, 33, 61]) {
    await page.getByRole("button", { name: `Prenda ${p}`, exact: true }).click();
  }
  await expect(page.getByTestId("setup-prendas")).toContainText("B 7, N 33, O 61");
  await expectNoHorizontalOverflow(page);
  await proof(page, "ac1-setup-75-prendas", testInfo);

  await page.getByRole("button", { name: /^90 bolas/ }).click();
  await expect(page.getByTestId("prenda-selector").getByRole("button")).toHaveCount(90);
  await page.getByRole("button", { name: "Prenda 88", exact: true }).click();
  await expect(page.getByTestId("setup-prendas")).toContainText("88");
  await proof(page, "ac1-setup-90-prendas", testInfo);

  await page.getByRole("button", { name: "Iniciar rodada" }).click();
  await expect(page.getByTestId("counter")).toHaveText("0 / 90");
  await expect(page.getByTestId("board").locator("li")).toHaveCount(90);
  await expect(page.getByTestId("board").locator('[data-state="undrawn"]')).toHaveCount(90);
  await expect(page.locator('[aria-hidden="true"]', { hasText: /^B$/ })).toHaveCount(0);
  await expectNoHorizontalOverflow(page);
  await proof(page, "ac1-fresh-board-90", testInfo);

  await startRound(page, 75, [7, 33, 61]);
  await expect(page.getByTestId("counter")).toHaveText("0 / 75");
  await expect(page.getByTestId("board").locator("li")).toHaveCount(75);
  await expect(page.getByTestId("board").locator('[data-state="undrawn"]')).toHaveCount(75);
  await expect(page.getByTestId("board").locator('[data-prenda="true"]')).toHaveCount(3);
  await expectNoHorizontalOverflow(page);
  await proof(page, "ac1-fresh-board-75", testInfo);
});

test("AC-2 draws without repeats, history, counter and exhausted state", async ({
  page,
}, testInfo) => {
  await startRound(page, 75, [7, 33, 61]);
  await draw(page, 12);
  await expect(page.getByTestId("counter")).toHaveText("12 / 75");
  await expect(page.getByTestId("current-letter")).toHaveText("B");
  await expect(page.getByTestId("current-number")).toHaveText("12");
  const history = await page
    .getByTestId("history")
    .locator("li")
    .evaluateAll((items) => items.map((item) => item.getAttribute("data-ball")));
  expect(history).toEqual(Array.from({ length: 12 }, (_, i) => String(i + 1)));
  await expectTouchTarget(page, "Sortear");
  await expectTouchTarget(page, "BINGO! Conferir");
  await expectNoHorizontalOverflow(page);
  await proof(page, "ac2-mid-round-history-75", testInfo);

  await draw(page, 63);
  await expect(page.getByTestId("counter")).toHaveText("75 / 75");
  await expect(page.getByRole("button", { name: "Sortear", exact: true })).toBeDisabled();
  await expect(page.getByTestId("exhausted")).toContainText("Todas as 75 pedras foram sorteadas.");
  await expect(page.getByTestId("history").locator("li")).toHaveCount(75);
  await proof(page, "ac2-exhausted-75", testInfo);

  await startRound(page, 90);
  await draw(page, 20);
  await expect(page.getByTestId("counter")).toHaveText("20 / 90");
  await expect(page.getByTestId("current-letter")).toHaveCount(0);
  await expect(page.getByTestId("current-number")).toHaveText("20");
  await draw(page, 70);
  await expect(page.getByTestId("counter")).toHaveText("90 / 90");
  await expect(page.getByRole("button", { name: "Sortear", exact: true })).toBeDisabled();
  await expect(page.getByTestId("exhausted")).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await proof(page, "ac2-exhausted-90", testInfo);
});

test("AC-3 PRENDA! callout only on prenda draws, with prenda summary", async ({
  page,
}, testInfo) => {
  await startRound(page, 75, [7, 33, 61]);
  await draw(page, 6);
  await expect(page.getByTestId("prenda-callout")).toHaveCount(0);
  await draw(page, 1); // 7
  await expect(page.getByTestId("current-number")).toHaveText("7");
  await expect(page.getByTestId("prenda-callout")).toHaveText("PRENDA!");
  await expect(page.getByTestId("prendas-configured")).toHaveText("3");
  await expect(page.getByTestId("prendas-drawn")).toHaveText("1");
  await expect(page.getByTestId("prendas-remaining")).toHaveText("2");
  await expect(page.getByTestId("cell-7")).toHaveAttribute("data-prenda", "true");
  await expect(page.getByTestId("cell-7")).toHaveAttribute("data-state", "last");
  await expect(page.getByTestId("cell-33")).toHaveAttribute("data-state", "undrawn");
  await expect(page.getByTestId("cell-33")).toHaveAttribute("data-prenda", "true");
  await proof(page, "ac3-prenda-callout-75", testInfo);

  await draw(page, 1); // 8, not a prenda
  await expect(page.getByTestId("prenda-callout")).toHaveCount(0);
  await expect(page.getByTestId("cell-7")).toHaveAttribute("data-state", "drawn");
  await expect(page.getByTestId("cell-7")).toHaveAttribute("data-prenda", "true");
  await proof(page, "ac3-board-drawn-and-remaining-prendas", testInfo);
});

test("AC-4 board legend and undo last draw with confirmation", async ({ page }, testInfo) => {
  await startRound(page, 75, [7, 33, 61]);
  await draw(page, 10);
  await expect(page.getByTestId("legend")).toContainText("Não sorteada");
  await expect(page.getByTestId("legend")).toContainText("Sorteada");
  await expect(page.getByTestId("legend")).toContainText("Última pedra");
  await expect(page.getByTestId("legend")).toContainText("Prenda");
  await expect(page.getByTestId("cell-10")).toHaveAttribute("data-state", "last");
  await expect(page.getByTestId("cell-7")).toHaveAttribute("data-state", "drawn");
  await proof(page, "ac4-board-legend-states", testInfo);

  await page.getByRole("button", { name: "Desfazer última pedra" }).click();
  await expect(page.getByTestId("undo-dialog")).toBeVisible();
  await expect(page.getByTestId("undo-dialog")).toContainText(
    "A pedra B 10 voltará para o sorteio.",
  );
  await proof(page, "ac4-undo-confirmation", testInfo);

  await page.getByRole("button", { name: "Cancelar" }).click();
  await expect(page.getByTestId("counter")).toHaveText("10 / 75");

  await page.getByRole("button", { name: "Desfazer última pedra" }).click();
  await page.getByRole("button", { name: "Desfazer", exact: true }).click();
  await expect(page.getByTestId("counter")).toHaveText("9 / 75");
  await expect(page.getByTestId("current-number")).toHaveText("9");
  await expect(page.getByTestId("cell-10")).toHaveAttribute("data-state", "undrawn");
  await expect(page.getByTestId("cell-9")).toHaveAttribute("data-state", "last");
  await expect(page.getByTestId("history").locator("li")).toHaveCount(9);
  await expect(page.getByTestId("prendas-drawn")).toHaveText("1");
  await proof(page, "ac4-after-undo", testInfo);

  // The undone ball is back in the pool and is drawn again next.
  await draw(page, 1);
  await expect(page.getByTestId("current-number")).toHaveText("10");
});

test("AC-5 BINGO! Conferir pauses, verifies, resumes and finishes", async ({ page }, testInfo) => {
  await startRound(page, 90, [5, 50]);
  await draw(page, 15);
  await page.getByRole("button", { name: "BINGO! Conferir" }).click();
  await expect(page.getByTestId("verify")).toBeVisible();
  await expect(page.getByTestId("paused-banner")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sortear", exact: true })).toBeDisabled();

  await page.getByRole("button", { name: "Conferir 12", exact: true }).click();
  await page.getByLabel("Número da cartela").fill("15");
  await page.getByLabel("Número da cartela").press("Enter");
  await page.getByRole("button", { name: "Conferir 42", exact: true }).click();
  await page.getByLabel("Número da cartela").fill("77");
  await page.getByRole("button", { name: "Conferir número" }).click();

  const results = page.getByTestId("check-results").locator("li");
  await expect(results).toHaveCount(4);
  await expect(page.locator('[data-ball="12"][data-result="drawn"]')).toContainText("Sorteada");
  await expect(page.locator('[data-ball="15"][data-result="drawn"]')).toContainText("Sorteada");
  await expect(page.locator('[data-ball="42"][data-result="not-drawn"]')).toContainText(
    "Não sorteada",
  );
  await expect(page.locator('[data-ball="77"][data-result="not-drawn"]')).toContainText(
    "Não sorteada",
  );
  await expectNoHorizontalOverflow(page);
  await proof(page, "ac5-paused-verification-hit-and-miss", testInfo);

  await page.getByRole("button", { name: "Retomar rodada" }).click();
  await expect(page.getByTestId("verify")).toHaveCount(0);
  await expect(page.getByTestId("counter")).toHaveText("15 / 90");
  await expect(page.getByTestId("current-number")).toHaveText("15");
  await expect(page.getByRole("button", { name: "Sortear", exact: true })).toBeEnabled();
  await expect(page.getByTestId("history").locator("li")).toHaveCount(15);
  await proof(page, "ac5-resumed-round", testInfo);

  await draw(page, 1);
  await expect(page.getByTestId("counter")).toHaveText("16 / 90");
  await page.getByRole("button", { name: "BINGO! Conferir" }).click();
  await page.getByRole("button", { name: "Finalizar rodada" }).click();
  await expect(page.getByTestId("summary")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Rodada finalizada" })).toBeVisible();
  await expect(page.getByTestId("summary-drawn")).toHaveText("16 / 90");
  await proof(page, "ac5-finished-summary", testInfo);

  await page.getByRole("button", { name: "Nova rodada" }).click();
  await expect(page.getByTestId("setup")).toBeVisible();
  await expect(page.getByRole("button", { name: /^90 bolas/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByTestId("setup-prendas")).toContainText("Prendas escolhidas (0)");
});

test("silent app: no audio or video elements", async ({ page }) => {
  await startRound(page, 75);
  expect(await page.locator("audio, video").count()).toBe(0);
});
