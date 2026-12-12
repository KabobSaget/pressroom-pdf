// Pressroom PDF Viewer: the viewer page.
// Built on PDF.js (https://mozilla.github.io/pdf.js/) by Mozilla, Apache License 2.0.

import * as pdfjsLib from "../vendor/pdfjs/build/pdf.min.mjs";
import {
  EventBus,
  FindState,
  LinkTarget,
  PDFFindController,
  PDFLinkService,
  PDFViewer,
  ScrollMode,
  SpreadMode,
} from "../vendor/pdfjs/web/pdf_viewer.mjs";
import { loadSettings, saveSettings } from "../shared/settings.js";
import { ReadAloud } from "./readaloud.js";
import { printDocument } from "./printing.js";

const VENDOR = new URL("../vendor/pdfjs/", import.meta.url).href;
pdfjsLib.GlobalWorkerOptions.workerSrc = `${VENDOR}build/pdf.worker.min.mjs`;

const isExtension = typeof chrome !== "undefined" && !!chrome.runtime?.id;
const $ = (id) => document.getElementById(id);
const els = {
  container: $("viewerContainer"),
  viewer: $("viewer"),
  pageNumber: $("pageNumber"),
  pageCount: $("pageCount"),
  zoomSelect: $("zoomSelect"),
  customZoom: $("customZoom"),
  thumbs: $("thumbs"),
  outline: $("outline"),
  findbar: $("findbar"),
  findInput: $("findInput"),
  findResult: $("findResult"),
  welcome: $("welcome"),
  loading: $("loading"),
  loadingText: $("loadingText"),
  toast: $("toast"),
  fileInput: $("fileInput"),
};

// ---------------------------------------------------------------- state ----
let settings = await loadSettings();
let pdfDocument = null;
let loadingTask = null;
let docInfo = { url: "", filename: "document.pdf", title: "", fingerprint: "" };
let toastTimer = 0;
let presentationRestore = null;
let thumbObserver = null;
const thumbState = new Map(); // page number -> { button, rendered }
let thumbQueue = Promise.resolve();

// ------------------------------------------------------------ PDF.js set-up -
const eventBus = new EventBus();
const linkService = new PDFLinkService({
  eventBus,
  externalLinkTarget: LinkTarget.BLANK,
  externalLinkRel: "noopener noreferrer nofollow",
});
const findController = new PDFFindController({ eventBus, linkService });
const pdfViewer = new PDFViewer({
  container: els.container,
  viewer: els.viewer,
  eventBus,
  linkService,
  findController,
  annotationMode: pdfjsLib.AnnotationMode.ENABLE_FORMS,
  removePageBorders: true,
});
linkService.setViewer(pdfViewer);

const readAloud = new ReadAloud({
  pdfViewer,
  eventBus,
  getDocument: () => pdfDocument,
  ui: {
    bar: $("readbar"),
    play: $("readPlay"),
    stop: $("readStop"),
    back: $("readBack"),
    fwd: $("readFwd"),
    voice: $("readVoice"),
    rate: $("readRate"),
    rateOut: $("readRateOut"),
    follow: $("readFollow"),
    status: $("readStatus"),
  },
  settings,
  save: saveSettings,
});

// ---------------------------------------------------------------- helpers --
function toast(message, ms = 3500) {
  clearTimeout(toastTimer);
  els.toast.textContent = message;
  els.toast.hidden = false;
  if (ms) {
    toastTimer = setTimeout(() => (els.toast.hidden = true), ms);
  }
}

function setPressed(button, on) {
  button.setAttribute("aria-pressed", String(!!on));
}

function applyTheme() {
  const dark =
    settings.theme === "dark" ||
    (settings.theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme);

function applyNight() {
  document.body.classList.toggle("night", !!settings.nightReading);
  setPressed($("nightToggle"), settings.nightReading);
}

function setSidebar(open, save = true) {
  document.body.classList.toggle("sidebar-closed", !open);
  setPressed($("sidebarToggle"), open);
  if (save) {
    settings.sidebarOpen = open;
    saveSettings({ sidebarOpen: open });
  }
  // The page area changed width, so let "auto" and "fit" zoom recalculate.
  requestAnimationFrame(() => {
    if (pdfDocument && isNaN(Number(pdfViewer.currentScaleValue))) {
      pdfViewer.currentScaleValue = pdfViewer.currentScaleValue;
    }
  });
}

function isTyping(target) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName))
  );
}

function filenameFromUrl(url) {
  try {
    const u = new URL(url);
    const last = decodeURIComponent(u.pathname.split("/").pop() || "");
    if (last) {
      return /\.pdf$/i.test(last) ? last : `${last}.pdf`;
    }
  } catch {
    // Not a valid URL; fall through to the default name.
  }
  return "document.pdf";
}

// Reads the PDF address from "?file=". The background script appends it
// unencoded (the browser can't encode it), while links made by this extension
// encode it, so both forms are accepted.
function fileFromLocation() {
  const search = location.search;
  if (!search.startsWith("?file=")) {
    return null;
  }
  let value = search.slice(6);
  if (/^[a-z][a-z0-9+.-]*%3A/i.test(value)) {
    try {
      value = decodeURIComponent(value);
    } catch {
      // Leave it as it is.
    }
  }
  return value || null;
}

