// End-to-end tests: loads the built extension into Chromium and uses it.
//
//   npm run build && npm run test:e2e
//
// Needs Playwright's Chromium ("npx playwright install chromium"), or set
// CHROMIUM_PATH to another Chromium or Chrome for Testing build. (Branded
// Google Chrome no longer loads unpacked extensions from the command line.)

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const extPath = join(root, "dist", "extension");
const sitePath = join(root, "dist", "site");
const samplePdf = await readFile(join(root, "site", "sample.pdf"));
const protectedPdf = await readFile(join(root, "tests", "fixtures", "protected.pdf"));

// ---- a small web server with PDFs sent in different ways ----
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".pdf": "application/pdf", ".png": "image/png", ".json": "application/json", ".wasm": "application/wasm", ".svg": "image/svg+xml" };
const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const send = (status, headers, body) => {
    res.writeHead(status, headers);
    res.end(body);
  };
  switch (url.pathname) {
    case "/guide.pdf":
      return send(200, { "content-type": "application/pdf" }, samplePdf);
    case "/files/report.pdf":
      return send(200, { "content-type": "application/octet-stream" }, samplePdf);
    case "/get":
      return send(200, { "content-type": "application/octet-stream", "content-disposition": 'inline; filename="named.pdf"' }, samplePdf);
    case "/drive":
      return send(200, { "content-type": "application/pdf", "content-disposition": 'attachment; filename="saved.pdf"' }, samplePdf);
    case "/protected.pdf":
      return send(200, { "content-type": "application/pdf" }, protectedPdf);
    case "/page.html":
      return send(200, { "content-type": "text/html" }, "<!doctype html><title>Plain page</title><p>Not a PDF</p>");
    case "/missing.pdf":
      return send(404, { "content-type": "text/html" }, "Not found");
  }
  if (url.pathname.startsWith("/site/")) {
    const file = normalize(join(sitePath, decodeURIComponent(url.pathname.slice(6)) || "index.html"));
    if (!file.startsWith(sitePath)) return send(403, {}, "");
    try {
      const body = await readFile(file.endsWith("/") ? join(file, "index.html") : file);
      return send(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" }, body);
    } catch {
      return send(404, {}, "");
    }
  }
  send(404, {}, "");
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;

// ---- browser with the extension ----
const userData = await mkdtemp(join(tmpdir(), "pressroom-e2e-"));
const context = await chromium.launchPersistentContext(userData, {
  channel: "chromium",
  headless: true,
  executablePath: process.env.CHROMIUM_PATH || undefined,
  acceptDownloads: true,
  args: [`--disable-extensions-except=${extPath}`, `--load-extension=${extPath}`],
});
let [worker] = context.serviceWorkers();
worker ??= await context.waitForEvent("serviceworker");
const extId = new URL(worker.url()).host;
// Wait until the extension has registered its PDF rules.
for (let i = 0; i < 50 && !(await worker.evaluate(() => chrome.declarativeNetRequest.getDynamicRules())).length; i++) {
  await new Promise((r) => setTimeout(r, 100));
}
const viewerPrefix = `chrome-extension://${extId}/viewer/viewer.html`;

// Replace speech with a fake that records what would be said, so read aloud
// can be tested without audio.
await context.addInitScript(() => {
  const spoken = [];
  globalThis.__spoken = spoken;
  const fake = {
    speaking: false,
    paused: false,
    pending: false,
    getVoices: () => [],
    addEventListener() {},
    cancel() {
      this.current = null;
    },
    pause() {},
    resume() {},
    speak(u) {
      spoken.push(u.text);
      this.current = u;
      setTimeout(() => {
        if (this.current === u) u.onend?.({});
      }, 15);
    },
  };
  Object.defineProperty(globalThis, "speechSynthesis", { value: fake, configurable: true });
  globalThis.print = () => {
    globalThis.__printed = document.querySelectorAll("#printContainer img").length;
  };
});

const results = [];
async function test(name, fn) {
  try {
    await fn();
    results.push(["ok", name]);
    console.log(`  ✓ ${name}`);
  } catch (error) {
    results.push(["fail", name, error]);
    console.log(`  ✗ ${name}\n    ${String(error.stack || error).split("\n").slice(0, 4).join("\n    ")}`);
  }
}

function watchErrors(page) {
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });
  return errors;
}

async function openViewer(url) {
  const page = await context.newPage();
  const errors = watchErrors(page);
  await page.goto(url);
  await page.waitForFunction(() => window.PressroomViewer?.pdfDocument && document.querySelector(".page canvas"), null, { timeout: 20000 });
  await page.waitForTimeout(300);
  return { page, errors };
}

