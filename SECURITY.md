# Security Policy

Thank you for helping keep Pressroom PDF, Pressroom PDF Viewer and the people who use them safe. Both apps handle people's documents, and the viewer opens PDFs from anywhere on the web, so we take security reports seriously.

## Supported versions

| App | What's supported |
|---|---|
| **Pressroom PDF** (converter, `converter-app/`) | The live site at **https://pressroom.pixelpeaktools.com** and the latest commit on the `main` branch |
| **Pressroom PDF Viewer** (extension, `viewer-extension/`) | The [latest viewer release](https://github.com/KabobSaget/pressroom-pdf/releases?q=viewer&expanded=true) and the `main` branch. Please update before reporting. |

Older versions and forks are not supported.

## Reporting a vulnerability

**Please do not report security problems in public issues, discussions or pull requests.**

Report privately in either of these ways:

1. **GitHub (preferred):** open the repository's [Security tab](https://github.com/KabobSaget/pressroom-pdf/security) and click **Report a vulnerability**. Only the maintainer can see your report.
2. **Email:** [security@pixelpeaktools.com](mailto:security@pixelpeaktools.com)

Helpful details to include:

- Which app is affected, and the page, feature or file involved
- For the viewer: the extension version (shown in the window that opens from its toolbar button)
- Steps to reproduce the problem, or a proof of concept
- What an attacker could do with it
- Your browser and its version, device and operating system

If your proof of concept is a malicious file, attach it to the private report. Don't host it anywhere public.

## What to expect

- An acknowledgment within **3 business days**
- A first assessment and next steps within **10 business days**
- Updates while a fix is in progress, and a note when it is released
- Credit in the published security advisory, if you would like it

## Scope

**In scope:** the code in this repository, the extension built from it, and the website at https://pressroom.pixelpeaktools.com (including `/viewer/`).

**Out of scope:**

- Problems in third-party libraries such as PDF.js, pdf-lib or Tesseract.js. Please report those to their maintainers (for PDF.js, through the [PDF.js security policy](https://github.com/mozilla/pdf.js/security/policy)), and let us know so we can update.
- Problems in browsers, their built-in voices, GitHub Pages hosting or Cloudflare DNS
- Denial-of-service with very large or slow files, spam and social engineering
- Reports from automated scanners with no demonstrated impact

## How the apps limit risk

- **Files stay on the device.** Neither app uploads documents. Conversion, OCR, editing and viewing all run in the browser.
- **The viewer never runs scripts from PDFs.** PDF.js scripting isn't included, and the extension's pages run only their own scripts (no remote code, no `eval`).
- **The converter opens PDFs with PDF.js's eval setting turned off** (CVE-2024-4367), and serves its spreadsheet library from this site (SheetJS 0.20.3, which fixes CVE-2023-30533 and CVE-2024-22363).
- **Pinned versions.** Every library is loaded at an exact version. Dependabot proposes updates, and automated checks run on every change.

## Good-faith research

We will not pursue action against research that is done in good faith, avoids harm to users and their data, does not disrupt the service, and gives us reasonable time to fix the problem before anything is disclosed publicly.
