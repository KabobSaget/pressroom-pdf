<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/logo-on-dark.png">
    <img src="docs/brand/logo-on-light.png" width="380" alt="Pressroom PDF">
  </picture>
</h1>

<p align="center">
  <strong>A free PDF converter and editor that runs entirely in your browser.</strong><br>
  Turn images, cropped images, documents and other PDFs into one clean PDF, and your files never leave your device.
</p>

<p align="center">
  <a href="https://pressroom.pixelpeaktools.com/"><strong>Open Pressroom PDF</strong></a> ·
  <a href="https://sites.google.com/view/pressroom-pdf">Google Sites page</a> ·
  <a href="https://pressroom.pixelpeaktools.com/viewer/">PDF Viewer extension</a> ·
  <a href="https://pressroom.pixelpeaktools.com/contact.html">Contact</a> ·
  <a href="CHANGELOG.md">What's new</a>
</p>

![Pressroom PDF on a desktop computer, with a four-page PDF report, a receipt photo and a scan laid out, and the Page setup panel open](docs/screenshots/converter/01-desktop-pages.png)

## Two apps, one repository

| | What it does | Where it lives |
|---|---|---|
| **Pressroom PDF** (the converter) | A web app that turns images, documents and PDFs into one clean PDF, and edits, stamps, splits and password-protects them | [`converter-app/`](converter-app/) · [pressroom.pixelpeaktools.com](https://pressroom.pixelpeaktools.com/) |
| **Pressroom PDF Viewer** (the reader) | A browser extension for Chrome, Edge and Brave that opens PDFs in a reader with thumbnails, bookmarks, search, two-page view, night reading and read aloud | [`viewer-extension/`](viewer-extension/) · [pressroom.pixelpeaktools.com/viewer](https://pressroom.pixelpeaktools.com/viewer/) |

Both share one website, one issue tracker and the same promise: **no sign-up, secure, and privacy first.** The rest of this page is about the converter; the viewer's own guide is in [viewer-extension/README.md](viewer-extension/README.md).

## Why Pressroom PDF

Most everyday PDF jobs, like combining a few scans, turning a Word file into a PDF or adding page numbers, don't need an expensive subscription. They also shouldn't mean uploading private documents to a stranger's server. Pressroom PDF does these jobs for free on your own computer, tablet or phone.

- **No sign-up.** Open the page and start. There's no account, no email and no trial countdown.
- **Secure.** Your files are read and converted on your own device, so it's fast and nothing is uploaded. Lock finished PDFs with AES-256 passwords.
- **Privacy first.** No trackers, no ads and no copies on a server.
- **Free, with no watermarks or limits.** There's no trial and no paid tier, and the tool never stamps its own branding on your pages.
- **Works everywhere.** It runs in any modern browser on Windows, macOS, Linux, ChromeOS, Android, iPhone and iPad, and you can install it like a regular app.
- **Works offline.** Once installed, the app opens and converts files without an internet connection. Fonts and language packs are saved for offline use the first time you use them.

## What it can do

| | |
|---|---|
| **Convert to PDF** | JPG, PNG, WebP, GIF, BMP, SVG and AVIF images; Word (.docx and .doc); Excel (.xlsx, .xls, .ods, .csv); PowerPoint (.pptx); FigJam boards (.jam); HTML, Markdown, plain text and JSON; and existing PDFs |
| **Arrange pages** | Merge files, drag pages to reorder, rotate, crop, delete, add blank pages, and undo any step |
| **FigJam boards** | A .jam file becomes a page showing the whole board, plus a page for each section when there are several. Stickies, shapes, connectors, tables, code blocks and text are drawn from FigJam's own outlines, and all the text stays searchable |
| **Real text, not pictures** | Word, HTML and text files become PDFs with selectable, searchable text, with headers, footers, footnotes, tables, charts and text boxes |
| **Any language** | Chinese, Japanese, Korean, Arabic, Hebrew, Cyrillic, Greek and emoji all display correctly |
| **Stamps** | Page numbers, header and footer text, and a watermark, which stay upright on rotated pages |
| **Searchable scans (OCR)** | Recognizes text in scans and photos in 18 languages, so you can search, select and copy it |
| **Sign** | Draw, type or upload your signature, place it anywhere on a page, add today's date, and put it on every page in one step. A photo of a signature on paper keeps only the ink |
| **Edit existing text** | Click text on a PDF page or a scan to change its wording, font, size, color or style, or to delete it |
| **Password protection** | AES-256 encryption with an open password, plus optional limits on printing, copying and editing |
| **Quick start** | One click on a common job (combine files, photos to PDF, make a scan searchable, edit text, sign, add numbers and a watermark, password-protect, split) opens the right file picker and sets up the tool for you |
| **Live preview** | Page numbers, headers, footers and watermarks appear on the page thumbnails as you type |
| **Save your way** | One combined PDF, one PDF per page in a .zip, or each page as a PNG or JPG image |
| **Share** | Print, send the PDF to another app on devices that support it, or start an email in your email app, Gmail or Outlook.com. The PDF is made on your device and never uploaded |
| **Light and dark themes** | Switch with one button; your choice is remembered in your browser |

## Screenshots

### Stamps, page numbers and password protection
Add a header, a footer, a watermark and "Page 1 of 9" numbering, then lock the file with a password. This is the dark theme. It follows your device's setting until you choose with the **Dark** / **Light** button at the top of the page.

![The Stamps and numbering panel with a header, footer and DRAFT watermark filled in, and the Password protection panel turned on](docs/screenshots/converter/02-stamps-password.png)

### Edit the text of an existing PDF
Click any line to retype it or change its font, size, style or color. By default the original text is removed completely, not just covered up.

![The Edit text window with the title of a PDF memo being changed to "Q3 Supplier Review – Final"](docs/screenshots/converter/03-edit-text.png)

### Tablet and phone

<p>
  <img src="docs/screenshots/converter/04-tablet.png" width="58%" alt="Pressroom PDF on a tablet in portrait, showing six pages from three files">
  &nbsp;
  <img src="docs/screenshots/converter/05-phone.png" width="30%" alt="Pressroom PDF on a phone in dark mode, with large touch-friendly buttons">
</p>

The layout adapts from a wide desktop screen down to a small phone. Every button is a comfortable size to tap, and settings move below the pages on narrow screens.

## Install it as an app

Pressroom PDF is a Progressive Web App, so it installs straight from the website. No app store is needed.

| Device | How to install |
|---|---|
| **Android** (Chrome) | Open the site, then tap **Install app** at the top of the page, or tap **⋮** and choose **Install app** |
| **iPhone and iPad** (Safari) | Open the site, tap the **Share** button, then choose **Add to Home Screen** |
| **Windows, macOS, Linux, ChromeOS** (Chrome or Edge) | Click **Install app** at the top of the page, or click the install icon at the right end of the address bar |

Once installed, it opens in its own window with its own icon. On desktop, PDFs, images and Word files can be opened with it straight from your file manager.

## How to use it

1. **Add files.** Click **Add files**, drag files onto the page, or paste a screenshot with Ctrl+V. Or pick a job under **Quick start** and the app sets itself up.
2. **Arrange the pages.** Drag to reorder, and use the buttons on each page to rotate, crop, edit text, sign or delete it.
3. **Pick your settings.** In the side panel, set the page size, margins, stamps, OCR and an optional password.
4. **Save.** Click **Save as PDF**, or save one PDF per page or page images.

## Questions and feedback

Use the [contact page](https://pressroom.pixelpeaktools.com/contact.html) to send a private message or leave a public comment. You can also [report a bug](https://github.com/KabobSaget/pressroom-pdf/issues/new?template=bug_report.yml), [report a file that didn't convert correctly](https://github.com/KabobSaget/pressroom-pdf/issues/new?template=converter_problem.yml), [report a PDF that looks wrong in the viewer](https://github.com/KabobSaget/pressroom-pdf/issues/new?template=viewer_display_problem.yml) or [suggest a feature](https://github.com/KabobSaget/pressroom-pdf/issues/new?template=feature_request.yml) on GitHub. Please don't send or attach private documents: describe the file type and what went wrong, or share a small test file instead.

## Good to know

- Word files are laid out to closely match Word's own page and line breaks. Fonts other than Calibri, Cambria, Arial, Times New Roman and Courier New are replaced with similar ones.
- Old PowerPoint (.ppt) files, SmartArt, EMF/WMF pictures, multi-column Word layouts, Thai and Hindi text, and handwriting recognition aren't supported yet.
- Edited text doesn't reflow the rest of the paragraph.
- FigJam boards are converted as high-resolution pictures with a searchable text layer. Figma design (.fig) and Slides (.deck) files aren't supported yet. To get a .jam file, open the board in FigJam and choose Main menu → File → Save local copy.
- Signatures are pictures placed on the page, like a signed and scanned paper. They are not certificate-based digital signatures, so they don't prove who signed or show later changes. If you tick **Remember my signature on this device**, it's kept only in this browser's storage, never uploaded, and **Delete saved signature** removes it.
- The first time you run OCR in a language, the recognition engine and that language pack download once and are then kept on your device.

## Repository layout

The two apps live in clearly separate folders, so it's always obvious which one a file belongs to.

| Path | What it is |
|---|---|
| `converter-app/` | **Pressroom PDF, the converter.** Published as the main website. |
| `converter-app/index.html` | The whole converter: one self-contained page |
| `converter-app/contact.html` | Contact page: private message form and public comments |
| `converter-app/fonts/`, `converter-app/ocr/` | Fonts for PDFs with real, selectable text, and language packs for text recognition |
| `converter-app/icons/`, `favicon.ico`, `manifest.webmanifest`, `sw.js` | App icons, and what makes the converter installable and work offline |
| `converter-app/images/` | The app screenshots shown when installing, plus the earlier header and page photos (no longer shown on the site, kept for reference) |
| `converter-app/vendor/` | Libraries served from the site rather than a CDN (SheetJS, for Excel files) |
| `converter-app/licenses/` | License texts for the bundled fonts |
| `viewer-extension/` | **Pressroom PDF Viewer, the browser extension**, with its own build, tests and website (published at `/viewer/`). See [its README](viewer-extension/README.md). |
| `docs/screenshots/converter/` | The pictures in this README |
| `docs/brand/` | The Pressroom PDF logo (for light and dark backgrounds) and the document mark, as SVG and PNG |
| `.github/` | Issue forms, pull request template, Dependabot settings, and the workflows that check, test and publish both apps |
| `CHANGELOG.md` | Update notes for both apps |
| `LICENSE`, `NOTICE` | The Apache 2.0 license, and credits for everything bundled in either app |

The website is built and published by a GitHub workflow (`.github/workflows/pages.yml`): `converter-app/` becomes the site's main page, and the viewer's website goes under `/viewer/`. The converter on its own is a static site, so it can also be hosted anywhere that serves files over HTTPS. Password protection and offline mode need HTTPS.

## Built with

| Library | Version | Used for | License |
|---|---|---|---|
| [pdf-lib](https://pdf-lib.js.org/) | 1.17.1 | Writing PDFs, password protection | MIT |
| [PDF.js](https://mozilla.github.io/pdf.js/) | 3.11.174 | Reading PDFs and drawing page previews | Apache 2.0 |
| [Tesseract.js](https://tesseract.projectnaptha.com/) | 7.0.0 | Text recognition (OCR) | Apache 2.0 |
| [JSZip](https://stuk.github.io/jszip/) | 3.10.2 | Reading Word, PowerPoint and FigJam files; saving .zip files | MIT |
| [SheetJS](https://sheetjs.com/) Community Edition | 0.20.3 | Reading Excel and other spreadsheet files | Apache 2.0 |
| [CFB](https://github.com/SheetJS/js-cfb) | 1.2.2 | Reading old Word (.doc) files | Apache 2.0 |
| [fzstd](https://github.com/101arrowz/fzstd) | 0.1.1 | Unpacking FigJam files | MIT |

The PDF fonts are Carlito, Caladea, Liberation, DejaVu and a subset of Noto Sans CJK, and text recognition uses the Tesseract `tessdata_fast` language packs.

The viewer extension is built on [PDF.js](https://mozilla.github.io/pdf.js/) 6.5.438, bundled inside the extension, and uses the browser's built-in voices for read aloud. See [viewer-extension/README.md](viewer-extension/README.md#built-with) and [NOTICE](NOTICE) for full credits.

## Contributing

Bug reports, ideas and code are all welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) to get started, and please follow the [Code of Conduct](CODE_OF_CONDUCT.md). To report a security problem privately, see [SECURITY.md](SECURITY.md).

## License

Pressroom PDF and Pressroom PDF Viewer are licensed under the [Apache License 2.0](LICENSE). Bundled fonts, language packs and libraries keep their own licenses, which are listed in [NOTICE](NOTICE) and the [converter-app/licenses](converter-app/licenses/) folder.