console.log(`Extension ${extId}`);
let viewer;

await test("opens a PDF from a website in the viewer", async () => {
  viewer = await openViewer(`${base}/guide.pdf`);
  assert.ok(viewer.page.url().startsWith(`${viewerPrefix}?file=${base}/guide.pdf`), viewer.page.url());
  assert.equal(await viewer.page.textContent("#pageCount"), "of 6");
  assert.match(await viewer.page.title(), /Pressroom PDF Viewer guide/);
});

const { page } = viewer;

await test("shows page thumbnails and bookmarks", async () => {
  assert.equal(await page.locator(".thumb").count(), 6);
  // Bookmarks open first when a PDF has them.
  assert.equal(await page.getAttribute("#tabOutline", "aria-selected"), "true");
  await page.click("#tabThumbs");
  await page.waitForFunction(() => document.querySelectorAll(".thumb canvas").length >= 3);
  await page.click("#tabOutline");
  const titles = await page.locator(".outline a").allTextContents();
  assert.deepEqual(titles.slice(0, 3), ["Welcome", "In this guide", "Finding your way around"]);
  await page.click('.outline a:text("Search")');
  await page.waitForFunction(() => window.PressroomViewer.pdfViewer.currentPageNumber === 4);
});

await test("moves between pages", async () => {
  await page.click("#tabThumbs");
  await page.click('.thumb[data-page="1"]');
  await page.waitForFunction(() => window.PressroomViewer.pdfViewer.currentPageNumber === 1);
  await page.click("#nextPage");
  await page.waitForFunction(() => document.querySelector("#pageNumber").value === "2");
  await page.fill("#pageNumber", "5");
  await page.press("#pageNumber", "Enter");
  await page.waitForFunction(() => window.PressroomViewer.pdfViewer.currentPageNumber === 5);
  await page.keyboard.press("Home");
  await page.waitForFunction(() => window.PressroomViewer.pdfViewer.currentPageNumber === 1);
  await page.keyboard.press("n");
  await page.waitForFunction(() => window.PressroomViewer.pdfViewer.currentPageNumber === 2);
  assert.equal(await page.getAttribute('.thumb[data-page="2"]', "aria-current"), "page");
});

await test("zooms", async () => {
  await page.selectOption("#zoomSelect", "page-width");
  await page.waitForFunction(() => window.PressroomViewer.pdfViewer.currentScaleValue === "page-width");
  await page.selectOption("#zoomSelect", "1");
  await page.click("#zoomIn");
  await page.waitForFunction(() => window.PressroomViewer.pdfViewer.currentScale > 1);
  assert.equal(await page.inputValue("#zoomSelect"), "custom");
  assert.match(await page.textContent("#customZoom"), /^\d+%$/);
  await page.keyboard.press("Control+0");
  await page.waitForFunction(() => window.PressroomViewer.pdfViewer.currentScaleValue === "auto");
});

await test("searches the document", async () => {
  await page.keyboard.press("Control+f");
  assert.equal(await page.isVisible("#findbar"), true);
  await page.fill("#findInput", "pressroom");
  await page.waitForFunction(() => /of \d+ matches/.test(document.querySelector("#findResult").textContent), null, { timeout: 10000 });
  const text = await page.textContent("#findResult");
  assert.ok(Number(text.match(/of (\d+)/)[1]) >= 5, text);
  await page.waitForSelector(".textLayer .highlight.selected");
  await page.fill("#findInput", "zzqxj");
  await page.waitForFunction(() => document.querySelector("#findResult").textContent === "No matches");
  await page.keyboard.press("Escape");
  assert.equal(await page.isVisible("#findbar"), false);
});

await test("rotates and changes page display", async () => {
  await page.click("#rotateCw");
  assert.equal(await page.evaluate(() => window.PressroomViewer.pdfViewer.pagesRotation), 90);
  await page.keyboard.press("Shift+R");
  assert.equal(await page.evaluate(() => window.PressroomViewer.pdfViewer.pagesRotation), 0);
  await page.click("#viewMenuBtn");
  await page.click('#viewMenu [data-spread="1"]');
  assert.equal(await page.evaluate(() => window.PressroomViewer.pdfViewer.spreadMode), 1);
  assert.equal(await page.getAttribute('#viewMenu [data-spread="1"]', "aria-checked"), "true");
  await page.click('#viewMenu [data-scroll="3"]');
  assert.equal(await page.evaluate(() => window.PressroomViewer.pdfViewer.scrollMode), 3);
  await page.click('#viewMenu [data-scroll="0"]');
  await page.click('#viewMenu [data-spread="0"]');
  await page.click('#viewMenu [data-tool="hand"]');
  assert.equal(await page.evaluate(() => document.body.classList.contains("hand-tool")), true);
  await page.keyboard.press("Escape");
  await page.keyboard.press("s");
  assert.equal(await page.evaluate(() => document.body.classList.contains("hand-tool")), false);
});

