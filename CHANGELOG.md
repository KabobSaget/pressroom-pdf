# Update notes

Changes to Pressroom PDF (the converter) and Pressroom PDF Viewer (the browser extension). Newest first.

## December 12, 2026: link to the Pixel Peak Tools home page

### Both apps
- The "see all Pixel Peak Tools projects" link and the "A Pixel Peak Tools project" badge now open the new Pixel Peak Tools home page at [pixelpeaktools.com](https://pixelpeaktools.com/) instead of the GitHub profile. In the viewer extension, this reaches users with its next release.

## December 12, 2026: one home for both apps

### Both apps
- **One repository.** Pressroom PDF Viewer moved from its own repository (`KabobSaget/pressroom-pdf-viewer`) into this one, with its full history. The converter lives in `converter-app/` and the extension in `viewer-extension/`, so it's always clear which app a file belongs to.
- **One website.** The viewer's website moved from `kabobsaget.github.io/pressroom-pdf-viewer` to [pressroom.pixelpeaktools.com/viewer](https://pressroom.pixelpeaktools.com/viewer/), and the old address forwards there. The two apps link to each other.
- **One place to report problems.** Issue forms now cover both apps, with separate forms for files that don't convert and for PDFs that look wrong in the viewer.
- **Automatic updates and checks for both.** Dependabot now watches the converter's workflows and the viewer's libraries (PDF.js and the test tools) in one file. Each app has its own checks, and every pull request runs them.

### Pressroom PDF (converter)
- **Refined design.** The page area keeps its classic charcoal (light mode) and near-black (dark mode) shades, now with a faint dot grid and a warm glow. A brighter, light-table version was tried first and set aside because it made the page look faded.
- **Safe by design, at a glance.** Three short cards under the header explain what makes Pressroom safe to use: **No sign-up**, **Secure** and **Privacy first**.
- **New links.** The header and footer link to the PDF Viewer extension, and the footer links to these update notes.
- **Fixed:** on phones, the footer was slightly wider than the screen, so the page could scroll sideways.
- **Fixed:** the offline helper (service worker) could have kept a copy of the viewer's website pages. It now leaves anything under `/viewer/` alone. The offline cache was renewed (version 4), so installed copies update.
- **Updated:** JSZip 3.10.1 → 3.10.2 (bug fixes; no security changes).

### Pressroom PDF Viewer 1.0.1
- The Help, Privacy, Report a problem and website links point to the new home.
- The built-in sample guide links to the new website.
- **Updated:** Playwright 1.65.2 → 1.66.0 (used only for automated tests, not part of the extension).

## December 9, 2026: Pressroom PDF Viewer 1.0.0

- First release of the browser extension for Chrome and Edge (and other Chromium browsers, such as Brave). It opens PDFs in a reader with thumbnails, bookmarks, search, zoom and page layouts, rotation, presentation mode, night reading, printing, document properties and keyboard shortcuts.
- Read aloud with your computer's voices, highlighting each sentence and turning the pages for you.
- Built on PDF.js 6.5.438, which includes the fix for CVE-2026-16633. PDF scripting is left out entirely.

## December 8, 2026: licensing and security (converter)

- Added the Apache 2.0 license, NOTICE, font license texts, contributing guide, issue forms, Code of Conduct, security policy and Dependabot.
- **Security:** PDFs are opened with PDF.js's `isEvalSupported` setting turned off (CVE-2024-4367).
- **Security:** SheetJS 0.18.5 → 0.20.3, served from this site (CVE-2023-30533, CVE-2024-22363).
