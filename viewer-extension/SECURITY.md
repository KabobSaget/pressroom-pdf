# Security Policy

Thank you for helping keep Pressroom PDF Viewer and its users safe. A PDF viewer opens files from anywhere on the web, so we take security reports seriously.

## Supported versions

Security fixes go into the latest release and the `main` branch. Please update to the [latest release](https://github.com/KabobSaget/pressroom-pdf-viewer/releases/latest) before reporting a problem. Older versions and forks are not supported.

## Reporting a vulnerability

**Please do not report security problems in public issues, discussions or pull requests.**

Report privately in either of these ways:

1. **GitHub (preferred):** open the repository's [Security tab](https://github.com/KabobSaget/pressroom-pdf-viewer/security) and click **Report a vulnerability**. Only the maintainer can see your report.
2. **Email:** [security@pixelpeaktools.com](mailto:security@pixelpeaktools.com)

Helpful details to include:

- The extension version (shown in the toolbar popup) and your browser and its version
- Steps to reproduce the problem, ideally with a PDF that shows it
- What an attacker could do with it
- Your operating system

If your proof of concept is a malicious PDF, attach it to the private report. Don't host it anywhere public.

## What to expect

- An acknowledgment within **3 business days**
- A first assessment and next steps within **10 business days**
- Updates while a fix is in progress, and a note when it is released
- Credit in the published security advisory, if you would like it

## Scope

**In scope:** the code in this repository, the extension built from it, and the website at https://kabobsaget.github.io/pressroom-pdf-viewer/.

**Out of scope:**

- Problems in PDF.js itself. Please report those to Mozilla through the [PDF.js security policy](https://github.com/mozilla/pdf.js/security/policy), and let us know so we can update.
- Problems in the browser, its built-in voices or GitHub Pages hosting
- Denial-of-service with very large or slow PDFs, unless it affects pages other than the viewer
- Reports from automated scanners with no demonstrated impact

## How the extension limits risk

- PDFs can't run JavaScript in this viewer: PDF.js scripting isn't included.
- The extension's pages allow only their own scripts (no remote code, no `eval`).
- Links inside PDFs open in a new tab, with no access back to the viewer.
- No PDF, page text or address is ever sent anywhere by the extension.

## Good-faith research

We will not pursue action against research that is done in good faith, avoids harm to users and their data, does not disrupt the service, and gives us reasonable time to fix the problem before anything is disclosed publicly.