function showWelcome(show) {
  els.welcome.hidden = !show;
  els.container.hidden = show;
  document.body.classList.toggle("no-doc", show);
  for (const el of document.querySelectorAll(".needs-doc")) {
    if (show) el.setAttribute("aria-disabled", "true");
    else el.removeAttribute("aria-disabled");
  }
}

// ---------------------------------------------------------------- loading --
async function openDocument(source) {
  readAloud.stop();
  if (loadingTask) {
    await loadingTask.destroy().catch(() => {});
    loadingTask = null;
  }
  if (pdfDocument) {
    pdfViewer.setDocument(null);
    linkService.setDocument(null);
    await pdfDocument.destroy().catch(() => {});
    pdfDocument = null;
  }
  resetSidebar();
  closeFindbar();

  showWelcome(false);
  els.loading.hidden = false;
  els.loadingText.textContent = "Opening PDF…";

  const params = {
    cMapUrl: `${VENDOR}cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `${VENDOR}standard_fonts/`,
    wasmUrl: `${VENDOR}wasm/`,
    iccUrl: `${VENDOR}iccs/`,
    enableXfa: true,
  };
  if (source.data) {
    params.data = source.data;
  } else {
    params.url = source.url;
    params.withCredentials = true;
  }
  docInfo = {
    url: source.url || "",
    filename: source.filename || filenameFromUrl(source.url || ""),
    title: "",
    fingerprint: "",
  };

  loadingTask = pdfjsLib.getDocument(params);
  loadingTask.onPassword = askPassword;
  loadingTask.onProgress = ({ loaded, total }) => {
    if (total > 0) {
      els.loadingText.textContent = `Opening PDF… ${Math.min(100, Math.round((loaded / total) * 100))}%`;
    }
  };

  try {
    pdfDocument = await loadingTask.promise;
  } catch (error) {
    els.loading.hidden = true;
    loadingTask = null;
    if (error?.name === "AbortException") {
      return;
    }
    showLoadError(error, source);
    return;
  }

  docInfo.fingerprint = pdfDocument.fingerprints?.[0] || "";
  pdfViewer.setDocument(pdfDocument);
  linkService.setDocument(pdfDocument, null);
  els.pageCount.textContent = `of ${pdfDocument.numPages}`;
  els.pageNumber.max = pdfDocument.numPages;

  pdfDocument.getMetadata().then(({ info, metadata, contentDispositionFilename }) => {
    const title = (metadata?.get("dc:title") || info?.Title || "").trim();
    if (contentDispositionFilename) {
      docInfo.filename = contentDispositionFilename;
    }
    docInfo.title = title;
    document.title = `${title || docInfo.filename} – Pressroom PDF Viewer`;
    const lang = info?.Language || metadata?.get("dc:language");
    if (lang) {
      document.documentElement.lang = lang;
    }
  }).catch(() => {
    document.title = `${docInfo.filename} – Pressroom PDF Viewer`;
  });

  buildThumbnails();
  buildOutline();
}

function askPassword(updatePassword, reason) {
  const dialog = $("passwordDialog");
  const input = $("pwInput");
  $("pwHint").textContent =
    reason === pdfjsLib.PasswordResponses.INCORRECT_PASSWORD
      ? "That password didn't work. Please try again."
      : "Enter the password to open it.";
  input.value = "";
  els.loading.hidden = true;
  dialog.onclose = () => {
    if (dialog.returnValue === "ok" && input.value) {
      els.loading.hidden = false;
      updatePassword(input.value);
    } else {
      loadingTask?.destroy();
      showWelcome(true);
      toast("The PDF wasn't opened.");
    }
  };
  dialog.returnValue = "";
  dialog.showModal();
  input.focus();
}

function showLoadError(error, source) {
  showWelcome(true);
  const card = els.welcome.querySelector(".welcome-card");
  card.querySelector("h1").textContent = "This PDF couldn't be opened";
  let message = "The file may be damaged, or it isn't a PDF.";
  if (error?.name === "ResponseException" || error?.status) {
    message =
      error.status === 404
        ? "The PDF wasn't found at this address (error 404)."
        : `The website didn't send the PDF${error.status ? ` (error ${error.status})` : ""}.`;
  } else if (source.url?.startsWith("file:")) {
    message =
      "To open PDFs saved on your computer, turn on “Allow access to file URLs” for Pressroom PDF Viewer on your browser's extensions page. Or use the Open button below.";
  } else if (error?.name !== "InvalidPDFException" && source.url) {
    message = "The website didn't let Pressroom download the PDF. You can open it in your browser's own viewer instead.";
  }
  card.querySelector("p").textContent = message;
  card.querySelector(".fallback")?.remove();
  if (source.url && /^https?:/i.test(source.url)) {
    const link = document.createElement("a");
    const url = new URL(source.url);
    url.searchParams.append("pressroom.action", "download");
    link.href = url.href;
    link.className = "fallback";
    link.textContent = "Open in the browser's viewer instead";
    link.rel = "noopener noreferrer";
    card.querySelector(".small-text").after(link);
  }
  console.error(error);
}

function resetSidebar() {
  thumbObserver?.disconnect();
  thumbState.clear();
  els.thumbs.replaceChildren();
  els.outline.innerHTML = '<p class="empty muted">This document has no bookmarks.</p>';
}

