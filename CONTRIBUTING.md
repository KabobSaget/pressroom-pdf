# Contributing to Pressroom PDF

Thanks for helping make Pressroom better! This repository holds two apps:

- **Pressroom PDF**, the converter, in [`converter-app/`](converter-app/): a web app that turns images, documents and PDFs into one clean PDF.
- **Pressroom PDF Viewer**, the browser extension, in [`viewer-extension/`](viewer-extension/): a PDF reader for Chrome, Edge and Brave.

Bug reports, files that don't convert or display correctly, ideas, wording fixes and code are all welcome, whatever your experience. Both are [Pixel Peak Tools](https://github.com/KabobSaget) projects. By taking part, you agree to follow our [Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to help

- **Report a bug** in either app: something broken, confusing or hard to use. [Open a bug report](https://github.com/KabobSaget/pressroom-pdf/issues/new?template=bug_report.yml).
- **Report a file that didn't convert correctly** in the converter. [Report a conversion problem](https://github.com/KabobSaget/pressroom-pdf/issues/new?template=converter_problem.yml).
- **Report a PDF that looks wrong** in the viewer, or won't open in it. [Report a display problem](https://github.com/KabobSaget/pressroom-pdf/issues/new?template=viewer_display_problem.yml).
- **Suggest a feature** for either app. [Suggest a feature](https://github.com/KabobSaget/pressroom-pdf/issues/new?template=feature_request.yml).
- **Improve the text:** clearer wording, typo fixes or better explanations in the apps, the websites or the docs.
- **Write code:** fix an open issue or build an agreed feature.

Please search the [existing issues](https://github.com/KabobSaget/pressroom-pdf/issues) first, and add a comment or a 👍 to one that already describes your problem rather than opening a duplicate.

**Found a security problem?** Don't open a public issue. Follow [SECURITY.md](SECURITY.md) to report it privately.

**Never attach private documents.** Issues are public. Share a public link to the file, make a small test file that shows the same problem, or describe it instead.

## How the repository is organized

| Path | What it is |
|---|---|
| `converter-app/` | The converter. Everything here is published as the main website. |
| `viewer-extension/` | The extension, with its own build, tests and website (published at `/viewer/`) |
| `docs/screenshots/converter/` | Pictures used in the main README |
| `docs/brand/` | The logo and document mark, as SVG and PNG |
| `.github/ISSUE_TEMPLATE/`, `pull_request_template.md` | Issue forms and the pull request checklist, shared by both apps |
| `.github/workflows/converter-check.yml` | Quick checks on the converter (`.github/scripts/check_converter.py`) |
| `.github/workflows/viewer-test.yml` | Builds and tests the extension in Chromium |
| `.github/workflows/pages.yml` | Builds and publishes the website: the converter at `/`, the viewer's site at `/viewer/` |
| `.github/workflows/viewer-release.yml` | Publishes extension releases (tags like `viewer-v1.0.1`) |
| `.github/dependabot.yml` | Weekly update checks for both apps |
| `CHANGELOG.md` | Update notes. Add a line for anything people will notice. |

## Making a change

1. **Fork** the repository and create a branch with a short, descriptive name that says which app it's for, such as `converter-fix-docx-borders` or `viewer-add-page-labels`.
2. **Make your change.** Keep each pull request focused on one fix or feature, in one app when possible.
3. **Test it** with that app's checklist below.
4. **Add a line to [CHANGELOG.md](CHANGELOG.md)** if people will notice the change.
5. **Open a pull request** and fill in the template.

Rules for both apps:

- **Keep files on the device.** Neither app uploads documents. Don't add anything that sends file contents, file names, page text, PDF addresses or anything about the user to a server, including analytics or error-reporting services.
- **Pin versions.** Every library uses an exact version, never "latest". Check its license allows use under Apache 2.0, and credit it in [NOTICE](NOTICE) and the README's "Built with" section.
- **Write for everyone.** Use plain, friendly words. Buttons should say what they do, and messages should say what to try next.
- **Keyboard, screen readers, screen sizes.** Every control needs a visible label or an `aria-label` and must work with the keyboard. Check a phone-sized window as well as a desktop, in light and dark themes.

---

## Part 1: Pressroom PDF (converter)

The converter has no build step, no framework and nothing to install. The whole app is one HTML file with its styles and scripts inside, and everything runs in the visitor's browser.

| Path in `converter-app/` | What it is |
|---|---|
| `index.html` | The whole app: page layout, styles, and all conversion, editing, OCR and saving code |
| `contact.html` | The contact page: message form and comments |
| `sw.js` | Service worker that makes the app installable and lets it work offline |
| `manifest.webmanifest`, `icons/`, `favicon.ico` | App name, colors and icons for installing on phones and computers |
| `images/` | Header and page photos, and the screenshots the install prompt shows |
| `fonts/` | Fonts embedded in PDFs so that text stays real and selectable (licenses in `licenses/`) |
| `ocr/` | Text-recognition language packs, loaded only when someone runs OCR |
| `vendor/` | Libraries served from the site instead of a CDN (currently SheetJS, for Excel files) |

The other libraries (pdf-lib, PDF.js, Tesseract.js, JSZip, CFB and fzstd) are loaded from cdnjs or jsDelivr at pinned versions. Their addresses are in the `LIB` list near the top of the main script in `index.html`, in its `<script>` tags, and (for Tesseract.js) in the `TESS` and `TCORE` addresses in the text-recognition section. Dependabot can't update these addresses, so check for new versions by hand.

### Running the converter on your computer

You need [Git](https://git-scm.com/) and [Python 3](https://www.python.org/) (only for its built-in web server).

```sh
git clone https://github.com/KabobSaget/pressroom-pdf.git
cd pressroom-pdf/converter-app
python3 -m http.server 8000
```

Then open **http://localhost:8000** in your browser. Use the local web server rather than double-clicking `index.html`: fonts, language packs and the service worker only load over `http://localhost` or `https://`. The **Viewer** link goes to the viewer's website, which is only there on the live site (or after building it; see Part 2).

The contact form only sends messages from the live site, and comments load only on the live site, so test those parts there after your change is published.

To run the converter's automatic checks: `python3 .github/scripts/check_converter.py` (from the repository folder).

### Things to keep in mind

- **Fonts and data need licenses too.** If you add a font or data file, add its license text to `converter-app/licenses/` and its copyright to NOTICE.
- **Update the offline cache.** If you change `index.html`, `contact.html`, the manifest, icons, images or anything in `vendor/`, increase the version in `const CACHE = 'pressroom-v…'` in `sw.js`, so installed apps pick up the change.
- **Leave `/viewer/` alone in `sw.js`.** The viewer's website shares the domain, and the converter's service worker must not cache it.

### Converter testing checklist

- [ ] `python3 .github/scripts/check_converter.py` passes.
- [ ] The page loads with no red errors in the browser console (press F12, then open the Console tab).
- [ ] Adding a few images and a PDF, reordering them and clicking **Save as PDF** still works.
- [ ] The saved PDF opens in another viewer, and its text can be selected and searched.
- [ ] If you changed a converter, you tried at least one real file of that type, such as `.docx`, `.xlsx`, `.pptx` or `.jam`.
- [ ] If you changed OCR, text editing, stamps or password protection, you tried that feature from start to finish, including opening a protected PDF with its password.
- [ ] If you changed a page, the manifest, icons, images or `vendor/`, you increased `CACHE` in `sw.js`.

---

## Part 2: Pressroom PDF Viewer (extension)

The extension is plain JavaScript modules, HTML and CSS, with no framework and no compile step. Its build only copies files and bundles PDF.js. [viewer-extension/README.md](viewer-extension/README.md) explains its features, permissions and install steps.

| Path in `viewer-extension/` | What it is |
|---|---|
| `src/manifest.json` | The extension's settings: name, version, permissions, icons |
| `src/background.js` | Recognizes PDFs as they load and opens them in the viewer; adds the right-click menu item |
| `src/viewer/viewer.html`, `viewer.css`, `viewer.js` | The viewer: toolbar, sidebar, search, menus, dialogs and keyboard shortcuts |
| `src/viewer/readaloud.js`, `printing.js` | Read aloud (the browser's built-in voices) and printing |
| `src/popup/`, `src/shared/settings.js` | The toolbar window, and settings shared by all parts |
| `src/icons/`, `design/` | Extension icons, their source drawings, and the sample PDF generator |
| `site/` | The viewer's website (published at `/viewer/`); the build adds a live demo to it |
| `scripts/build.mjs`, `scripts/check.mjs` | Build, and quick checks on the built extension |
| `tests/e2e.mjs` | End-to-end tests in Chromium with the extension loaded |

PDF.js comes from the `pdfjs-dist` package. The build copies only the parts the viewer needs into `dist/extension/vendor/pdfjs/`. PDF scripting is deliberately left out, so PDFs can never run JavaScript in this viewer.

### Running the viewer on your computer

You need [Node.js](https://nodejs.org/) 22 or later, and Chrome, Edge or Brave.

```sh
cd pressroom-pdf/viewer-extension
npm install
npm run build
```

Then load `viewer-extension/dist/extension` with **Load unpacked** on `chrome://extensions` (or `edge://extensions` or `brave://extensions`), with Developer mode on. After each change, run `npm run build` again and click the extension's reload button.

### Things to keep in mind

- **No code from the internet.** Browser stores reject extensions that load scripts from other sites, so everything the extension runs must be in the package. `npm run check` tests for this.
- **Ask for as few permissions as possible.** A new permission shows users a new warning. If one is truly needed, explain why in the pull request and in the viewer README's permissions table.
- **Version numbers.** For a release, update `version` in both `viewer-extension/package.json` and `viewer-extension/src/manifest.json` (they must match), then publish a release with the tag `viewer-v<version>`.

### Viewer testing checklist

- [ ] `npm run build` and `npm run check` finish without errors.
- [ ] `npm run test:e2e` passes (run `npx playwright install chromium` once first).
- [ ] The viewer page shows no errors in the browser console.
- [ ] A PDF from a website opens in the viewer, and an ordinary web page is left alone.
- [ ] If you changed a tool, you tried it from start to finish with a real PDF.

---

## Commit messages and pull requests

- Write commit messages in the present tense that say what the change does, and which app it's for, such as "Converter: keep table borders in Word files" or "Viewer: keep the search highlight after rotating".
- Link the issue your pull request fixes, for example `Fixes #12`.
- For anything visual, add before-and-after screenshots to the pull request.

## License

Both apps are licensed under the [Apache License 2.0](LICENSE). By submitting a contribution, you agree that it is licensed under the same terms, as described in section 5 of the license, and that you have the right to submit it. Please don't include code, fonts, images or data copied from sources whose license doesn't allow this.

## Questions

Not sure where to start, or want to discuss an idea before working on it? Open a [feature request](https://github.com/KabobSaget/pressroom-pdf/issues/new?template=feature_request.yml) or use the [contact page](https://pressroom.pixelpeaktools.com/contact.html).
