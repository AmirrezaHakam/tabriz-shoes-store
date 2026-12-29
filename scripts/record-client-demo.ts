/**
 * Records a ~75–90s Persian walkthrough of the live Tabriz Shoes storefront for
 * the store owner. Safe by design: the reservation modal is opened, a visit day
 * is highlighted, then the modal is closed — nothing is ever submitted.
 *
 * Usage
 *   npx tsx scripts/record-client-demo.ts
 *     Headless recording → demos/kafsh-tabriz-mobile-demo.webm
 *     If ffmpeg is on PATH it also writes demos/kafsh-tabriz-mobile-demo.mp4.
 *
 *   npx tsx scripts/record-client-demo.ts --windows-record
 *     Opens a visible mobile-sized Chromium window, prints an 8s countdown so
 *     you can start Win+Alt+R (or Win+Shift+R) with your microphone, then runs
 *     the same choreography on screen.
 *
 * Set DEMO_BASE_URL to point at a different deployment (defaults to production).
 */

import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, rmSync, statSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  chromium,
  type Browser,
  type Locator,
  type Page,
  type Video,
} from "playwright";

const BASE_URL = (
  process.env.DEMO_BASE_URL ?? "https://tabriz-shoes-store.vercel.app"
).replace(/\/+$/, "");
const WINDOWS_RECORD = process.argv.includes("--windows-record");
const DEMOS_DIR = path.join(process.cwd(), "demos");
const OUTPUT_BASENAME = "kafsh-tabriz-mobile-demo";
const VIEWPORT = { width: 390, height: 844 };
const VIDEO_SIZE = { width: 390, height: 844 };
const TAP_COLOR = "#5E6E46";
const TAP_STYLE_ID = "tb-demo-tap-style";

const TAP_CSS = `
@keyframes tb-demo-tap {
  0%   { opacity: .95; transform: translate(-50%, -50%) scale(.3); }
  70%  { opacity: .55; }
  100% { opacity: 0;   transform: translate(-50%, -50%) scale(1.7); }
}
.tb-demo-tap {
  position: fixed;
  z-index: 2147483647;
  width: 56px;
  height: 56px;
  border-radius: 9999px;
  border: 2px solid ${TAP_COLOR};
  background: rgba(94, 110, 70, .18);
  box-shadow: 0 0 0 6px rgba(94, 110, 70, .10);
  pointer-events: none;
  transform: translate(-50%, -50%) scale(.3);
  animation: tb-demo-tap .72s ease-out forwards;
}
`;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function log(message: string): void {
  console.log(`[demo] ${message}`);
}

function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.round(totalSeconds));
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}

