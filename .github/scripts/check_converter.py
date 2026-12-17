#!/usr/bin/env python3
"""Checks for the Pressroom PDF converter (converter-app/), run on every push and
pull request by .github/workflows/converter-check.yml.

They catch the mistakes that are easiest to make in a single-file app:
- a script with a syntax error, which would stop the whole page from working
- a link to a local file (font, icon, language pack, library) that doesn't exist
- a library loaded from a CDN without an exact, pinned version
- a vendored library whose contents no longer match its recorded fingerprint
- a PDF.js document opened without the safety setting for CVE-2024-4367
- a broken manifest

Run it yourself from the repository folder with:  python3 .github/scripts/check_converter.py
(The script syntax check needs Node.js; it is skipped with a warning if Node isn't installed.)
"""
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "converter-app"))
# Addresses that belong to the rest of the published website, not to converter-app/.
SITE_PATHS = ("viewer/",)
PAGES = ["index.html", "contact.html"]
# Fingerprints of files in vendor/. Update these only after checking a new file
# against the fingerprint its publisher lists (for SheetJS: https://cdn.sheetjs.com/).
VENDOR_SHA256 = {
    "vendor/xlsx-0.20.3.full.min.js": "cc015130aa8521e7f088f88898eba949ccdcbfb38df0bd129b44b7273c3a6f41",
}

errors, warnings = [], []


def read(path):
    with open(os.path.join(ROOT, path), encoding="utf-8") as f:
        return f.read()


def exists(path):
    return os.path.exists(os.path.join(ROOT, path))


# 1. Inline scripts parse
node = shutil.which("node")
for page in PAGES + ["sw.js"]:
    text = read(page)
    scripts = [text] if page.endswith(".js") else [
        m.group(2) for m in re.finditer(r"<script(?![^>]*\bsrc=)([^>]*)>(.*?)</script>", text, re.S)
        if "json" not in m.group(1)
    ]
    for i, code in enumerate(scripts):
        if not node:
            continue
        with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as tmp:
            tmp.write(code)
        result = subprocess.run([node, "--check", tmp.name], capture_output=True, text=True)
        os.unlink(tmp.name)
        if result.returncode:
            lines = result.stderr.strip().splitlines()
            detail = next((l for l in lines if "Error" in l), lines[0] if lines else "unknown")
            errors.append(f"{page}: script {i + 1} has a syntax error: {detail.strip()}")
if not node:
    warnings.append("Node.js isn't installed, so scripts weren't syntax-checked.")

# 2. Local files referenced by the pages, the service worker and the manifest exist
local_refs = set()
for page in PAGES:
    text = read(page)
    for ref in re.findall(r"""(?:src|href)=["']([^"'#?]+)["']""", text):
        if not re.match(r"^(https?:|mailto:|data:|blob:|javascript:|/)", ref) and "${" not in ref:
            local_refs.add(ref)
    for ref in re.findall(r"""['"]((?:fonts|ocr|vendor|icons|images)/[A-Za-z0-9_./-]+\.[a-z0-9]+)['"]""", text):
        local_refs.add(ref)
    # pictures used from CSS, such as url(images/hero.webp)
    for ref in re.findall(r"""url\(\s*['"]?((?:fonts|icons|images)/[A-Za-z0-9_./-]+\.[a-z0-9]+)['"]?\s*\)""", text):
        local_refs.add(ref)
for ref in re.findall(r"'\./([^']+)'", read("sw.js")):
    if ref:
        local_refs.add(ref)
try:
    manifest = json.loads(read("manifest.webmanifest"))
    for key in ("name", "start_url", "icons"):
        if key not in manifest:
            errors.append(f"manifest.webmanifest: missing \"{key}\"")
    for icon in manifest.get("icons", []) + manifest.get("screenshots", []):
        local_refs.add(icon["src"].lstrip("./"))
except json.JSONDecodeError as e:
    errors.append(f"manifest.webmanifest isn't valid JSON: {e}")
for ref in sorted(local_refs):
    if ref.startswith(SITE_PATHS):
        continue
    if not exists(ref):
        errors.append(f"Missing file: {ref}")

# 3. CDN libraries are pinned to an exact version
index = read("index.html")
for url in sorted(set(re.findall(r"https://(?:cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|unpkg\.com)/[^'\"\s)]+", index))):
    if "@latest" in url or not re.search(r"[/@]\d+\.\d+\.\d+", url):
        errors.append(f"Library address isn't pinned to an exact version: {url}")

# 4. Vendored files match their recorded fingerprints
for path, expected in VENDOR_SHA256.items():
    if not exists(path):
        errors.append(f"Missing vendored file: {path}")
        continue
    with open(os.path.join(ROOT, path), "rb") as f:
        actual = hashlib.sha256(f.read()).hexdigest()
    if actual != expected:
        errors.append(f"{path} doesn't match its recorded SHA-256 fingerprint")
for name in os.listdir(os.path.join(ROOT, "vendor")) if exists("vendor") else []:
    if f"vendor/{name}" not in VENDOR_SHA256:
        errors.append(f"vendor/{name} has no recorded fingerprint in check_converter.py")

# 5. Every PDF.js document is opened with eval turned off (CVE-2024-4367)
for call in re.findall(r"getDocument\(\{[^}]{0,120}", index):
    if "isEvalSupported:false" not in call.replace(" ", ""):
        errors.append(f"PDF.js getDocument call without isEvalSupported:false: {call[:80]}…")

for w in warnings:
    print(f"Warning: {w}")
if errors:
    for e in errors:
        print(f"::error::{e}" if os.environ.get("GITHUB_ACTIONS") else f"Error: {e}")
    sys.exit(1)
print(f"All checks passed ({len(local_refs)} local files found, {len(VENDOR_SHA256)} vendored file verified).")