// ------------------------------------------------------------- page events -
eventBus.on("pagesinit", async () => {
  els.loading.hidden = true;
  pdfViewer.currentScaleValue = settings.defaultZoom || "auto";
  updatePager(pdfViewer.currentPageNumber);
  const hash = location.hash.slice(1);
  if (hash) {
    linkService.setHash(hash);
  } else if (settings.rememberPosition && docInfo.fingerprint) {
    const page = await getSavedPage(docInfo.fingerprint);
    if (page > 1 && page <= pdfDocument.numPages) {
      pdfViewer.currentPageNumber = page;
      toast(`Reopened on page ${page}, where you left off.`);
    }
  }
  els.container.focus({ preventScroll: true });
});

function updatePager(pageNumber) {
  els.pageNumber.value = pageNumber;
  $("prevPage").disabled = !pdfDocument || pageNumber <= 1;
  $("nextPage").disabled = !pdfDocument || pageNumber >= pdfDocument.numPages;
}

let savePageTimer = 0;
eventBus.on("pagechanging", ({ pageNumber }) => {
  updatePager(pageNumber);
  highlightThumb(pageNumber);
  if (settings.rememberPosition && docInfo.fingerprint) {
    clearTimeout(savePageTimer);
    savePageTimer = setTimeout(() => savePage(docInfo.fingerprint, pageNumber), 800);
  }
});

eventBus.on("scalechanging", ({ presetValue, scale }) => {
  const preset = presetValue && [...els.zoomSelect.options].find((o) => o.value === presetValue);
  const exact = [...els.zoomSelect.options].find(
    (o) => !isNaN(Number(o.value)) && Math.abs(Number(o.value) - scale) < 0.001,
  );
  if (preset && isNaN(Number(presetValue))) {
    els.customZoom.hidden = true;
    els.zoomSelect.value = presetValue;
  } else if (exact) {
    els.customZoom.hidden = true;
    els.zoomSelect.value = exact.value;
  } else {
    els.customZoom.hidden = false;
    els.customZoom.textContent = `${Math.round(scale * 100)}%`;
    els.zoomSelect.value = "custom";
  }
});

eventBus.on("rotationchanging", () => {
  for (const state of thumbState.values()) {
    state.rendered = false;
  }
  for (const [num, state] of thumbState) {
    if (isVisibleThumb(state.button)) {
      queueThumb(num);
    }
  }
});

// Remember the last page of each PDF (by its fingerprint, not its address).
const POSITIONS_KEY = "positions";
async function getStore(key) {
  if (isExtension) {
    return (await chrome.storage.local.get(key))[key];
  }
  try {
    return JSON.parse(localStorage.getItem(`pressroom-${key}`) || "null");
  } catch {
    return null;
  }
}
async function setStore(key, value) {
  if (isExtension) {
    return chrome.storage.local.set({ [key]: value });
  }
  try {
    localStorage.setItem(`pressroom-${key}`, JSON.stringify(value));
  } catch {
    // Storage unavailable.
  }
}
async function getSavedPage(fp) {
  const all = (await getStore(POSITIONS_KEY)) || {};
  return all[fp]?.page || 0;
}
async function savePage(fp, page) {
  const all = (await getStore(POSITIONS_KEY)) || {};
  all[fp] = { page, at: Date.now() };
  const entries = Object.entries(all).sort((a, b) => b[1].at - a[1].at).slice(0, 200);
  await setStore(POSITIONS_KEY, Object.fromEntries(entries));
}

// ------------------------------------------------------------- thumbnails --
const THUMB_WIDTH = 132;

async function buildThumbnails() {
  const doc = pdfDocument;
  const first = await doc.getPage(1);
  const vp = first.getViewport({ scale: 1, rotation: pdfViewer.pagesRotation });
  const ratio = vp.height / vp.width;
  thumbObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          queueThumb(Number(entry.target.dataset.page));
        }
      }
    },
    { root: els.thumbs, rootMargin: "300px 0px" },
  );
  const frag = document.createDocumentFragment();
  for (let n = 1; n <= doc.numPages; n++) {
    const button = document.createElement("button");
    button.className = "thumb";
    button.dataset.page = n;
    button.setAttribute("aria-label", `Page ${n}`);
    const box = document.createElement("span");
    box.className = "img";
    box.style.width = `${THUMB_WIDTH}px`;
    box.style.height = `${Math.round(THUMB_WIDTH * ratio)}px`;
    const label = document.createElement("span");
    label.textContent = n;
    button.append(box, label);
    button.addEventListener("click", () => {
      pdfViewer.currentPageNumber = n;
      els.container.focus({ preventScroll: true });
    });
    frag.append(button);
    thumbState.set(n, { button, rendered: false });
    thumbObserver.observe(button);
  }
  els.thumbs.append(frag);
  highlightThumb(pdfViewer.currentPageNumber || 1);
}

function isVisibleThumb(el) {
  const a = el.getBoundingClientRect();
  const b = els.thumbs.getBoundingClientRect();
  return a.bottom > b.top - 300 && a.top < b.bottom + 300;
}

function queueThumb(n) {
  const state = thumbState.get(n);
  if (!state || state.rendered || state.pending) {
    return;
  }
  state.pending = true;
  const doc = pdfDocument;
  thumbQueue = thumbQueue.then(async () => {
    if (doc !== pdfDocument) {
      return;
    }
    try {
      const page = await doc.getPage(n);
      const rotation = (page.rotate + pdfViewer.pagesRotation) % 360;
      const base = page.getViewport({ scale: 1, rotation });
      const scale = (THUMB_WIDTH * 2) / base.width; // 2x for sharp thumbnails
      const viewport = page.getViewport({ scale, rotation });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      await page.render({ canvasContext: canvas.getContext("2d"), viewport, annotationMode: pdfjsLib.AnnotationMode.ENABLE_FORMS }).promise;
      const box = state.button.querySelector(".img");
      box.style.height = `${Math.round((THUMB_WIDTH * viewport.height) / viewport.width)}px`;
      box.replaceChildren(canvas);
      state.rendered = true;
    } catch (error) {
      console.warn(`Thumbnail ${n} failed`, error);
    } finally {
      state.pending = false;
    }
  });
}

