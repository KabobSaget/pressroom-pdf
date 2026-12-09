# Contributing to Pressroom PDF

Thanks for helping make Pressroom PDF better! Bug reports, conversion problems, ideas, wording fixes and code are all welcome, whatever your experience.

Pressroom PDF is a [Pixel Peak Tools](https://github.com/KabobSaget) project. By taking part, you agree to follow our [Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to help

- **Report a bug:** something broken, confusing or hard to use. [Open a bug report](https://github.com/KabobSaget/pressroom-pdf/issues/new?template=bug_report.yml).
- **Report a file that didn't convert correctly:** missing text, wrong fonts, broken layout or an error. [Report a conversion problem](https://github.com/KabobSaget/pressroom-pdf/issues/new?template=conversion_problem.yml).
- **Suggest a feature:** a new file type, tool or setting. [Suggest a feature](https://github.com/KabobSaget/pressroom-pdf/issues/new?template=feature_request.yml).
- **Improve the text:** clearer wording, typo fixes or better explanations in the app or the docs.
- **Write code:** fix an open issue or build an agreed feature.

Please search the [existing issues](https://github.com/KabobSaget/pressroom-pdf/issues) first, and add a comment or a 👍 to one that already describes your problem rather than opening a duplicate.

**Found a security problem?** Don't open a public issue. Follow [SECURITY.md](SECURITY.md) to report it privately.

**Never attach private documents.** Issues are public. If a file didn't convert correctly, make a small test file that shows the same problem, or describe it instead.

## How the project is put together

Pressroom PDF has no build step, no framework and nothing to install. The whole app is one HTML file with its styles and scripts inside, and everything runs in the visitor's browser.

| Path | What it is |
|---|---|
| `index.html` | The whole app: page layout, styles, and all conversion, editing, OCR and saving code |
| `contact.html` | The contact page: message form and comments |
| `sw.js` | Service worker that makes the app installable and lets it work offline |
| `manifest.webmanifest`, `icons/`, `favicon.ico` | App name, colors and icons for installing on phones and computers |
| `fonts/` | Fonts embedded in PDFs so that text stays real and selectable (see [licenses/](licenses/)) |
| `ocr/` | Text-recognition language packs, loaded only when someone runs OCR |
| `vendor/` | Libraries served from this site instead of a CDN (currently SheetJS, for Excel files) |
| `licenses/`, `LICENSE`, `NOTICE` | The project license and the licenses of bundled fonts, data and libraries |
| `docs/screenshots/` | Images used in the README |
| `CNAME` | The custom domain for GitHub Pages; please don't change it |

The other libraries (pdf-lib, PDF.js, Tesseract.js, JSZip, CFB and fzstd) are loaded from cdnjs or jsDelivr at pinned versions. Their addresses are in the `LIB` list near the top of the main script in `index.html`.

## Running Pressroom PDF on your computer

You need [Git](https://git-scm.com/) and [Python 3](https://www.python.org/) (only for its built-in web server).

```sh
git clone https://github.com/KabobSaget/pressroom-pdf.git
cd pressroom-pdf
python3 -m http.server 8000
```

Then open **http://localhost:8000** in your browser. Use the local web server rather than double-clicking `index.html`: fonts, language packs and the service worker only load over `http://localhost` or `https://`.

The contact form only sends messages from the live site, and comments load only on the live site, so test those parts there after your change is published.

## Making a change

1. **Fork** the repository and create a branch with a short, descriptive name, such as `fix-docx-table-borders` or `add-tiff-support`.
2. **Make your change.** Keep each pull request focused on one fix or feature.
3. **Test it** with the checklist below.
4. **Open a pull request** and fill in the template.

### Other things to keep in mind

- **Keep files on the device.** Pressroom PDF never uploads a user's files. Don't add anything that sends file contents, file names or page text to a server, including analytics or error-reporting services.
- **Pin library versions.** If you add or update a library, use an exact version number in its address, never "latest". Check its license allows use under Apache 2.0, and add it to [NOTICE](NOTICE) and the README's "Built with" section.
- **Fonts and data need licenses too.** If you add a font or data file, add its license text to `licenses/` and its copyright to NOTICE.
- **Update the offline cache.** If you change `index.html`, `contact.html`, the manifest, icons or anything in `vendor/`, increase the version in `const CACHE = 'pressroom-v…'` in `sw.js`, so installed apps pick up the change.
- **Write for everyone.** Use plain, friendly words in the app. Buttons should say what they do, and error messages should say what to try next.
- **Mind the screen size.** Check your change on a phone-sized window as well as a desktop, and in both the light and dark themes.

## Testing checklist

Before opening a pull request, check that:

- [ ] The page loads with no red errors in the browser console (press F12, then open the Console tab).
- [ ] Adding a few images and a PDF, reordering them and clicking **Save as PDF** still works.
- [ ] The saved PDF opens in another viewer (such as your browser's own PDF viewer), and its text can be selected and searched.
- [ ] If you changed a converter, you tried at least one real file of that type, such as `.docx`, `.xlsx`, `.pptx` or `.jam`.
- [ ] If you changed OCR, text editing, stamps or password protection, you tried that feature from start to finish, including opening a protected PDF with its password.
- [ ] The layout works on a phone-sized window and on a desktop, in light and dark themes.
- [ ] If you changed a page, the manifest, icons or `vendor/`, you increased `CACHE` in `sw.js`.

## Commit messages and pull requests

- Write commit messages in the present tense that say what the change does, such as "Keep table borders when converting Word files".
- Link the issue your pull request fixes, for example `Fixes #12`.
- For anything visual, add before-and-after screenshots to the pull request.

## License

Pressroom PDF is licensed under the [Apache License 2.0](LICENSE). By submitting a contribution, you agree that it is licensed under the same terms, as described in section 5 of the license, and that you have the right to submit it. Please don't include code, fonts, images or data copied from sources whose license doesn't allow this.

## Questions

Not sure where to start, or want to discuss an idea before working on it? Open a [feature request](https://github.com/KabobSaget/pressroom-pdf/issues/new?template=feature_request.yml) or use the [contact page](https://pressroom.pixelpeaktools.com/contact.html).
