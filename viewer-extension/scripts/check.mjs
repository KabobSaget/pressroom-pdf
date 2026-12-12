// Quick checks on the built extension (run "npm run build" first).
//
//   npm run check
//
// Catches the mistakes that would get the extension rejected by a store or
// break it for users: a broken manifest, a missing file, a script error,
// code loaded from the internet, or the wrong PDF.js version.

import { execFileSync } from "node:child_process";
import { readdir, readFile, stat } from "node:fs/promises";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ext = join(root, "dist", "extension");
const errors = [];
const fail = (msg) => errors.push(msg);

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
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await listFiles(full)));
    else out.push(full);
  }
  return out;
}

if (!(await exists(join(ext, "manifest.json")))) {
  console.error('dist/extension is missing. Run "npm run build" first.');
  process.exit(1);
}

// 1. Manifest
const pkg = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
const manifest = JSON.parse(await readFile(join(ext, "manifest.json"), "utf8"));
if (manifest.manifest_version !== 3) fail("manifest_version must be 3.");
if (manifest.version !== pkg.version) fail(`manifest version ${manifest.version} doesn't match package.json ${pkg.version}.`);
if (!/^\d+(\.\d+){0,3}$/.test(manifest.version)) fail(`"${manifest.version}" isn't a valid extension version.`);
if ((manifest.description || "").length > 132) fail(`The description is ${manifest.description.length} characters; stores allow 132.`);
if ((manifest.name || "").length > 75) fail("The name is longer than 75 characters.");
const ALLOWED_PERMISSIONS = new Set(["declarativeNetRequestWithHostAccess", "contextMenus", "storage"]);
for (const p of manifest.permissions || []) {
  if (!ALLOWED_PERMISSIONS.has(p)) fail(`Unexpected permission "${p}". If it's needed, add it to ALLOWED_PERMISSIONS in scripts/check.mjs and explain why in the pull request.`);
}
const csp = manifest.content_security_policy?.extension_pages || "";
if (/unsafe-eval|unsafe-inline|https?:/.test(csp.replace("'wasm-unsafe-eval'", ""))) fail(`The content security policy is too loose: ${csp}`);
const iconPaths = [...Object.values(manifest.icons || {}), ...Object.values(manifest.action?.default_icon || {})];
const pagePaths = [manifest.background?.service_worker, manifest.action?.default_popup, ...manifest.web_accessible_resources.flatMap((w) => w.resources)];
for (const p of [...iconPaths, ...pagePaths]) {
  if (p && !(await exists(join(ext, p)))) fail(`manifest.json points to a missing file: ${p}`);
}

// 2. Every file referenced by HTML, CSS and JS imports exists
const files = await listFiles(ext);
const own = files.filter((f) => !relative(ext, f).startsWith(`vendor${sep}`));
for (const file of own) {
  const type = extname(file);
  if (![".html", ".css", ".js", ".mjs"].includes(type)) continue;
  const text = await readFile(file, "utf8");
  const refs = []; // [tag, address]
  if (type === ".html") {
    for (const m of text.matchAll(/<([a-z]+)\b[^>]*?\s(?:src|href)="([^"#]*)"/gi)) refs.push([m[1].toLowerCase(), m[2]]);
  } else if (type === ".css") {
    for (const m of text.matchAll(/url\(["']?([^"')]+)["']?\)/g)) refs.push(["css", m[1]]);
  } else {
    for (const m of text.matchAll(/^\s*import\s[^"']*["']([^"']+)["']/gm)) refs.push(["import", m[1]]);
    for (const m of text.matchAll(/\bfrom\s+["']([^"']+)["']/g)) refs.push(["import", m[1]]);
  }
  for (const [tag, ref] of refs) {
    if (!ref) continue;
    if (/^(https?:|mailto:|data:|chrome:|blob:)/.test(ref)) {
      // Manifest V3 extensions may only link to the internet, never load
      // scripts, styles, images or frames from it.
      if (/^https?:/.test(ref) && tag !== "a") {
        fail(`${relative(ext, file)} loads something from the internet: ${ref}`);
      }
      continue;
    }
    const target = resolve(dirname(file), ref.split("?")[0]);
    if (!(await exists(target))) fail(`${relative(ext, file)} points to a missing file: ${ref}`);
  }
}

// 3. Scripts parse
for (const file of own.filter((f) => /\.(m?js)$/.test(f))) {
  try {
    execFileSync(process.execPath, ["--check", file], { stdio: "pipe" });
  } catch (e) {
    fail(`${relative(ext, file)} has a syntax error:\n${String(e.stderr).trim()}`);
  }
}

// 4. PDF.js: the version in package.json is the one that was bundled, and
//    the parts that run code from PDFs are not included.
const wanted = pkg.dependencies["pdfjs-dist"];
if (!/^\d+\.\d+\.\d+$/.test(wanted)) fail(`pdfjs-dist must be pinned to an exact version in package.json, not "${wanted}".`);
const bundled = (await readFile(join(ext, "vendor/pdfjs/build/pdf.min.mjs"), "utf8")).match(/pdfjsVersion\s*=\s*["']?(\d+\.\d+\.\d+)/)?.[1];
if (!bundled) fail("Couldn't find the PDF.js version in vendor/pdfjs/build/pdf.min.mjs.");
if (bundled !== wanted) fail(`Bundled PDF.js is ${bundled}, but package.json asks for ${wanted}. Run "npm install".`);
if (files.some((f) => /quickjs|pdf\.sandbox/i.test(f))) fail("PDF scripting files were bundled; they should be left out.");

// 5. Size, as a sanity check
const total = (await Promise.all(files.map((f) => stat(f)))).reduce((n, s) => n + s.size, 0);
if (total > 30 * 1024 * 1024) fail(`The extension is ${(total / 1048576).toFixed(1)} MB; something unexpected was bundled.`);

if (errors.length) {
  for (const e of errors) console.error(process.env.GITHUB_ACTIONS ? `::error::${e}` : `✗ ${e}`);
  process.exit(1);
}
console.log(`✓ All checks passed: ${files.length} files, ${(total / 1048576).toFixed(1)} MB, PDF.js ${bundled}.`);