await test("night reading and sidebar toggle", async () => {
  await page.click("#nightToggle");
  assert.equal(await page.evaluate(() => document.body.classList.contains("night")), true);
  await page.click("#nightToggle");
  await page.keyboard.press("F4");
  assert.equal(await page.evaluate(() => document.body.classList.contains("sidebar-closed")), true);
  await page.keyboard.press("F4");
  assert.equal(await page.evaluate(() => document.body.classList.contains("sidebar-closed")), false);
});

await test("shows document properties", async () => {
  await page.click("#moreMenuBtn");
  await page.click('#moreMenu [data-action="properties"]');
  const text = await page.textContent("#propList");
  assert.match(text, /Pressroom PDF Viewer guide/);
  assert.match(text, /Pixel Peak Tools/);
  assert.match(text, /8\.50 × 11\.00 in \(216 × 279 mm\), Letter/);
  assert.match(text, /Pages6/);
  await page.click('#propertiesDialog button[value="close"]');
});

await test("saves a copy", async () => {
  const [download] = await Promise.all([page.waitForEvent("download"), page.click("#downloadBtn")]);
  assert.equal(download.suggestedFilename(), "guide.pdf");
  const saved = await readFile(await download.path());
  assert.equal(saved.length, samplePdf.length);
});

await test("prints every page", async () => {
  await page.click("#printBtn");
  await page.waitForFunction(() => globalThis.__printed !== undefined, null, { timeout: 30000 });
  assert.equal(await page.evaluate(() => globalThis.__printed), 6);
});

await test("reads aloud with highlighting and turns pages", async () => {
  await page.keyboard.press("Home");
  await page.click("#readToggle");
  assert.equal(await page.isVisible("#readbar"), true);
  await page.click("#readPlay");
  await page.waitForFunction(() => globalThis.__spoken.length >= 2);
  const firstTwo = await page.evaluate(() => globalThis.__spoken.slice(0, 6).join(" | "));
  assert.match(firstTwo, /Pressroom PDF Viewer/);
  await page.waitForFunction(() => window.PressroomViewer.pdfViewer.currentPageNumber >= 2, null, { timeout: 15000 });
  await page.click("#readPlay"); // pause
  assert.match(await page.textContent("#readStatus"), /Paused on page \d/);
  const count = await page.evaluate(() => globalThis.__spoken.length);
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => globalThis.__spoken.length), count, "kept speaking after pause");
  await page.click("#readPlay"); // resume
  await page.waitForFunction((n) => globalThis.__spoken.length > n, count);
  await page.waitForSelector(".page > .read-now", { timeout: 5000 });
  await page.click("#readStop");
  assert.equal(await page.locator(".page > .read-now").count(), 0);
  const all = await page.evaluate(() => globalThis.__spoken);
  assert.ok(all.every((t) => t.length <= 230), "a spoken piece was too long");
  assert.ok(all.some((t) => /Pressroom PDF Viewer is a free PDF reader/.test(t)), all.slice(0, 8).join(" | "));
});

await test("reads only the selected text", async () => {
  await page.evaluate(() => {
    globalThis.__spoken.length = 0;
    const span = [...document.querySelectorAll(".textLayer span")].find((s) => /free PDF reader/.test(s.textContent));
    const r = document.createRange();
    r.selectNodeContents(span);
    getSelection().removeAllRanges();
    getSelection().addRange(r);
  });
  await page.click("#readPlay");
  await page.waitForFunction(() => /selection/.test(document.querySelector("#readStatus").textContent), null, { timeout: 5000 });
  const spoken = await page.evaluate(() => globalThis.__spoken);
  assert.ok(spoken.length >= 1 && spoken.every((t) => !/Pressroom PDF Viewer guide/.test(t)), spoken.join(" | "));
  await page.evaluate(() => getSelection().removeAllRanges());
  await page.click("#readClose");
});

await test("remembers the last page", async () => {
  await page.evaluate(() => (window.PressroomViewer.pdfViewer.currentPageNumber = 4));
  await page.waitForTimeout(1200);
  const again = await openViewer(`${base}/guide.pdf`);
  await again.page.waitForFunction(() => window.PressroomViewer.pdfViewer.currentPageNumber === 4, null, { timeout: 5000 });
  assert.match(await again.page.textContent("#toast"), /page 4/);
  await again.page.close();
});