function formatBytes(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function ensureTapStyle(page: Page): Promise<void> {
  await page.evaluate(
    ({ id, css }) => {
      if (document.getElementById(id)) return;
      const style = document.createElement("style");
      style.id = id;
      style.textContent = css;
      document.head.appendChild(style);
    },
    { id: TAP_STYLE_ID, css: TAP_CSS },
  );
}

async function showTap(page: Page, x: number, y: number): Promise<void> {
  await page.evaluate(
    ({ x, y }) => {
      const ring = document.createElement("div");
      ring.className = "tb-demo-tap";
      ring.style.left = `${x}px`;
      ring.style.top = `${y}px`;
      document.body.appendChild(ring);
      window.setTimeout(() => ring.remove(), 800);
    },
    { x, y },
  );
}

async function settle(page: Page, extraMs = 900): Promise<void> {
  await page
    .waitForLoadState("networkidle", { timeout: 15_000 })
    .catch(() => undefined);
  await page
    .evaluate(async () => {
      await document.fonts.ready;
    })
    .catch(() => undefined);
  await sleep(extraMs);
}

async function openPage(page: Page, route: string): Promise<void> {
  await page.goto(`${BASE_URL}${route}`, {
    waitUntil: "domcontentloaded",
    timeout: 45_000,
  });
  await page.locator("body").waitFor({ state: "visible", timeout: 20_000 });
  await settle(page, 1_000);
  await ensureTapStyle(page);
}

/** Brief ripple at the target, then a real click. */
async function tap(page: Page, target: Locator, afterMs = 400): Promise<void> {
  await target.waitFor({ state: "visible", timeout: 20_000 });
  await target.scrollIntoViewIfNeeded().catch(() => undefined);
  await sleep(250);

  const box = await target.boundingBox();
  if (box) {
    await showTap(page, box.x + box.width / 2, box.y + box.height / 2);
    await sleep(480);
  }

  await target.click({ timeout: 15_000 });
  await sleep(afterMs);
}

async function smoothScrollBy(page: Page, deltaY: number, settleMs = 1_000): Promise<void> {
  await page.evaluate((dy) => {
    window.scrollBy({ top: dy, behavior: "smooth" });
  }, deltaY);
  await sleep(settleMs);
}

async function scrollToLocator(
  page: Page,
  target: Locator,
  offset = 150,
  settleMs = 1_100,
): Promise<void> {
  const top = await target.evaluate((element, gap) => {
    const rect = element.getBoundingClientRect();
    return Math.max(0, window.scrollY + rect.top - gap);
  }, offset);

  await page.evaluate((y) => {
    window.scrollTo({ top: y, behavior: "smooth" });
  }, top);
  await sleep(settleMs);
}

async function runChoreography(page: Page): Promise<void> {
  // ── 1/4 · Catalog ────────────────────────────────────────────────────────
  log("1/4 catalog — /shop");
  await openPage(page, "/shop");
  await page.getByRole("heading", { level: 1 }).first().waitFor({ timeout: 20_000 });
  await sleep(2_500);

  await smoothScrollBy(page, 560);
  await sleep(2_500);

  await smoothScrollBy(page, 520);
  await sleep(2_000);

  const productCard = page
    .locator('a[href^="/product/tb-101-men-sneaker"]')
    .first();
  await tap(page, productCard, 600);

  // ── 2/4 · Product detail ─────────────────────────────────────────────────
  log("2/4 product — TB-101 gallery, colorway, size, in-store stock");
  await page.waitForURL(/\/product\/tb-101-men-sneaker(\?|$)/, {
    timeout: 30_000,
  });
  await page.getByRole("heading", { name: /TB-101/ }).waitFor({ timeout: 20_000 });
  await settle(page, 900);
  await sleep(3_000);

  const topAngle = page.getByRole("button", { name: /نمای از بالا/ });
  await tap(page, topAngle, 350);
  await sleep(2_500);

  const initialColor = new URL(page.url()).searchParams.get("color");
  const swatchGroup = page.getByRole("group", { name: "انتخاب رنگ‌بندی" });
  const brownSwatch = swatchGroup.getByRole("button", {
    name: "رنگ قهوه‌ای سوخته",
  });
  const anySwatch = swatchGroup.getByRole("button");
  const secondSwatch =
    (await brownSwatch.count()) > 0 ? brownSwatch.first() : anySwatch.nth(1);

  await tap(page, secondSwatch, 500);
  await page.waitForFunction(
    (previous) =>
      new URL(window.location.href).searchParams.get("color") !== previous,
    initialColor,
    { timeout: 8_000 },
  );

  if ((await secondSwatch.getAttribute("aria-pressed")) !== "true") {
    throw new Error("Colorway did not switch to the second tint.");
  }
  await sleep(3_000);

  const size42 = page.locator('button[aria-label="سایز ۴۲"]:not([disabled])');
  if ((await size42.count()) === 0) {
    throw new Error("Size ۴۲ is not available for the selected colorway.");
  }
  await scrollToLocator(page, size42, 260);
  await sleep(1_800);
  await tap(page, size42, 600);

  if ((await size42.getAttribute("aria-pressed")) !== "true") {
    throw new Error("Size tile did not become active.");
  }
  await page
    .getByText(/موجود برای پرو/)
    .first()
    .waitFor({ state: "visible", timeout: 8_000 });
  await sleep(3_200);

  const availabilityRow = page
    .getByText("موجودی فروشگاه حضوری اصفهان")
    .first();
  await scrollToLocator(page, availabilityRow, 300);
  await sleep(2_000);

  // ── 3/4 · Reservation modal (view only — never submitted) ────────────────
  log("3/4 reservation modal — preview and close without submitting");
  const reserveButton = page.getByRole("button", { name: "رزرو برای پرو حضوری" });
  if (await reserveButton.isDisabled()) {
    throw new Error("Reserve CTA is disabled; in-store stock was not detected.");
  }
  await tap(page, reserveButton, 500);

  const dialog = page.locator('[role="dialog"][aria-label="رزرو برای پرو حضوری"]');
  await dialog.waitFor({ state: "visible", timeout: 10_000 });
  await sleep(4_500);

  const dayTiles = dialog.locator('label:has(input[name="preferredDate"])');
  const dayTile = (await dayTiles.count()) >= 2 ? dayTiles.nth(1) : dayTiles.first();
  await tap(page, dayTile, 400);
  await sleep(2_500);

  const pickedDay = dialog.locator('input[name="preferredDate"]').nth(1);
  if ((await pickedDay.count()) > 0 && !(await pickedDay.isChecked())) {
    throw new Error("Visit-day tile did not become selected.");
  }

  if ((await dialog.getByText("رزرو با موفقیت ثبت شد").count()) > 0) {
    throw new Error("Unexpected reservation receipt — refusing to continue.");
  }

  const closeButton = dialog.locator('button[aria-label="بستن"]');
  await tap(page, closeButton, 300);
  await dialog.waitFor({ state: "detached", timeout: 10_000 });
  await sleep(1_200);

  // ── 4/4 · Store page ─────────────────────────────────────────────────────
  log("4/4 store — /stores map, popup, hours and directions");
  await openPage(page, "/stores");
  await page
    .getByRole("heading", { name: /پرو حضوری، در شعبه اصفهان/ })
    .waitFor({ timeout: 20_000 });
  await sleep(2_500);

  const map = page.locator(".store-map-canvas");
  await map.waitFor({ state: "visible", timeout: 20_000 });
  await page
    .waitForFunction(
      () => document.querySelectorAll("img.leaflet-tile-loaded").length >= 4,
      undefined,
      { timeout: 20_000 },
    )
    .catch(() => log("warning: map tiles were slow; continuing with markup."));

  await scrollToLocator(page, map, 220);
  await sleep(1_800);

  const marker = page.locator(".store-map-marker").first();
  await tap(page, marker, 600);

  const popup = page.locator(".leaflet-popup-content", {
    hasText: "کیف و کفش تبریز — اصفهان",
  });
  await popup.waitFor({ state: "visible", timeout: 10_000 });
  await sleep(3_000);

  await smoothScrollBy(page, 430);
  await sleep(2_500);

  await smoothScrollBy(page, 430);
  await sleep(2_500);
}

async function countdown(seconds: number): Promise<void> {
  console.log("");
  console.log("┌──────────────────────────────────────────────────────────┐");
  console.log("│  Start the Windows recorder now: Win+Alt+R / Win+Shift+R  │");
  console.log("│  (enable the microphone in the Game Bar capture widget)   │");
  console.log("└──────────────────────────────────────────────────────────┘");
  for (let remaining = seconds; remaining > 0; remaining -= 1) {
    process.stdout.write(`\r[demo] recording starts in ${remaining}s… `);
    await sleep(1_000);
  }
  process.stdout.write("\r[demo] recording now — follow the on-screen taps.   \n");
}

function hasFfmpeg(): boolean {
  const result = spawnSync("ffmpeg", ["-version"], { stdio: "ignore" });
  return !result.error && result.status === 0;
}

function transcodeToMp4(input: string, output: string): void {
  log("ffmpeg found — transcoding to H.264 MP4 (mobile/Telegram friendly)");
  const result = spawnSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      input,
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      "22",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      "-an",
      output,
    ],
    { stdio: "inherit" },
  );

  if (result.status !== 0 || !existsSync(output)) {
    throw new Error("ffmpeg transcode failed.");
  }
}

