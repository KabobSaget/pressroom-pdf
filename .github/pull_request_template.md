## Which app does this change?

- [ ] Pressroom PDF (converter, `converter-app/`)
- [ ] Pressroom PDF Viewer (extension, `viewer-extension/`)
- [ ] Repository docs or workflows

## What does this change?

<!-- A short description of what you changed and why. -->

Fixes #<!-- issue number, if there is one -->

## Screenshots

<!-- For anything visual, add before-and-after screenshots. Delete this section if it doesn't apply. -->

## Checklist

- [ ] I read [CONTRIBUTING.md](https://github.com/KabobSaget/pressroom-pdf/blob/main/CONTRIBUTING.md) and followed the testing checklist for the app I changed.
- [ ] The page shows no errors in the browser console.
- [ ] I checked the layout on a phone-sized window and on a desktop, in light and dark themes.
- [ ] Converter: if I changed a page, the manifest, icons or `vendor/`, I increased `CACHE` in `converter-app/sw.js`.
- [ ] Viewer: `npm run build`, `npm run check` and `npm run test:e2e` pass, and there are no new permissions (or I explained why each one is needed).
- [ ] Nothing in this change sends a user's files, their contents, a PDF's address or anything about the user to a server.
- [ ] If I added a library, font or data file, I pinned its version and credited it in NOTICE (and added its license text if it isn't Apache 2.0).
- [ ] I added a line to `CHANGELOG.md` if people will notice the change.
- [ ] No private documents are attached to this pull request.
- [ ] I agree that my contribution is licensed under the [Apache License 2.0](https://github.com/KabobSaget/pressroom-pdf/blob/main/LICENSE).
