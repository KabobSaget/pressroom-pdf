// Printing: draws every page as an image at print resolution, then opens the
// browser's print dialog. Form fields are printed with what was typed in them.

import { AnnotationMode } from "../vendor/pdfjs/build/pdf.min.mjs";

const PRINT_DPI = 150;

export async function printDocument(pdf, container, onProgress) {
  container.replaceChildren();
  const urls = [];
  const first = await pdf.getPage(1);
  const [x0, y0, x1, y1] = first.view;
  const swap = first.rotate % 180 !== 0;
  const w = Math.abs(x1 - x0);
  const h = Math.abs(y1 - y0);
  const style = document.createElement("style");
  style.textContent = `@page { size: ${swap ? h : w}pt ${swap ? w : h}pt; margin: 0; }`;
  container.append(style);

  try {
    for (let n = 1; n <= pdf.numPages; n++) {
      onProgress?.(n, pdf.numPages);
      const page = await pdf.getPage(n);
      const viewport = page.getViewport({ scale: PRINT_DPI / 72 });
      const canvas = document.createElement("canvas");
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({
        canvasContext: ctx,
        viewport,
        intent: "print",
        annotationMode: AnnotationMode.ENABLE_STORAGE,
      }).promise;
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      const url = URL.createObjectURL(blob);
      urls.push(url);
      const wrap = document.createElement("div");
      const img = document.createElement("img");
      img.src = url;
      img.alt = `Page ${n}`;
      wrap.append(img);
      container.append(wrap);
      await img.decode().catch(() => {});
      canvas.width = canvas.height = 0; // free memory
    }
    window.print();
  } finally {
    // window.print() blocks until the dialog closes in Chromium.
    setTimeout(() => {
      container.replaceChildren();
      urls.forEach((u) => URL.revokeObjectURL(u));
    }, 1000);
  }
}