function highlightThumb(n) {
  for (const [num, { button }] of thumbState) {
    if (num === n) {
      button.setAttribute("aria-current", "page");
    } else {
      button.removeAttribute("aria-current");
    }
  }
  const current = thumbState.get(n)?.button;
  if (current && !document.body.classList.contains("sidebar-closed") && !isVisibleThumbStrict(current)) {
    current.scrollIntoView({ block: "nearest" });
  }
}

function isVisibleThumbStrict(el) {
  const a = el.getBoundingClientRect();
  const b = els.thumbs.getBoundingClientRect();
  return a.top >= b.top && a.bottom <= b.bottom;
}

// ---------------------------------------------------------------- outline --
async function buildOutline() {
  const doc = pdfDocument;
  const outline = await doc.getOutline().catch(() => null);
  if (doc !== pdfDocument || !outline?.length) {
    return;
  }
  const build = (items, depth) => {
    const ul = document.createElement("ul");
    ul.setAttribute("role", depth ? "group" : "tree");
    if (!depth) {
      ul.setAttribute("aria-label", "Bookmarks");
    }
    for (const item of items) {
      const li = document.createElement("li");
      li.setAttribute("role", "treeitem");
      const row = document.createElement("div");
      row.className = "row";
      const twisty = document.createElement("button");
      twisty.className = "twisty";
      twisty.innerHTML = '<svg aria-hidden="true"><use href="#i-chev"/></svg>';
      const link = document.createElement("a");
      link.textContent = item.title || "(untitled)";
      if (item.bold) link.classList.add("bold");
      if (item.italic) link.classList.add("italic");
      if (item.url) {
        linkService.addLinkAttributes(link, item.url, true);
      } else if (item.dest) {
        link.href = linkService.getDestinationHash(item.dest);
        link.addEventListener("click", (e) => {
          e.preventDefault();
          linkService.goToDestination(item.dest);
        });
      } else {
        link.removeAttribute("href");
      }
      row.append(twisty, link);
      li.append(row);
      if (item.items?.length) {
        const child = build(item.items, depth + 1);
        const open = depth === 0 && items.length <= 12;
        child.hidden = !open;
        twisty.setAttribute("aria-expanded", String(open));
        twisty.setAttribute("aria-label", `Show sections in ${item.title}`);
        li.setAttribute("aria-expanded", String(open));
        twisty.addEventListener("click", () => {
          const nowOpen = child.hidden;
          child.hidden = !nowOpen;
          twisty.setAttribute("aria-expanded", String(nowOpen));
          li.setAttribute("aria-expanded", String(nowOpen));
        });
        li.append(child);
      } else {
        twisty.classList.add("leaf");
        twisty.tabIndex = -1;
        twisty.setAttribute("aria-hidden", "true");
      }
      ul.append(li);
    }
    return ul;
  };
  els.outline.replaceChildren(build(outline, 0));
  // Show bookmarks first when the document has them, as Acrobat does.
  selectTab("outline");
}

function selectTab(which) {
  const thumbs = which === "thumbs";
  $("tabThumbs").setAttribute("aria-selected", String(thumbs));
  $("tabOutline").setAttribute("aria-selected", String(!thumbs));
  els.thumbs.hidden = !thumbs;
  els.outline.hidden = thumbs;
  if (thumbs) {
    highlightThumb(pdfViewer.currentPageNumber);
  }
}
$("tabThumbs").addEventListener("click", () => selectTab("thumbs"));
$("tabOutline").addEventListener("click", () => selectTab("outline"));
document.querySelector(".tabs").addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    const next = $("tabThumbs").getAttribute("aria-selected") === "true" ? "outline" : "thumbs";
    selectTab(next);
    $(next === "thumbs" ? "tabThumbs" : "tabOutline").focus();
  }
});

// ---------------------------------------------------------------- toolbar --
$("sidebarToggle").addEventListener("click", () =>
  setSidebar(document.body.classList.contains("sidebar-closed")),
);
$("openFile").addEventListener("click", () => els.fileInput.click());
$("welcomeOpen").addEventListener("click", () => els.fileInput.click());
els.fileInput.addEventListener("change", () => {
  const file = els.fileInput.files?.[0];
  if (file) {
    openFile(file);
  }
  els.fileInput.value = "";
});

async function openFile(file) {
  if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") {
    toast("That file isn't a PDF.");
    return;
  }
  history.replaceState(null, "", location.pathname);
  await openDocument({ data: new Uint8Array(await file.arrayBuffer()), filename: file.name });
}

