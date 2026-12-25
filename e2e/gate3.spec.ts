import { mkdirSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";

const PROOF_DIR = process.env.PROOF_DIR ?? "test-results/proof";

const LOGO_ASSETS = [
  "/logo-estandarte.webp",
  "/logo-estandarte.png",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/apple-touch-icon.png",
  "/favicon-32.png",
  "/favicon.ico",
];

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
    return Math.max(doc.scrollWidth - doc.clientWidth, document.body.scrollWidth - doc.clientWidth);
  });
  expect(overflow).toBeLessThanOrEqual(0);
}

async function openSetup(page: Page) {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByTestId("setup")).toBeVisible();
}

/** The header shows the cleaned estandarte beside the title, loaded and crisp. */
async function expectHeaderLogo(page: Page) {
  const logo = page.getByTestId("header-logo");
  await expect(logo).toBeVisible();
  await expect
    .poll(() =>
      logo.evaluate((el) => {
        const img = el as HTMLImageElement;
        return img.complete && img.naturalWidth > 0;
      }),
    )
    .toBe(true);
  const info = await logo.evaluate((el) => {
    const img = el as HTMLImageElement;
    const box = img.getBoundingClientRect();
    const picture = img.closest("picture");
    const source = picture === null ? null : picture.querySelector("source");
    const title = document.querySelector("header h1");
    const titleBox = title === null ? null : title.getBoundingClientRect();
    return {
      currentSrc: img.currentSrc,
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight,
      width: box.width,
      height: box.height,
      right: box.right,
      sourceSrcset: source === null ? null : source.getAttribute("srcset"),
      sourceType: source === null ? null : source.getAttribute("type"),
      title: title === null ? null : title.textContent,
      titleLeft: titleBox === null ? null : titleBox.left,
      viewport: document.documentElement.clientWidth,
    };
  });
  expect(info.sourceSrcset).toBe("/logo-estandarte.webp");
  expect(info.sourceType).toBe("image/webp");
  expect(info.title).toBe("Bingo da Família Santos");
  // Rendered aspect ratio matches the 777x1024 source (no stretching).
  expect(info.width / info.height).toBeCloseTo(777 / 1024, 1);
  // Logo sits to the left of the title and stays inside the viewport.
  expect(info.titleLeft).not.toBeNull();
  if (info.titleLeft !== null) expect(info.right).toBeLessThanOrEqual(info.titleLeft);
  expect(info.right).toBeLessThanOrEqual(info.viewport);
  return info;
}