/** Best-effort duration probe using Chromium's own media document. */
async function readVideoDuration(file: string): Promise<number | null> {
  let browser: Browser | null = null;
  try {
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    await page.goto(pathToFileURL(file).href, {
      waitUntil: "load",
      timeout: 15_000,
    });
    const duration = await page.evaluate(async () => {
      const video = document.querySelector("video");
      if (!video) return null;
      if (Number.isFinite(video.duration) && video.duration > 0) {
        return video.duration;
      }
      return await new Promise<number | null>((resolve) => {
        const finish = () =>
          resolve(Number.isFinite(video.duration) && video.duration > 0 ? video.duration : null);
        video.addEventListener("loadedmetadata", finish, { once: true });
        video.addEventListener("durationchange", finish, { once: true });
        try {
          video.currentTime = 1e9;
        } catch {
          finish();
        }
        window.setTimeout(finish, 5_000);
      });
    });
    return typeof duration === "number" ? duration : null;
  } catch {
    return null;
  } finally {
    await browser?.close().catch(() => undefined);
  }
}

async function main(): Promise<void> {
  if (!WINDOWS_RECORD) {
    mkdirSync(DEMOS_DIR, { recursive: true });
  }

  log(`base URL: ${BASE_URL}`);
  log(
    WINDOWS_RECORD
      ? "mode: visible window (record with Windows Game Bar)"
      : "mode: headless Playwright video",
  );

  const browser = await chromium.launch({
    headless: !WINDOWS_RECORD,
    args: WINDOWS_RECORD ? ["--window-size=410,900"] : [],
  });

  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: "fa-IR",
    timezoneId: "Asia/Tehran",
    ...(WINDOWS_RECORD
      ? {}
      : {
          recordVideo: {
            dir: DEMOS_DIR,
            size: VIDEO_SIZE,
          },
        }),
  });

  const page = await context.newPage();
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => pageErrors.push(error.message));

  const video: Video | null = WINDOWS_RECORD ? null : page.video();
  const startedAt = Date.now();

  try {
    if (WINDOWS_RECORD) {
      await openPage(page, "/shop");
      await countdown(8);
    }
    await runChoreography(page);

    if (WINDOWS_RECORD) {
      log("choreography complete — stop the recorder now.");
      await sleep(4_000);
    }
  } catch (error) {
    if (!WINDOWS_RECORD) {
      const failureShot = path.join(DEMOS_DIR, "demo-failure.png");
      await page.screenshot({ path: failureShot, fullPage: false }).catch(() => undefined);
      log(`failure screenshot: ${failureShot}`);
    }
    throw error;
  } finally {
    await context.close().catch(() => undefined);
    await browser.close().catch(() => undefined);
  }

  const wallSeconds = (Date.now() - startedAt) / 1000;

  if (WINDOWS_RECORD) {
    log(`visible run finished in ${formatDuration(wallSeconds)}`);
    return;
  }

  if (!video) {
    throw new Error("Playwright did not return a video handle.");
  }

  const recordedWebmPath = await video.path();
  if (!existsSync(recordedWebmPath)) {
    throw new Error(`Video file was not created: ${recordedWebmPath}`);
  }

  const webmPath = path.join(DEMOS_DIR, `${OUTPUT_BASENAME}.webm`);
  if (path.resolve(recordedWebmPath) !== path.resolve(webmPath)) {
    copyFileSync(recordedWebmPath, webmPath);
    try {
      rmSync(recordedWebmPath, { force: true });
    } catch {
      // The copy is what matters; a leftover temp file stays inside ignored demos/.
    }
  }

  let finalPath = webmPath;

  if (hasFfmpeg()) {
    const mp4Path = path.join(DEMOS_DIR, `${OUTPUT_BASENAME}.mp4`);
    transcodeToMp4(webmPath, mp4Path);
    finalPath = mp4Path;
  } else {
    log("ffmpeg is not on PATH — keeping the WebM (install ffmpeg for MP4).");
  }

  const durationSeconds = await readVideoDuration(finalPath);
  const sizeBytes = statSync(finalPath).size;

  console.log("");
  console.log("────────────────────────────────────────────────────────────");
  console.log(`  demo video : ${finalPath}`);
  console.log(`  size       : ${formatBytes(sizeBytes)}`);
  console.log(
    `  duration   : ${
      durationSeconds !== null
        ? formatDuration(durationSeconds)
        : `~${formatDuration(wallSeconds)} (recorded run)`
    }`,
  );
  console.log(`  page errors: ${pageErrors.length} · console errors: ${consoleErrors.length}`);
  console.log("────────────────────────────────────────────────────────────");

  if (pageErrors.length > 0) {
    log("page errors:");
    for (const message of pageErrors) log(`  • ${message}`);
  }
  if (consoleErrors.length > 0) {
    log("console errors:");
    for (const message of consoleErrors) log(`  • ${message}`);
  }
}

main().catch((error: unknown) => {
  console.error(`[demo] failed: ${error instanceof Error ? error.stack ?? error.message : String(error)}`);
  process.exitCode = 1;
});