$("prevPage").addEventListener("click", () => pdfViewer.previousPage());
$("nextPage").addEventListener("click", () => pdfViewer.nextPage());
els.pageNumber.addEventListener("change", () => {
  const n = parseInt(els.pageNumber.value, 10);
  if (pdfDocument && n >= 1 && n <= pdfDocument.numPages) {
    pdfViewer.currentPageNumber = n;
  } else {
    els.pageNumber.value = pdfViewer.currentPageNumber || 1;
    if (pdfDocument) {
      toast(`Enter a page number from 1 to ${pdfDocument.numPages}.`);
    }
  }
});
els.pageNumber.addEventListener("focus", () => els.pageNumber.select());
els.pageNumber.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    els.pageNumber.dispatchEvent(new Event("change"));
    els.container.focus({ preventScroll: true });
  }
});

$("zoomIn").addEventListener("click", () => pdfViewer.increaseScale());
$("zoomOut").addEventListener("click", () => pdfViewer.decreaseScale());
els.zoomSelect.addEventListener("change", () => {
  if (els.zoomSelect.value !== "custom") {
    pdfViewer.currentScaleValue = els.zoomSelect.value;
  }
});

// Ctrl + wheel (and trackpad pinch, which browsers report the same way) zooms
// around the pointer.
els.container.addEventListener(
  "wheel",
  (e) => {
    if (!e.ctrlKey && !e.metaKey) {
      return;
    }
    e.preventDefault();
    if (!pdfDocument) {
      return;
    }
    const factor = Math.exp(-e.deltaY / (e.deltaMode === 0 ? 300 : 10));
    pdfViewer.updateScale({ scaleFactor: factor, origin: [e.clientX, e.clientY], drawingDelay: 200 });
  },
  { passive: false },
);

function rotate(delta) {
  if (pdfDocument) {
    pdfViewer.pagesRotation = (pdfViewer.pagesRotation + delta + 360) % 360;
  }
}
$("rotateCw").addEventListener("click", () => rotate(90));

function toggleNight() {
  settings.nightReading = !settings.nightReading;
  saveSettings({ nightReading: settings.nightReading });
  applyNight();
  toast(settings.nightReading ? "Night reading on: pages are shown dark." : "Night reading off.", 2000);
}
$("nightToggle").addEventListener("click", toggleNight);
$("printBtn").addEventListener("click", startPrint);
$("downloadBtn").addEventListener("click", download);

// ------------------------------------------------------------------ menus --
function openMenu(button, menu) {
  const open = menu.hidden;
  closeMenus();
  if (!open) {
    return;
  }
  menu.hidden = false;
  button.setAttribute("aria-expanded", "true");
  if (!menu.classList.contains("right")) {
    const r = button.getBoundingClientRect();
    menu.style.left = `${Math.max(8, Math.min(r.left, innerWidth - menu.offsetWidth - 8))}px`;
  }
  (menu.querySelector('[aria-checked="true"]') || menu.querySelector("button"))?.focus();
}
function closeMenus() {
  for (const [btn, menu] of [
    ["viewMenuBtn", "viewMenu"],
    ["moreMenuBtn", "moreMenu"],
  ]) {
    $(menu).hidden = true;
    $(btn).setAttribute("aria-expanded", "false");
  }
}
$("viewMenuBtn").addEventListener("click", () => openMenu($("viewMenuBtn"), $("viewMenu")));
$("moreMenuBtn").addEventListener("click", () => openMenu($("moreMenuBtn"), $("moreMenu")));
document.addEventListener("pointerdown", (e) => {
  if (!e.target.closest(".menu, [aria-haspopup]")) {
    closeMenus();
  }
});
for (const menu of document.querySelectorAll(".menu")) {
  menu.addEventListener("keydown", (e) => {
    const items = [...menu.querySelectorAll("button")].filter((b) => b.offsetParent);
    const i = items.indexOf(document.activeElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length];
      next?.focus();
    } else if (e.key === "Escape") {
      e.stopPropagation();
      const btn = menu.id === "viewMenu" ? $("viewMenuBtn") : $("moreMenuBtn");
      closeMenus();
      btn.focus();
    } else if (e.key === "Tab") {
      closeMenus();
    }
  });
}

function updateViewMenu() {
  for (const b of document.querySelectorAll("#viewMenu [data-scroll]")) {
    b.setAttribute("aria-checked", String(Number(b.dataset.scroll) === pdfViewer.scrollMode));
  }
  for (const b of document.querySelectorAll("#viewMenu [data-spread]")) {
    b.setAttribute("aria-checked", String(Number(b.dataset.spread) === pdfViewer.spreadMode));
  }
  const hand = document.body.classList.contains("hand-tool");
  for (const b of document.querySelectorAll("#viewMenu [data-tool]")) {
    b.setAttribute("aria-checked", String((b.dataset.tool === "hand") === hand));
  }
}
$("viewMenu").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.scroll) {
    pdfViewer.scrollMode = Number(b.dataset.scroll);
  } else if (b.dataset.spread) {
    pdfViewer.spreadMode = Number(b.dataset.spread);
  } else if (b.dataset.tool) {
    setHandTool(b.dataset.tool === "hand");
  }
  updateViewMenu();
});
eventBus.on("scrollmodechanged", updateViewMenu);
eventBus.on("spreadmodechanged", updateViewMenu);

$("moreMenu").addEventListener("click", (e) => {
  const action = e.target.closest("button")?.dataset.action;
  if (!action) return;
  closeMenus();
  runAction(action);
});

function runAction(action) {
  switch (action) {
    case "presentation": return startPresentation();
    case "first": return pdfDocument && (pdfViewer.currentPageNumber = 1);
    case "last": return pdfDocument && (pdfViewer.currentPageNumber = pdfDocument.numPages);
    case "rotateCw": return rotate(90);
    case "rotateCcw": return rotate(-90);
    case "night": return toggleNight();
    case "print": return startPrint();
    case "download": return download();
    case "properties": return showProperties();
    case "settings": return showSettings();
    case "shortcuts": return $("shortcutsDialog").showModal();
    case "about": return showAbout();
  }
}

