// Builds the extension and the website.
//
//   npm run build
//
// Output:
//   dist/extension/                      the unpacked extension ("Load unpacked")
//   dist/pressroom-pdf-viewer-<v>.zip     the same files, zipped for the store
//   dist/site/                           the GitHub Pages website, with a live demo
//
// PDF.js is copied from node_modules/pdfjs-dist, so updating that package
// (for example through a Dependabot pull request) updates the extension.

import { createHash } from "node:crypto";
import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateRawSync } from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const ext = join(dist, "extension");
const site = join(dist, "site");
const pdfjs = join(root, "node_modules", "pdfjs-dist");

const pkg = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
const manifest = JSON.parse(await readFile(join(root, "src", "manifest.json"), "utf8"));
if (manifest.version !== pkg.version) {
  throw new Error(`Version mismatch: manifest.json has ${manifest.version}, package.json has ${pkg.version}.`);
}

// The parts of PDF.js the viewer needs. Scripting (QuickJS) is left out on
// purpose: this viewer never runs JavaScript embedded in PDFs.
const PDFJS_FILES = [
  "build/pdf.min.mjs",
  "build/pdf.worker.min.mjs",
  "web/pdf_viewer.mjs",
  "web/pdf_viewer.css",
  "web/images",
  "cmaps",
  "standard_fonts",
  "iccs",
  "wasm/jbig2.wasm",
  "wasm/jbig2_nowasm_fallback.js",
  "wasm/openjpeg.wasm",
  "wasm/openjpeg_nowasm_fallback.js",
  "wasm/qcms_bg.wasm",
  "wasm/LICENSE_JBIG2",
  "wasm/LICENSE_OPENJPEG",
  "wasm/LICENSE_PDFJS_JBIG2",
  "wasm/LICENSE_PDFJS_OPENJPEG",
  "wasm/LICENSE_PDFJS_QCMS",
  "wasm/LICENSE_QCMS",
  "LICENSE",
];

async function exists(p) {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
}

async function listFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await listFiles(full)));
    else out.push(full);
  }
  return out.sort();
}

// ---- minimal ZIP writer (deflate), so the build needs no extra tools ----
const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
async function zipDirectory(dir, outFile) {
  const files = await listFiles(dir);
  const chunks = [];
  const central = [];
  let offset = 0;
  // Fixed timestamp (2026-01-01 00:00) so the same input gives the same zip.
  const time = 0;
  const date = ((2026 - 1980) << 9) | (1 << 5) | 1;
  for (const file of files) {
    const name = Buffer.from(relative(dir, file).split(sep).join("/"), "utf8");
    const data = await readFile(file);
    const packed = deflateRawSync(data, { level: 9 });
    const useDeflate = packed.length < data.length;
    const body = useDeflate ? packed : data;
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6); // UTF-8 names
    local.writeUInt16LE(useDeflate ? 8 : 0, 8);
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    chunks.push(local, name, body);
    const head = Buffer.alloc(46);
    head.writeUInt32LE(0x02014b50, 0);
    head.writeUInt16LE(20, 4);
    head.writeUInt16LE(20, 6);
    head.writeUInt16LE(0x0800, 8);
    head.writeUInt16LE(useDeflate ? 8 : 0, 10);
    head.writeUInt16LE(time, 12);
    head.writeUInt16LE(date, 14);
    head.writeUInt32LE(crc, 16);
    head.writeUInt32LE(body.length, 20);
    head.writeUInt32LE(data.length, 24);
    head.writeUInt16LE(name.length, 28);
    head.writeUInt32LE(offset, 42);
    central.push(head, name);
    offset += local.length + name.length + body.length;
  }
  const centralSize = central.reduce((n, b) => n + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  const zip = Buffer.concat([...chunks, ...central, end]);
  await writeFile(outFile, zip);
  return { files: files.length, bytes: zip.length, sha256: createHash("sha256").update(zip).digest("hex") };
}

// ---- build ----
await rm(dist, { recursive: true, force: true });
await mkdir(ext, { recursive: true });

await cp(join(root, "src"), ext, { recursive: true });
for (const item of PDFJS_FILES) {
  const from = join(pdfjs, item);
  if (!(await exists(from))) {
    throw new Error(`PDF.js file not found: ${item}. Run "npm install" first. (If PDF.js was updated, check that the file list in scripts/build.mjs is still right.)`);
  }
  await cp(from, join(ext, "vendor", "pdfjs", item), { recursive: true });
}

const pdfjsVersion = JSON.parse(await readFile(join(pdfjs, "package.json"), "utf8")).version;
const zipName = `pressroom-pdf-viewer-${manifest.version}.zip`;
const zip = await zipDirectory(ext, join(dist, zipName));

// Website: the pages in site/, the viewer as a live demo, and the zip.
if (await exists(join(root, "site"))) {
  await cp(join(root, "site"), site, { recursive: true });
  await cp(ext, join(site, "app"), { recursive: true });
  await rm(join(site, "app", "background.js"));
  await rm(join(site, "app", "popup"), { recursive: true });
  await rm(join(site, "app", "manifest.json"));
  await mkdir(join(site, "download"), { recursive: true });
  await cp(join(dist, zipName), join(site, "download", zipName));
  await cp(join(dist, zipName), join(site, "download", "pressroom-pdf-viewer-latest.zip"));
  const info = {
    version: manifest.version,
    pdfjs: pdfjsVersion,
    zip: `download/${zipName}`,
    sha256: zip.sha256,
    bytes: zip.bytes,
  };
  await writeFile(join(site, "download", "latest.json"), `${JSON.stringify(info, null, 2)}\n`);
  for (const page of ["index.html"]) {
    const p = join(site, page);
    if (await exists(p)) {
      const html = (await readFile(p, "utf8"))
        .replaceAll("{{VERSION}}", manifest.version)
        .replaceAll("{{PDFJS_VERSION}}", pdfjsVersion)
        .replaceAll("{{ZIP}}", `download/${zipName}`)
        .replaceAll("{{ZIP_SIZE}}", `${(zip.bytes / 1024 / 1024).toFixed(1)} MB`)
        .replaceAll("{{SHA256}}", zip.sha256);
      await writeFile(p, html);
    }
  }
}

console.log(`Built Pressroom PDF Viewer ${manifest.version} with PDF.js ${pdfjsVersion}`);
console.log(`  dist/extension/  (${(await listFiles(ext)).length} files)`);
console.log(`  dist/${zipName}  (${(zip.bytes / 1024 / 1024).toFixed(2)} MB, SHA-256 ${zip.sha256})`);
if (await exists(site)) console.log("  dist/site/");
