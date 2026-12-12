// Read aloud with the browser's built-in voices (Web Speech API).
// Reads sentence by sentence from the current page, highlights the sentence
// being read, and turns pages as it goes.

const MAX_CHUNK = 220; // Long utterances can stop early in some browsers.

function splitSentences(text, lang) {
  if (typeof Intl !== "undefined" && Intl.Segmenter) {
    const seg = new Intl.Segmenter(lang || undefined, { granularity: "sentence" });
    return [...seg.segment(text)].map((s) => ({ start: s.index, end: s.index + s.segment.length }));
  }
  const out = [];
  const re = /[^.!?]+(?:[.!?]+["')\]]*\s*|$)/g;
  let m;
  while ((m = re.exec(text)) && m[0]) {
    out.push({ start: m.index, end: m.index + m[0].length });
  }
  return out;
}

// Breaks long sentences at punctuation or spaces so each piece is short enough.
function limitLength(text, ranges) {
  const out = [];
  for (const r of ranges) {
    let { start } = r;
    while (r.end - start > MAX_CHUNK) {
      const slice = text.slice(start, start + MAX_CHUNK);
      let cut = Math.max(slice.lastIndexOf(", "), slice.lastIndexOf("; "), slice.lastIndexOf(": "));
      if (cut < MAX_CHUNK / 2) cut = slice.lastIndexOf(" ");
      if (cut < MAX_CHUNK / 3) cut = MAX_CHUNK - 1;
      out.push({ start, end: start + cut + 1 });
      start += cut + 1;
    }
    out.push({ start, end: r.end });
  }
  return out;
}

export class ReadAloud {
  constructor({ pdfViewer, eventBus, getDocument, ui, settings, save }) {
    this.viewer = pdfViewer;
    this.eventBus = eventBus;
    this.getDocument = getDocument;
    this.ui = ui;
    this.settings = settings;
    this.save = save;
    this.synth = globalThis.speechSynthesis;
    this.pages = new Map(); // page number -> { chunks, itemCount }
    this.page = 0;
    this.index = 0;
    this.state = "stopped"; // "stopped" | "playing" | "paused"
    this.selection = null; // { chunks } when reading selected text
    this.session = 0;
    this.highlighted = [];

    ui.play.addEventListener("click", () => this.playPause());
    ui.stop.addEventListener("click", () => this.stop());
    ui.back.addEventListener("click", () => this.skip(-1));
    ui.fwd.addEventListener("click", () => this.skip(1));
    ui.rate.value = settings.rate;
    this.#showRate();
    ui.rate.addEventListener("input", () => {
      this.settings.rate = Number(ui.rate.value);
      this.#showRate();
    });
    ui.rate.addEventListener("change", () => {
      this.save({ rate: this.settings.rate });
      this.#restartChunk();
    });
    ui.voice.addEventListener("change", () => {
      this.settings.voice = ui.voice.value;
      this.save({ voice: ui.voice.value });
      this.#restartChunk();
    });
    ui.follow.checked = settings.followAlong;
    ui.follow.addEventListener("change", () => {
      this.settings.followAlong = ui.follow.checked;
      this.save({ followAlong: ui.follow.checked });
      if (!ui.follow.checked) this.#clearHighlight();
      else this.#highlight();
    });
    eventBus.on("textlayerrendered", ({ pageNumber }) => {
      if (this.state !== "stopped" && !this.selection && pageNumber === this.page) {
        this.#highlight();
      }
    });
    if (this.synth) {
      this.synth.addEventListener?.("voiceschanged", () => this.#fillVoices());
    }
  }

  get supported() {
    return !!this.synth && typeof SpeechSynthesisUtterance !== "undefined";
  }

  prepare() {
    if (!this.supported) {
      this.#status("Read aloud isn't available in this browser.");
      for (const b of [this.ui.play, this.ui.stop, this.ui.back, this.ui.fwd]) b.disabled = true;
      return;
    }
    this.#fillVoices();
    if (this.state === "stopped") this.#status("Reads from the current page. Select text first to read only that.");
  }

  #fillVoices() {
    const voices = this.synth.getVoices();
    const select = this.ui.voice;
    const current = this.settings.voice;
    select.replaceChildren();
    const def = document.createElement("option");
    def.value = "";
    def.textContent = "Default voice";
    select.append(def);
    const lang = (document.documentElement.lang || navigator.language || "en").slice(0, 2).toLowerCase();
    const sorted = [...voices].sort((a, b) => {
      const am = a.lang.toLowerCase().startsWith(lang) ? 0 : 1;
      const bm = b.lang.toLowerCase().startsWith(lang) ? 0 : 1;
      return am - bm || a.lang.localeCompare(b.lang) || a.name.localeCompare(b.name);
    });
    for (const v of sorted) {
      const o = document.createElement("option");
      o.value = v.name;
      o.textContent = `${v.name} (${v.lang})`;
      select.append(o);
    }
    select.value = voices.some((v) => v.name === current) ? current : "";
  }

  #showRate() {
    const r = Number(this.ui.rate.value);
    this.ui.rateOut.textContent = `${r.toFixed(1).replace(/\.0$/, "")}×`;
    this.ui.rate.setAttribute("aria-valuetext", `${r} times normal speed`);
  }

  #status(text) {
    this.ui.status.textContent = text;
  }

  #setState(state) {
    this.state = state;
    const playing = state === "playing";
    this.ui.play.querySelector("use").setAttribute("href", playing ? "#i-pause" : "#i-play");
    this.ui.play.setAttribute("aria-label", playing ? "Pause reading" : state === "paused" ? "Resume reading" : "Read aloud from this page");
  }

  async #pageChunks(n) {
    if (this.pages.has(n)) return this.pages.get(n);
    const doc = this.getDocument();
    const page = await doc.getPage(n);
    // Same options as the text layer, so that the n-th non-empty text item
    // is the n-th text span on the page (empty items only add line breaks).
    const content = await page.getTextContent({ includeMarkedContent: true, disableNormalization: true });
    const items = content.items.filter((it) => it.str !== undefined);
    let text = "";
    const ranges = []; // [start, end) in `text` of each span
    for (const it of items) {
      if (it.str !== "") {
        const start = text.length;
        text += it.str;
        ranges.push([start, text.length]);
      }
      if (it.hasEOL) {
        // Join words split across lines with a hyphen.
        if (/[A-Za-z]-$/.test(it.str)) {
          text = text.slice(0, -1);
          ranges[ranges.length - 1][1] = text.length;
        } else {
          text += " ";
        }
      }
    }
    const chunks = limitLength(text, splitSentences(text, document.documentElement.lang))
      .map(({ start, end }) => {
        const speak = text.slice(start, end).replace(/\s+/g, " ").trim();
        // The characters of each text span that belong to this sentence.
        const parts = [];
        ranges.forEach(([a, b], i) => {
          if (a < end && b > start && b > a) {
            parts.push({ span: i, from: Math.max(a, start) - a, to: Math.min(b, end) - a });
          }
        });
        return { text: speak, parts };
      })
      .filter((c) => /[\p{L}\p{N}]/u.test(c.text));
    const result = { chunks, itemCount: ranges.length };
    this.pages.set(n, result);
    return result;
  }

  playPause() {
    if (!this.supported) return this.prepare();
    if (this.state === "playing") return this.pause();
    if (this.state === "paused") return this.resume();
    return this.start();
  }

  async start() {
    const doc = this.getDocument();
    if (!doc) return;
    this.stop(false);
    const session = ++this.session;
    const selected = getSelection()?.toString().replace(/\s+/g, " ").trim();
    if (selected) {
      const ranges = limitLength(selected, splitSentences(selected, document.documentElement.lang));
      this.selection = { chunks: ranges.map(({ start, end }) => ({ text: selected.slice(start, end).trim(), parts: [] })).filter((c) => c.text) };
      this.index = 0;
      this.#setState("playing");
      this.#status("Reading the selected text");
      return this.#speak(session);
    }
    this.selection = null;
    this.page = this.viewer.currentPageNumber || 1;
    this.index = 0;
    this.#setState("playing");
    await this.#speak(session);
  }

  pause() {
    // Cancelling and re-speaking the current sentence is more reliable across
    // voices than speechSynthesis.pause().
    if (this.state !== "playing") return;
    this.session++;
    this.synth.cancel();
    this.#setState("paused");
    this.#status(this.selection ? "Paused" : `Paused on page ${this.page}`);
  }

  resume() {
    if (this.state !== "paused") return;
    this.#setState("playing");
    this.#speak(++this.session);
  }

  stop(reset = true) {
    this.session++;
    this.synth?.cancel();
    this.#clearHighlight();
    this.#setState("stopped");
    this.selection = null;
    if (reset) this.#status("");
  }

  async skip(delta) {
    if (this.state === "stopped") {
      await this.start();
      if (delta < 0) return;
    }
    this.session++;
    this.synth.cancel();
    if (this.selection) {
      this.index = Math.max(0, Math.min(this.selection.chunks.length - 1, this.index + delta));
    } else if (delta < 0 && this.index === 0) {
      let p = this.page - 1;
      while (p >= 1) {
        const { chunks } = await this.#pageChunks(p);
        if (chunks.length) {
          this.page = p;
          this.index = chunks.length - 1;
          break;
        }
        p--;
      }
    } else {
      this.index = Math.max(0, this.index + delta);
    }
    if (this.state === "playing") this.#speak(++this.session);
    else this.#highlight();
  }

  #restartChunk() {
    if (this.state === "playing") {
      this.session++;
      this.synth.cancel();
      this.#speak(++this.session);
    }
  }

  async #speak(session) {
    const doc = this.getDocument();
    let chunk;
    if (this.selection) {
      chunk = this.selection.chunks[this.index];
      if (!chunk) {
        this.stop(false);
        this.#status("Finished reading the selection");
        return;
      }
    } else {
      // Find the next page with text.
      let empty = 0;
      while (this.page <= doc.numPages) {
        const { chunks } = await this.#pageChunks(this.page);
        if (session !== this.session) return;
        if (this.index < chunks.length) {
          chunk = chunks[this.index];
          break;
        }
        if (!chunks.length) empty++;
        this.page++;
        this.index = 0;
      }
      if (!chunk) {
        this.stop(false);
        this.#status(empty === doc.numPages ? "This PDF has no text to read. It may be a scanned image." : "Finished reading the document");
        return;
      }
      this.#status(`Reading page ${this.page} of ${doc.numPages}`);
      if (this.settings.followAlong && this.viewer.currentPageNumber !== this.page) {
        this.viewer.currentPageNumber = this.page;
      }
      this.#highlight();
    }

    const u = new SpeechSynthesisUtterance(chunk.text);
    const voice = this.synth.getVoices().find((v) => v.name === this.settings.voice);
    if (voice) {
      u.voice = voice;
      u.lang = voice.lang;
    } else if (document.documentElement.lang) {
      u.lang = document.documentElement.lang;
    }
    u.rate = Number(this.settings.rate) || 1;
    u.onend = () => {
      if (session !== this.session || this.state !== "playing") return;
      this.index++;
      this.#speak(session);
    };
    u.onerror = (e) => {
      if (session !== this.session || e.error === "interrupted" || e.error === "canceled") return;
      this.stop(false);
      this.#status(`Reading stopped: ${e.error || "speech error"}.`);
    };
    this.synth.speak(u);
  }

  #clearHighlight() {
    for (const el of this.highlighted) el.remove();
    this.highlighted = [];
  }

  // Makes a DOM range for characters [from, to) of a span's text, even when
  // search highlighting has split the span into several text nodes.
  static #rangeIn(span, from, to) {
    const walker = document.createTreeWalker(span, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    let pos = 0;
    let started = false;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const len = node.data.length;
      if (!started && from <= pos + len) {
        range.setStart(node, Math.max(0, from - pos));
        started = true;
      }
      if (started && to <= pos + len) {
        range.setEnd(node, Math.max(0, to - pos));
        return range;
      }
      pos += len;
    }
    return started ? (range.setEndAfter(span.lastChild || span), range) : null;
  }

  #highlight() {
    this.#clearHighlight();
    if (this.selection || !this.settings.followAlong || this.state === "stopped") return;
    const data = this.pages.get(this.page);
    const chunk = data?.chunks[this.index];
    const view = this.viewer.getPageView(this.page - 1);
    if (!chunk || !view?.div) return;
    // Text spans sit directly in the text layer or inside marked-content
    // wrappers. (Search highlights are nested inside them, so they're skipped.)
    const spans = view.div.querySelectorAll(
      ".textLayer > span:not(.markedContent), .textLayer span.markedContent > span:not(.markedContent)",
    );
    if (spans.length !== data.itemCount) return; // Text layer not ready yet.
    // Draw boxes over the sentence's exact characters, on a layer of their
    // own so the text layer (and search highlighting) is left untouched.
    const page = view.div;
    const origin = page.getBoundingClientRect();
    for (const { span, from, to } of chunk.parts) {
      const range = spans[span] && ReadAloud.#rangeIn(spans[span], from, to);
      if (!range) continue;
      for (const r of range.getClientRects()) {
        if (r.width < 1 || r.height < 1) continue;
        const box = document.createElement("div");
        box.className = "read-now";
        box.style.left = `${r.left - origin.left}px`;
        box.style.top = `${r.top - origin.top}px`;
        box.style.width = `${r.width}px`;
        box.style.height = `${r.height}px`;
        page.append(box);
        this.highlighted.push(box);
      }
    }
    const first = this.highlighted[0];
    if (first) {
      const r = first.getBoundingClientRect();
      const c = this.viewer.container.getBoundingClientRect();
      if (r.top < c.top + 40 || r.bottom > c.bottom - 40) {
        first.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      }
    }
  }
}