// --------------------------------------------------------------- hand tool -
function setHandTool(on) {
  document.body.classList.toggle("hand-tool", on);
  updateViewMenu();
}
let drag = null;
els.container.addEventListener("pointerdown", (e) => {
  if (!document.body.classList.contains("hand-tool") || e.button !== 0 || e.target.closest("a, input, select, textarea, button")) {
    return;
  }
  drag = { x: e.clientX, y: e.clientY, left: els.container.scrollLeft, top: els.container.scrollTop };
  els.container.setPointerCapture(e.pointerId);
  document.body.classList.add("grabbing");
  e.preventDefault();
});
els.container.addEventListener("pointermove", (e) => {
  if (drag) {
    els.container.scrollLeft = drag.left - (e.clientX - drag.x);
    els.container.scrollTop = drag.top - (e.clientY - drag.y);
  }
});
for (const type of ["pointerup", "pointercancel"]) {
  els.container.addEventListener(type, () => {
    drag = null;
    document.body.classList.remove("grabbing");
  });
}

// ------------------------------------------------------------------- find --
function openFindbar() {
  if (!pdfDocument) return;
  els.findbar.hidden = false;
  setPressed($("findToggle"), true);
  const selected = getSelection()?.toString().trim();
  if (selected && selected.length < 200 && !selected.includes("\n")) {
    els.findInput.value = selected;
    dispatchFind("");
  }
  els.findInput.focus();
  els.findInput.select();
}
function closeFindbar() {
  if (els.findbar.hidden) return;
  els.findbar.hidden = true;
  setPressed($("findToggle"), false);
  eventBus.dispatch("findbarclose", { source: null });
  els.findResult.textContent = "";
  els.findInput.classList.remove("not-found");
  els.container.focus({ preventScroll: true });
}
function dispatchFind(type, findPrevious = false) {
  eventBus.dispatch("find", {
    source: null,
    type,
    query: els.findInput.value,
    caseSensitive: $("findMatchCase").checked,
    entireWord: $("findWholeWord").checked,
    highlightAll: $("findHighlightAll").checked,
    matchDiacritics: $("findDiacritics").checked,
    findPrevious,
  });
}
$("findToggle").addEventListener("click", () => (els.findbar.hidden ? openFindbar() : closeFindbar()));
$("findClose").addEventListener("click", closeFindbar);
els.findInput.addEventListener("input", () => dispatchFind(""));
els.findInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    dispatchFind("again", e.shiftKey);
  } else if (e.key === "Escape") {
    e.preventDefault();
    closeFindbar();
  }
});
$("findNext").addEventListener("click", () => dispatchFind("again", false));
$("findPrev").addEventListener("click", () => dispatchFind("again", true));
$("findHighlightAll").addEventListener("change", () => dispatchFind("highlightallchange"));
$("findMatchCase").addEventListener("change", () => dispatchFind("casesensitivitychange"));
$("findWholeWord").addEventListener("change", () => dispatchFind("entirewordchange"));
$("findDiacritics").addEventListener("change", () => dispatchFind("diacriticmatchingchange"));

function showMatches({ current, total }) {
  if (!els.findInput.value) {
    els.findResult.textContent = "";
  } else if (total > 0) {
    els.findResult.textContent = `${current} of ${total}${total >= 1000 ? "+" : ""} matches`;
  }
}
eventBus.on("updatefindmatchescount", ({ matchesCount }) => showMatches(matchesCount));
eventBus.on("updatefindcontrolstate", ({ state, previous, matchesCount }) => {
  const notFound = state === FindState.NOT_FOUND && !!els.findInput.value;
  els.findInput.classList.toggle("not-found", notFound);
  if (notFound) {
    els.findResult.textContent = "No matches";
  } else if (state === FindState.WRAPPED) {
    els.findResult.textContent = previous ? "Reached the start, continued from the end" : "Reached the end, continued from the start";
    setTimeout(() => showMatches(matchesCount), 1600);
  } else if (state === FindState.PENDING) {
    els.findResult.textContent = "Searching…";
  } else {
    showMatches(matchesCount);
  }
});

// ------------------------------------------------------ presentation mode --
async function startPresentation() {
  if (!pdfDocument || document.fullscreenElement) return;
  presentationRestore = {
    scroll: pdfViewer.scrollMode,
    spread: pdfViewer.spreadMode,
    scale: pdfViewer.currentScaleValue,
    page: pdfViewer.currentPageNumber,
  };
  try {
    await els.container.requestFullscreen();
  } catch {
    presentationRestore = null;
    toast("Full screen isn't available here.");
    return;
  }
  document.body.classList.add("presenting");
  pdfViewer.scrollMode = ScrollMode.PAGE;
  pdfViewer.spreadMode = SpreadMode.NONE;
  // Wait a frame for the full-screen size before fitting the page.
  requestAnimationFrame(() => {
    pdfViewer.currentScaleValue = "page-fit";
    pdfViewer.currentPageNumber = presentationRestore.page;
  });
}
document.addEventListener("fullscreenchange", () => {
  if (document.fullscreenElement || !presentationRestore) return;
  document.body.classList.remove("presenting");
  const { scroll, spread, scale } = presentationRestore;
  const page = pdfViewer.currentPageNumber;
  presentationRestore = null;
  pdfViewer.scrollMode = scroll;
  pdfViewer.spreadMode = spread;
  pdfViewer.currentScaleValue = scale;
  pdfViewer.currentPageNumber = page;
});
els.container.addEventListener("click", (e) => {
  if (!document.body.classList.contains("presenting") || e.target.closest("a, input, select, textarea, button")) return;
  pdfViewer.nextPage();
});

