# Contributing to Pressroom PDF Viewer

Thanks for helping make Pressroom PDF Viewer better! Bug reports, PDFs that don't display correctly, ideas, wording fixes and code are all welcome, whatever your experience.

Pressroom PDF Viewer is a [Pixel Peak Tools](https://github.com/KabobSaget) project. By taking part, you agree to follow our [Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to help

- **Report a bug:** something broken, confusing or hard to use. [Open a bug report](https://github.com/KabobSaget/pressroom-pdf-viewer/issues/new?template=bug_report.yml).
- **Report a PDF that looks wrong:** missing text, wrong fonts, blank pages, or a PDF that won't open. [Report a display problem](https://github.com/KabobSaget/pressroom-pdf-viewer/issues/new?template=display_problem.yml).
- **Suggest a feature:** a new tool or setting. [Suggest a feature](https://github.com/KabobSaget/pressroom-pdf-viewer/issues/new?template=feature_request.yml).
- **Improve the text:** clearer wording, typo fixes or better explanations in the viewer, the website or the docs.
- **Write code:** fix an open issue or build an agreed feature.

Please search the [existing issues](https://github.com/KabobSaget/pressroom-pdf-viewer/issues) first, and add a comment or a 👍 to one that already describes your problem rather than opening a duplicate.

**Found a security problem?** Don't open a public issue. Follow [SECURITY.md](SECURITY.md) to report it privately.

**Never attach private documents.** Issues are public. If a PDF doesn't display correctly, share a public link to it, or make a test file that shows the same problem.

## How the project is put together

The extension is plain JavaScript modules, HTML and CSS, with no framework and no compile step. The build only copies files and bundles PDF.js.

| Path | What it is |
|---|---|
| `src/manifest.json` | The extension's settings: name, version, permissions, icons |
| `src/background.js` | Recognizes PDFs as they load and opens them in the viewer; adds the right-click menu item |
| `src/viewer/viewer.html`, `viewer.css`, `viewer.js` | The viewer: toolbar, sidebar, search, menus, dialogs and keyboard shortcuts |
| `src/viewer/readaloud.js` | Read aloud, using the browser's built-in voices |
| `src/viewer/printing.js` | Printing |
| `src/popup/` | The window that opens from the toolbar button |
| `src/shared/settings.js` | Settings shared by all the parts above |
| `src/icons/` | Extension icons (the source drawings are in `design/`) |
| `site/` | The GitHub Pages website; the build adds a live demo of the viewer to it |
| `scripts/build.mjs` | Builds `dist/extension`, the zip file and the website |
| `scripts/check.mjs` | Quick checks on the built extension |
| `tests/e2e.mjs` | End-to-end tests in Chromium with the extension loaded |
| `.github/` | Issue forms, the pull request template, Dependabot and the workflows |

PDF.js comes from the `pdfjs-dist` package. The build copies only the parts the viewer needs into `dist/extension/vendor/pdfjs/`. PDF scripting is deliberately left out, so PDFs can never run JavaScript in this viewer.

## Running it on your computer

You need [Git](https://git-scm.com/), [Node.js](https://nodejs.org/) 22 or later, and Chrome or Edge.

```sh
git clone https://github.com/KabobSaget/pressroom-pdf-viewer.git
cd pressroom-pdf-viewer
npm install
npm run build
```

Then load `dist/extension` with **Load unpacked** on `chrome://extensions` (Developer mode on). After each change, run `npm run build` again and click the extension's reload button.

You can also try the viewer as a normal web page, without installing it:

```sh
npm run build
npx http-server dist/site -p 8080      # or: python3 -m http.server 8080 --directory dist/site
```

Then open http://localhost:8080/app/viewer/viewer.html?file=../../sample.pdf. (In this mode the parts that need the extension, such as opening PDFs from websites automatically, are switched off.)

## Making a change

1. **Fork** the repository and create a branch with a short, descriptive name, such as `fix-outline-scroll` or `add-page-labels`.
2. **Make your change.** Keep each pull request focused on one fix or feature.
3. **Test it** with the checklist below.
4. **Open a pull request** and fill in the template.

### Other things to keep in mind

- **Keep files on the device.** Never add anything that sends a PDF, its text, its address or anything about the user to a server, including analytics or error-reporting services.
- **No code from the internet.** Browser stores reject extensions that load scripts from other sites, so everything the extension runs must be in the package. `npm run check` tests for this.
- **Ask for as few permissions as possible.** A new permission shows users a new warning. If one is truly needed, explain why in the pull request and in the README's permissions table.
- **Pin versions.** Dependencies in `package.json` use exact versions. Dependabot proposes updates, and the tests check them.
- **Version numbers.** For a release, update `version` in both `package.json` and `src/manifest.json` (they must match).
- **Write for everyone.** Use plain, friendly words. Buttons should say what they do, and messages should say what to try next.
- **Keyboard and screen readers.** Every control needs a visible label or an `aria-label`, and must work with the keyboard.
- **Check both themes** and a narrow window, as well as a wide one.

## Testing checklist

Before opening a pull request, check that:

- [ ] `npm run build` and `npm run check` finish without errors.
- [ ] `npm run test:e2e` passes (run `npx playwright install chromium` once first).
- [ ] The viewer page shows no errors in the browser console (right-click the page, choose **Inspect**, then open **Console**).
- [ ] A PDF from a website opens in the viewer, and an ordinary web page is left alone.
- [ ] If you changed a tool, you tried it from start to finish with a real PDF.
- [ ] The layout works in light and dark themes, and in a narrow window.

## Commit messages and pull requests

- Write commit messages in the present tense that say what the change does, such as "Keep the search highlight after rotating".
- Link the issue your pull request fixes, for example `Fixes #12`.
- For anything visual, add before-and-after screenshots to the pull request.

## License

Pressroom PDF Viewer is licensed under the [Apache License 2.0](LICENSE). By submitting a contribution, you agree that it is licensed under the same terms, as described in section 5 of the license, and that you have the right to submit it. Please don't include code, fonts, images or other material copied from sources whose license doesn't allow this.

## Questions

Not sure where to start, or want to discuss an idea before working on it? Open a [feature request](https://github.com/KabobSaget/pressroom-pdf-viewer/issues/new?template=feature_request.yml).
