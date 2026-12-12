<p align="center">
  <img src="design/icon-512.png" alt="" width="96" height="96">
</p>

<h1 align="center">Pressroom PDF Viewer</h1>

<p align="center">
  A free, private PDF reader for Chrome, Microsoft Edge and Brave, with the reading tools you expect from a desktop PDF app, plus read aloud.
  <br>
  <a href="https://pressroom.pixelpeaktools.com/viewer/"><strong>Website and live demo</strong></a> ·
  <a href="https://github.com/KabobSaget/pressroom-pdf/releases?q=viewer&expanded=true">Download</a> ·
  <a href="https://github.com/KabobSaget/pressroom-pdf/issues/new/choose">Report a problem</a>
</p>

<p align="center">
  <a href="https://github.com/KabobSaget/pressroom-pdf/actions/workflows/viewer-test.yml"><img src="https://github.com/KabobSaget/pressroom-pdf/actions/workflows/viewer-test.yml/badge.svg" alt="Tests"></a>
  <a href="../LICENSE"><img src="https://img.shields.io/badge/license-Apache%202.0-d93a17" alt="License: Apache 2.0"></a>
</p>

![Pressroom PDF Viewer showing a PDF with page thumbnails, search and read aloud](docs/screenshots/viewer.png)

When you open a PDF on the web, Pressroom shows it in its own viewer instead of the browser's. Your files are read on your own device: nothing is uploaded, and there are no accounts, ads or tracking.

## Features

**Finding your way around**
- Page thumbnails and the document's bookmarks (table of contents) in a sidebar
- Type a page number, use the arrows, or press <kbd>N</kbd> and <kbd>P</kbd>
- Links inside the PDF work, and links to websites open in a new tab
- Reopens each PDF on the page where you left off (you can turn this off)

**Reading comfortably**
- Zoom: automatic, fit width, fit page, actual size, 50% to 400%, or <kbd>Ctrl</kbd> + mouse wheel and touchpad pinch
- Page display: single page, continuous, wrapped or horizontal scrolling, and two pages side by side, with or without a separate cover page
- Rotate pages clockwise or counterclockwise
- Light and dark appearance that follows your device, plus **night reading** for dark pages
- **Presentation mode**: one page at a time on the full screen
- Hand tool to drag the page around, or select and copy text

**Search**
- Search the whole document with match counts, previous and next, and highlighting of every match
- Match case, whole words only, or accents

**Read aloud**
- Reads the document with the voices built into your computer, starting from the current page
- Highlights each sentence as it's read and turns the pages for you
- Choose the voice and speed; pause, resume, skip forward or back a sentence
- Select text first to hear only that part

**Everything else**
- Print, save a copy (including anything typed into form fields) and view document properties
- Opens password-protected PDFs
- Opens PDFs from your computer with the Open button or by dragging them onto the page
- "Open link in Pressroom PDF Viewer" on the right-click menu of any link
- Full keyboard support: press <kbd>?</kbd> in the viewer to see every shortcut

## Install

Pressroom PDF Viewer works in Google Chrome and Microsoft Edge, version 128 or later. Brave and other browsers built on Chromium 128 or later use the same steps.

It isn't in the Chrome Web Store or Microsoft Edge Add-ons yet, so for now you install it from this repository:

1. Download **`pressroom-pdf-viewer-<version>.zip`** from the [latest release](https://github.com/KabobSaget/pressroom-pdf/releases?q=viewer&expanded=true) and unzip it into a folder you'll keep. (The browser loads the extension from that folder, so don't delete it.)
2. Open `chrome://extensions` in Chrome, `edge://extensions` in Edge, or `brave://extensions` in Brave.
3. Turn on **Developer mode**.
4. Click **Load unpacked** and choose the unzipped folder.
5. Optional: to open PDFs saved on your computer automatically, click **Details** on Pressroom PDF Viewer and turn on **Allow access to file URLs**.

To update, download the new zip, replace the folder's contents, and click the reload button on the extension's card.

## Privacy

Pressroom PDF Viewer doesn't collect, store or send any personal data. PDFs are downloaded straight from the website that hosts them and are read inside your browser. Settings and the last page you read in each PDF are kept only on your device. See the [privacy policy](https://pressroom.pixelpeaktools.com/viewer/privacy.html).

### Why the extension asks for these permissions

| Permission | Why it's needed |
|---|---|
| Read and change all your data on all websites (`<all_urls>`) | To recognize PDFs as they load, open them in the viewer, and download them with your sign-ins so that PDFs behind a login still open. Pages that aren't PDFs aren't read or changed. |
| `declarativeNetRequestWithHostAccess` | To send PDFs to the viewer by looking only at their file type, without reading any page. |
| `contextMenus` | For the "Open link in Pressroom PDF Viewer" right-click item. |
| `storage` | To remember your settings and the last page you read in each PDF, on your device only. |

## Build it yourself

You need [Node.js](https://nodejs.org/) 22 or later.

```sh
git clone https://github.com/KabobSaget/pressroom-pdf.git
cd pressroom-pdf/viewer-extension
npm install
npm run build
```

This creates:

- `dist/extension/`: the extension, ready for **Load unpacked**
- `dist/pressroom-pdf-viewer-<version>.zip`: the same files, zipped
- `dist/site/`: the website, including a live demo of the viewer

Then check it:

```sh
npm run check                       # quick checks on the built extension
npx playwright install chromium     # once
npm run test:e2e                    # loads the extension in Chromium and tests it
```

See [CONTRIBUTING.md](../CONTRIBUTING.md#part-2-pressroom-pdf-viewer-extension) for how the project is organized.

## Built with

| Component | Version | Used for | License |
|---|---|---|---|
| [PDF.js](https://mozilla.github.io/pdf.js/) by Mozilla | 6.5.438 | Reading and drawing PDFs, text selection, search, links | Apache 2.0 |
| [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis) | built into the browser | Read aloud | — |
| [Playwright](https://playwright.dev/) | 1.66.0 | Automated tests (not part of the extension) | Apache 2.0 |

Dependabot keeps PDF.js, Playwright and the GitHub Actions up to date, and every update is tested automatically before it's merged. See [NOTICE](../NOTICE) for full credits.

## Contributing

Bug reports, ideas and code are all welcome. Read [CONTRIBUTING.md](../CONTRIBUTING.md#part-2-pressroom-pdf-viewer-extension) to get started, and please follow the [Code of Conduct](../CODE_OF_CONDUCT.md). To report a security problem privately, see [SECURITY.md](../SECURITY.md).

Pressroom PDF Viewer is a [Pixel Peak Tools](https://github.com/KabobSaget) project. It lives in the [pressroom-pdf repository](https://github.com/KabobSaget/pressroom-pdf) alongside its companion, [Pressroom PDF](https://pressroom.pixelpeaktools.com/), which turns images and documents into PDFs.

## License

Pressroom PDF Viewer is licensed under the [Apache License 2.0](../LICENSE). PDF.js and the fonts and decoders it includes keep their own licenses, listed in [NOTICE](../NOTICE).