// --------------------------------------------------------- print and save --
async function startPrint() {
  if (!pdfDocument) return;
  try {
    await printDocument(pdfDocument, $("printContainer"), (done, total) =>
      toast(`Preparing to print: page ${done} of ${total}`, 0),
    );
    els.toast.hidden = true;
  } catch (error) {
    console.error(error);
    toast("Printing didn't work. Try saving a copy and printing that.");
  }
}

async function download() {
  if (!pdfDocument) return;
  try {
    // Include anything typed into form fields.
    const data = pdfDocument.annotationStorage.size > 0 ? await pdfDocument.saveDocument() : await pdfDocument.getData();
    const blob = new Blob([data], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = /\.pdf$/i.test(docInfo.filename) ? docInfo.filename : `${docInfo.filename}.pdf`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  } catch (error) {
    console.error(error);
    toast("The copy couldn't be saved.");
  }
}

// ---------------------------------------------------------- properties ----
const PAGE_SIZES = [
  ["Letter", 612, 792],
  ["Legal", 612, 1008],
  ["Tabloid", 792, 1224],
  ["A3", 842, 1191],
  ["A4", 595, 842],
  ["A5", 420, 595],
];

function formatDate(value) {
  const date = value ? pdfjsLib.PDFDateString.toDateObject(value) : null;
  return date ? date.toLocaleString(undefined, { dateStyle: "long", timeStyle: "short" }) : "";
}
function formatBytes(n) {
  if (!n) return "";
  const units = ["bytes", "KB", "MB", "GB"];
  let i = 0;
  let v = n;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${i ? v.toFixed(v < 10 ? 1 : 0) : v} ${units[i]} (${n.toLocaleString()} bytes)`;
}

async function showProperties() {
  if (!pdfDocument) return;
  const [{ info, metadata }, { length }, page] = await Promise.all([
    pdfDocument.getMetadata(),
    pdfDocument.getDownloadInfo(),
    pdfDocument.getPage(pdfViewer.currentPageNumber || 1),
  ]);
  const [, , w, h] = page.view;
  const width = Math.round(Math.abs(w - page.view[0]));
  const height = Math.round(Math.abs(h - page.view[1]));
  const named = PAGE_SIZES.find(
    ([, a, b]) => (Math.abs(a - width) < 4 && Math.abs(b - height) < 4) || (Math.abs(b - width) < 4 && Math.abs(a - height) < 4),
  );
  const inches = `${(width / 72).toFixed(2)} × ${(height / 72).toFixed(2)} in`;
  const mm = `${Math.round((width / 72) * 25.4)} × ${Math.round((height / 72) * 25.4)} mm`;
  const rows = [
    ["File name", docInfo.filename],
    ["File size", formatBytes(length)],
    ["Title", metadata?.get("dc:title") || info?.Title],
    ["Author", metadata?.get("dc:creator")?.join?.(", ") || info?.Author],
    ["Subject", metadata?.get("dc:description") || info?.Subject],
    ["Keywords", info?.Keywords],
    ["Created", formatDate(info?.CreationDate)],
    ["Modified", formatDate(info?.ModDate)],
    ["Application", info?.Creator],
    ["PDF producer", info?.Producer],
    ["PDF version", info?.PDFFormatVersion],
    ["Pages", String(pdfDocument.numPages)],
    ["Page size", `${inches} (${mm})${named ? `, ${named[0]}` : ""}${width > height ? ", landscape" : ""}`],
    ["Fast web view", info?.IsLinearized ? "Yes" : "No"],
  ];
  const dl = $("propList");
  dl.replaceChildren();
  for (const [label, value] of rows) {
    const dt = document.createElement("dt");
    const dd = document.createElement("dd");
    dt.textContent = label;
    dd.textContent = value || "—";
    dl.append(dt, dd);
  }
  $("propertiesDialog").showModal();
}

// --------------------------------------------------------------- settings --
function showSettings() {
  $("setTheme").value = settings.theme;
  $("setZoom").value = String(settings.defaultZoom);
  $("setRemember").checked = !!settings.rememberPosition;
  $("setAutoOpen").checked = !!settings.autoOpen;
  $("setAutoOpenRow").hidden = !isExtension;
  $("settingsDialog").showModal();
}
$("setTheme").addEventListener("change", (e) => {
  settings.theme = e.target.value;
  saveSettings({ theme: settings.theme });
  applyTheme();
});
$("setZoom").addEventListener("change", (e) => {
  settings.defaultZoom = e.target.value;
  saveSettings({ defaultZoom: settings.defaultZoom });
});
$("setRemember").addEventListener("change", async (e) => {
  settings.rememberPosition = e.target.checked;
  saveSettings({ rememberPosition: settings.rememberPosition });
  if (!settings.rememberPosition) {
    await setStore(POSITIONS_KEY, {});
  }
});
$("setAutoOpen").addEventListener("change", (e) => {
  settings.autoOpen = e.target.checked;
  saveSettings({ autoOpen: settings.autoOpen });
});

function showAbout() {
  $("aboutVersion").textContent = isExtension ? chrome.runtime.getManifest().version : "web demo";
  $("aboutPdfjs").textContent = pdfjsLib.version;
  $("aboutDialog").showModal();
}

// ------------------------------------------------------------- read aloud --
function toggleReadbar(force) {
  const open = force ?? $("readbar").hidden;
  $("readbar").hidden = !open;
  setPressed($("readToggle"), open);
  if (open) {
    readAloud.prepare();
    $("readPlay").focus();
  } else {
    readAloud.stop();
    els.container.focus({ preventScroll: true });
  }
}
$("readToggle").addEventListener("click", () => toggleReadbar());
$("readClose").addEventListener("click", () => toggleReadbar(false));

// ---------------------------------------------------------------- keyboard -
window.addEventListener("keydown", (e) => {
  const mod = e.ctrlKey || e.metaKey;
  const key = e.key.toLowerCase();

  if (mod && !e.altKey && !e.shiftKey) {
    const map = {
      f: openFindbar,
      p: startPrint,
      s: download,
      o: () => els.fileInput.click(),
      d: showProperties,
      g: () => els.pageNumber.focus(),
      "=": () => pdfViewer.increaseScale(),
      "+": () => pdfViewer.increaseScale(),
      "-": () => pdfViewer.decreaseScale(),
      0: () => pdfDocument && (pdfViewer.currentScaleValue = "auto"),
    };
    if (map[key]) {
      e.preventDefault();
      map[key]();
    }
    return;
  }
  if (mod && e.shiftKey && key === "y") {
    e.preventDefault();
    if ($("readbar").hidden) {
      toggleReadbar(true);
      readAloud.playPause();
    } else {
      readAloud.playPause();
    }
    return;
  }
  if (mod && e.altKey && key === "p") {
    e.preventDefault();
    startPresentation();
    return;
  }
  if (e.key === "Escape") {
    if (!$("viewMenu").hidden || !$("moreMenu").hidden) {
      closeMenus();
    } else if (!els.findbar.hidden) {
      closeFindbar();
    }
    return;
  }
  if (e.key === "F4") {
    e.preventDefault();
    setSidebar(document.body.classList.contains("sidebar-closed"));
    return;
  }
  if (mod || e.altKey || isTyping(e.target) || !pdfDocument || document.querySelector("dialog[open]")) {
    return;
  }
  const presenting = document.body.classList.contains("presenting");
  const pageMode = presenting || pdfViewer.scrollMode === ScrollMode.PAGE;
  const actions = {
    n: () => pdfViewer.nextPage(),
    j: () => pdfViewer.nextPage(),
    p: () => pdfViewer.previousPage(),
    k: () => pdfViewer.previousPage(),
    r: () => rotate(e.shiftKey ? -90 : 90),
    h: () => setHandTool(true),
    s: () => setHandTool(false),
    "?": () => $("shortcutsDialog").showModal(),
    home: () => (pdfViewer.currentPageNumber = 1),
    end: () => (pdfViewer.currentPageNumber = pdfDocument.numPages),
  };
  if (pageMode) {
    Object.assign(actions, {
      arrowright: () => pdfViewer.nextPage(),
      arrowdown: () => pdfViewer.nextPage(),
      pagedown: () => pdfViewer.nextPage(),
      " ": () => (e.shiftKey ? pdfViewer.previousPage() : pdfViewer.nextPage()),
      arrowleft: () => pdfViewer.previousPage(),
      arrowup: () => pdfViewer.previousPage(),
      pageup: () => pdfViewer.previousPage(),
    });
  }
  const fn = actions[key] || (e.key === "?" && actions["?"]);
  if (fn) {
    e.preventDefault();
    fn();
  }
});

// ------------------------------------------------------------ drag & drop --
let dragDepth = 0;
window.addEventListener("dragenter", (e) => {
  if ([...(e.dataTransfer?.types || [])].includes("Files")) {
    dragDepth++;
    $("dropOverlay").hidden = false;
  }
});
window.addEventListener("dragleave", () => {
  dragDepth = Math.max(0, dragDepth - 1);
  if (!dragDepth) $("dropOverlay").hidden = true;
});
window.addEventListener("dragover", (e) => e.preventDefault());
window.addEventListener("drop", (e) => {
  e.preventDefault();
  dragDepth = 0;
  $("dropOverlay").hidden = true;
  const file = e.dataTransfer?.files?.[0];
  if (file) openFile(file);
});

window.addEventListener("pagehide", () => readAloud.stop());

// ---------------------------------------------------------------- startup --
applyTheme();
applyNight();
setSidebar(settings.sidebarOpen && innerWidth > 640, false);
updateViewMenu();
$("prevPage").disabled = true;
$("nextPage").disabled = true;

const file = fileFromLocation();
if (file) {
  let url = null;
  try {
    url = new URL(file, location.href);
  } catch {
    // Invalid address; handled below.
  }
  if (url && ["http:", "https:", "file:"].includes(url.protocol)) {
    openDocument({ url: url.href });
  } else {
    showWelcome(true);
    toast("That address can't be opened.");
  }
} else {
  showWelcome(true);
}

// Let tests and the website demo reach the viewer.
window.PressroomViewer = { pdfViewer, eventBus, openDocument, readAloud, get pdfDocument() { return pdfDocument; } };