await test("has no errors in the console", async () => {
  assert.deepEqual(viewer.errors, []);
});

await test("opens a PDF sent as a generic file with a .pdf address", async () => {
  const v = await openViewer(`${base}/files/report.pdf`);
  assert.ok(v.page.url().startsWith(viewerPrefix));
  await v.page.close();
});

await test("opens a PDF named in Content-Disposition", async () => {
  const v = await openViewer(`${base}/get?id=7`);
  assert.ok(v.page.url().startsWith(viewerPrefix));
  await v.page.waitForFunction(() => /named\.pdf|guide/.test(document.title));
  await v.page.close();
});

await test("leaves download links as downloads", async () => {
  const p = await context.newPage();
  const [download] = await Promise.all([
    p.waitForEvent("download", { timeout: 10000 }),
    p.goto(`${base}/drive?export=download`).catch(() => {}),
  ]);
  assert.equal(download.suggestedFilename(), "saved.pdf");
  await p.close();
});

await test("leaves ordinary pages alone", async () => {
  const p = await context.newPage();
  await p.goto(`${base}/page.html`);
  assert.equal(p.url(), `${base}/page.html`);
  await p.close();
});

await test("asks for the password of a protected PDF", async () => {
  const p = await context.newPage();
  await p.goto(`${base}/protected.pdf`);
  await p.waitForSelector("#passwordDialog[open]");
  await p.fill("#pwInput", "wrong");
  await p.click('#passwordDialog button[value="ok"]');
  await p.waitForFunction(() => /didn't work/.test(document.querySelector("#pwHint").textContent) && document.querySelector("#passwordDialog").open);
  await p.fill("#pwInput", "pressroom");
  await p.click('#passwordDialog button[value="ok"]');
  await p.waitForFunction(() => document.querySelector("#pageCount").textContent === "of 2");
  await p.close();
});

await test("explains when a PDF can't be found", async () => {
  const p = await context.newPage();
  await p.goto(`${viewerPrefix}?file=${encodeURIComponent(`${base}/missing.pdf`)}`);
  await p.waitForFunction(() => /couldn't be opened/.test(document.querySelector(".welcome-card h1").textContent));
  assert.match(await p.textContent(".welcome-card p"), /404/);
  assert.ok(await p.isVisible(".welcome-card .fallback"));
  await p.close();
});

await test("opens a PDF from this device", async () => {
  const p = await context.newPage();
  const errors = watchErrors(p);
  await p.goto(viewerPrefix);
  assert.ok(await p.isVisible("#welcome"));
  await p.setInputFiles("#fileInput", join(root, "site", "sample.pdf"));
  await p.waitForFunction(() => document.querySelector("#pageCount").textContent === "of 6");
  assert.deepEqual(errors, []);
  await p.close();
});

await test("popup turns automatic opening off and on", async () => {
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extId}/popup/popup.html`);
  assert.equal(await popup.isChecked("#autoOpen"), true);
  await popup.uncheck("#autoOpen");
  await popup.waitForTimeout(500);
  const p = await context.newPage();
  await p.goto(`${base}/guide.pdf`).catch(() => {});
  await p.waitForTimeout(500);
  assert.ok(!p.url().startsWith("chrome-extension://"), p.url());
  await p.close();
  await popup.check("#autoOpen");
  for (let i = 0; i < 50 && !(await worker.evaluate(() => chrome.declarativeNetRequest.getDynamicRules())).length; i++) {
    await popup.waitForTimeout(100);
  }
  const p2 = await context.newPage();
  // A new address, so the browser can't reuse the copy it already downloaded.
  await p2.goto(`${base}/guide.pdf?again=1`);
  assert.ok(p2.url().startsWith(viewerPrefix), p2.url());
  await p2.close();
  await popup.close();
});

await test("website demo works without the extension APIs", async () => {
  const p = await context.newPage();
  const errors = watchErrors(p);
  await p.goto(`${base}/site/app/viewer/viewer.html?file=../../sample.pdf`);
  await p.waitForFunction(() => document.querySelector("#pageCount").textContent === "of 6", null, { timeout: 20000 });
  await p.click("#moreMenuBtn");
  await p.click('#moreMenu [data-action="settings"]');
  assert.equal(await p.isVisible("#setAutoOpenRow"), false);
  assert.deepEqual(errors, []);
  await p.close();
});

await context.close();
server.close();
await rm(userData, { recursive: true, force: true });

const failed = results.filter((r) => r[0] === "fail");
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
process.exit(failed.length ? 1 : 0);