async function startRound75(page: Page, prendas: number[] = []) {
  await openSetup(page);
  await page.getByRole("button", { name: /^75 bolas/ }).click();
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

async function boardCellBoxes(page: Page) {
  return page
    .getByTestId("board")
    .locator("li")
    .evaluateAll((cells) =>
      cells.map((c) => {
        const r = c.getBoundingClientRect();
        return { width: r.width, height: r.height };
      }),
    );
}

test.beforeEach(async ({ page }) => {
  await deterministicRandom(page);
});

test("AC-8 header shows the cleaned estandarte logo on setup and in an active round", async ({
  page,
}, testInfo) => {
  await openSetup(page);
  const logo = await expectHeaderLogo(page);
  expect(logo.currentSrc).toContain("/logo-estandarte.");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Bingo da Família Santos");
  await expectNoHorizontalOverflow(page);
  await proof(page, "ac8-setup-header-logo", testInfo);

  await page.getByRole("button", { name: /^75 bolas/ }).click();
  for (const p of [3, 7, 12]) {
    await page.getByRole("button", { name: `Prenda ${p}`, exact: true }).click();
  }
  await page.getByRole("button", { name: "Iniciar rodada" }).click();
  await expect(page.getByTestId("round")).toBeVisible();
  await draw(page, 7);
  await expect(page.getByTestId("counter")).toHaveText("7 / 75");
  await expectHeaderLogo(page);
  await expectNoHorizontalOverflow(page);
  await proof(page, "ac8-active-round-75-header-logo", testInfo);
});

test("AC-8 manifest icons, apple-touch-icon and favicons are the approved assets and return 200", async ({
  page,
}) => {
  await page.goto("/");
  const manifestResponse = await page.request.get("/manifest.webmanifest");
  expect(manifestResponse.status()).toBe(200);
  const manifest = await manifestResponse.json();
  const icons: { src: string; sizes: string; purpose?: string }[] = manifest.icons;
  expect(icons.map((icon) => icon.src.replace(/^\//, ""))).toEqual([
    "icon-192.png",
    "icon-512.png",
    "icon-maskable-512.png",
  ]);
  expect(icons.find((icon) => icon.src.endsWith("icon-maskable-512.png"))?.purpose).toBe(
    "maskable",
  );
  for (const icon of icons) {
    const response = await page.request.get(`/${icon.src.replace(/^\//, "")}`);
    expect(response.status(), icon.src).toBe(200);
    expect(response.headers()["content-type"], icon.src).toContain("image/png");
    expect((await response.body()).length, icon.src).toBeGreaterThan(0);
  }

  const linked = await page.evaluate(() =>
    Array.from(
      document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"], link[rel="apple-touch-icon"]'),
    ).map((link) => new URL(link.href).pathname),
  );
  expect(linked).toEqual(
    expect.arrayContaining(["/favicon-32.png", "/favicon.ico", "/apple-touch-icon.png"]),
  );
  expect(linked).not.toContain("/favicon.svg");
  for (const href of linked) {
    const response = await page.request.get(href);
    expect(response.status(), href).toBe(200);
    expect(response.headers()["content-type"], href).toMatch(/image\//);
    expect((await response.body()).length, href).toBeGreaterThan(0);
  }

  // Old placeholder icons are gone.
  for (const old of [
    "/pwa-192x192.png",
    "/pwa-512x512.png",
    "/pwa-maskable-512x512.png",
    "/favicon.svg",
  ]) {
    const response = await page.request.get(old);
    const type = response.headers()["content-type"] ?? "";
    // SPA fallback may answer index.html; it must not be an image.
    expect(type, old).not.toMatch(/image\//);
  }
});

test("AC-8 logo and icons are precached and the header logo renders offline", async ({
  page,
  context,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await startRound75(page, [3, 7]);
  await draw(page, 5);
  await waitForServiceWorker(page);

  const cached = await page.evaluate(async () => {
    const paths: string[] = [];
    for (const key of await caches.keys()) {
      const cache = await caches.open(key);
      for (const request of await cache.keys()) paths.push(new URL(request.url).pathname);
    }
    return paths;
  });
  for (const asset of LOGO_ASSETS) {
    expect(cached, asset).toContain(asset);
  }

  await context.setOffline(true);
  expect(await page.evaluate(() => navigator.onLine)).toBe(false);
  await page.reload();
  await expect(page.getByTestId("round")).toBeVisible();
  await expect(page.getByTestId("counter")).toHaveText("5 / 75");
  const logo = await expectHeaderLogo(page);
  // The logo really came from the cache while offline: fetch it again offline.
  for (const asset of ["/logo-estandarte.webp", "/logo-estandarte.png"]) {
    const ok = await page.evaluate(async (url) => {
      const response = await fetch(url);
      return response.ok && (await response.blob()).size > 0;
    }, asset);
    expect(ok, asset).toBe(true);
  }
  expect(logo.naturalWidth).toBeGreaterThan(0);
  await expectNoHorizontalOverflow(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await proof(page, "ac8-offline-active-round-header-logo", testInfo);

  // Drawing keeps working offline with the logo still shown.
  await draw(page, 1);
  await expect(page.getByTestId("counter")).toHaveText("6 / 75");
  await expectHeaderLogo(page);
  expect(errors).toEqual([]);
  await context.setOffline(false);
});

test("Gate 2 nit: manifest allows tablet rotation", async ({ page }) => {
  const manifest = await (await page.request.get("/manifest.webmanifest")).json();
  expect(manifest.orientation === undefined || manifest.orientation === "any").toBe(true);
});

test("Gate 2 nit: 75-ball board tiles are capped on tablet and stay >= 44 px", async ({
  page,
}, testInfo) => {
  await startRound75(page, [2, 5]);
  await draw(page, 4);
  const cells = await boardCellBoxes(page);
  expect(cells).toHaveLength(75);
  const viewport = page.viewportSize();
  const isTablet = viewport !== null && viewport.width >= 768;
  for (const cell of cells) {
    expect(cell.height).toBeGreaterThanOrEqual(44);
    if (isTablet) {
      expect(cell.height).toBeLessThanOrEqual(64);
      expect(cell.height).toBeLessThan(cell.width);
    }
  }
  if (isTablet) {
    // Whole board fits within roughly one extra viewport below the controls.
    const board = await page.getByTestId("board").boundingBox();
    expect(board).not.toBeNull();
    if (board !== null) expect(board.height).toBeLessThanOrEqual(15 * 64 + 14 * 4 + 1);
  }
  await expectNoHorizontalOverflow(page);
  await page.getByTestId("board").scrollIntoViewIfNeeded();
  await proof(page, "nit-board-75-tablet-capped", testInfo);
});
