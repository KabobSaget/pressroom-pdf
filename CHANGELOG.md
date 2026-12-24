# Update notes

Changes to Pressroom PDF (the converter) and Pressroom PDF Viewer (the browser extension). Newest first.

## December 23, 2026: Light table theme, dark theme switch and Share (both apps)

### Pressroom PDF (converter)
- **New look: Light table.** A solid ink-blue header, a pale blue desk and a white settings panel. Ink blue replaces magenta as the action color. The grid lines behind your pages are gone; the crop marks around each page stay.
- **Dark theme to match.** A deeper blue header, a navy desk and brighter blue buttons.
- **New: Dark / Light button** in the header of every page. Pressroom follows your device's setting until you press it, then remembers your choice in this browser. The choice carries over to the Contact and Viewer pages.
- **New: Share.** The **Share** button in the header and **Share PDF** under **Save as PDF** open one window with two parts:
  - **Your PDF:** download it as a PDF or as images, print it, send it to another app (on devices that support it), or start an email in your email app, Gmail or Outlook.com. The email buttons download the PDF and open a new message; you attach the file yourself, because a website can't attach it for you.
  - **This website:** copy the link to Pressroom, or share it by email, WhatsApp, Facebook, X, LinkedIn or Reddit. These never include your pages.
  - Nothing is uploaded. The PDF is made on your device, and Share uses the same page selection, stamps and password settings as **Save as PDF**.
- **New typeface.** Schibsted Grotesk replaces Archivo. It loads from the site itself and works offline. The license is in `licenses/OFL-1.1-SchibstedGrotesk.txt`, and NOTICE is updated.
- **Comments** on the Contact page switch between light and dark along with the page.
- **Screenshots** in the README and the install information were retaken for the new look.
- The offline cache was renewed (version 9), so installed copies pick up the change.

### Pressroom PDF Viewer (website)
- The Viewer's website and its privacy page use the same Light table look, typeface and **Dark / Light** button. The extension itself is unchanged.

## December 22, 2026: blue-grey desk, matching pages and self-hosted font (both apps)

### Pressroom PDF (converter)
- **Desk color.** The cutting mat is now dark blue-grey instead of green, close to the earlier graphite desk. The grid and crop marks stay. Dark mode uses a deeper, near-navy mat, and its panels and page background are a cooler grey to match.
- **Contact page** now matches the app: paper header without the photo, Archivo headings, magenta **Send message** button, squarer corners.
- **Self-hosted font.** Archivo now loads from the site itself (`fonts/archivo.woff`, 113 KB, Latin characters) instead of Google Fonts. Pages no longer contact Google's servers, and the font works offline. The offline cache was renewed (version 8). The font's license is in `licenses/OFL-1.1-Archivo.txt`, and NOTICE is updated.
- **Screenshots.** The README screenshots and the install screenshots (`images/screenshot-*.webp`) were retaken for the new look.

### Pressroom PDF Viewer (website)
- The Viewer's website at /viewer/ now matches the converter: Archivo with wide headings, magenta buttons, and the viewer screenshot laid on the blue-grey cutting mat with crop marks. Feature boxes are now plain rows, and the headline is a single color.
- The site uses the same self-hosted Archivo file, so it makes no outside font requests.
- The extension itself is unchanged.

## December 22, 2026: new look, a paste-up table (converter)

### Pressroom PDF (converter)
- **New look.** The page now looks like a print shop's paste-up table. Your pages sit on a cutting mat with a faint grid, and thin crop marks frame each page.
- **New colors.** Process magenta is now the action color (**Add files**, **Save as PDF**) and process cyan marks selected pages. The orange and blue accents are gone, and the logo mark next to the name is drawn in the text color.
- **New typeface.** Archivo replaces Hanken Grotesk. Headings use its wide style and body text its normal width. Page counts use evenly spaced numbers so they don't shift as they change.
- **Simpler header.** The desk photo and the three "No sign-up / Secure / Privacy first" boxes are replaced by one plain sentence, so the pages and the **Add files** button start higher on the screen. This matters most on phones, where you no longer scroll past the boxes to start.
- **Empty desk.** After **Clear all**, the mat shows a blank sheet with crop marks and a registration target, the cross-in-a-circle printers line pages up with. The **Add more files** tile uses the same target.
- **Quick start** jobs are now plain rows on the mat instead of boxes, in three columns on wide screens and one column on phones.
- **"Everyday paperwork" section** is text only. The laptop photo was removed; it also showed as an empty grey box on phones.
- **Phones and narrow tablets:** **Save as PDF** now stays pinned to the bottom of the screen, so you don't scroll past every setting to save.
- **Accessibility:** text and buttons meet WCAG AA contrast in light and dark mode, keyboard focus shows a white outline on the mat, and the reduced-motion setting is still respected.
- The offline cache was renewed (version 7), so installed copies pick up the new font.
- No features, buttons or settings changed. Only the page's styles and the header, empty-desk and "Everyday paperwork" markup were edited.

## December 17, 2026: new logo, icons and photos (converter)

### Pressroom PDF (converter)
- **New logo.** The blue document mark now sits next to the name at the top of the app and the contact page. The name is now a single color, as in the new logo.
- **New app icons.** The browser tab icon, the home-screen and install icons (including the "maskable" ones Android crops into shapes) and the Apple touch icon all use the new mark. The smallest tab icons use a slightly bolder version so they stay sharp.
- **Photos.** The app header shows a desk photo that fades into the background, with a square crop on phones and a lighter treatment on tablets so the text stays easy to read. The contact page has its own desk photo.
- **New section: "Everyday paperwork, done on your own device."** It sits below Quick start, with a photo and a link to Pressroom PDF Viewer.
- **Matching icons.** Quick start, the page buttons and the Secure card use the new icon set in the brand blue. **Edit text** now shows a "T" so it no longer looks like **Sign**, which uses the pen. Main buttons such as **Save as PDF** keep their orange color.
- **New sharing picture.** Links to Pressroom shared on social media and in chat apps now show a desk photo with the logo and the tagline. It's a JPG (82 KB, down from 136 KB). A thin white strip along the left edge of the original photo was trimmed off.
- **Fixed:** the two screenshots listed in the app's install information pointed to files that aren't on the website, so they never loaded. They now point to new, smaller copies in `images/`.
- **Screenshots** in the README were retaken for the new look (desktop, tablet and phone).
- The offline cache was renewed (version 6), so installed copies pick up the new pictures.

### Repository
- `docs/brand/` holds the logo for light and dark backgrounds and the document mark, as SVG and PNG. The README now opens with the logo, which switches to match GitHub's light or dark theme.
- The site check now also looks for missing files in `images/`, pictures used from CSS, and the install screenshots, which would have caught the problem above.
- README, CONTRIBUTING and NOTICE updated for the new folders and artwork.

## December 12, 2026: Sign PDF and faster text recognition (converter)

### Pressroom PDF (converter)
- **New: Sign a PDF.** Use the new pen button on any page, or the **Sign a PDF** tile under Quick start:
  - Make your signature by drawing it with a mouse, finger or pen, by typing your name (Classic, Formal or Modern style), or by uploading a photo or scan of it. For photos, Pressroom removes the paper background and keeps only the ink.
  - Choose black or blue ink.
  - Drag the signature anywhere on the page and resize it from its corner handle. You can also move it with the arrow keys.
  - Add today's date, and change its wording if you like.
  - **Also put on every page** adds the same signature or date to every page in one step, for initials, for example.
  - Signatures stay upright and in place on rotated and cropped pages. Pages show a **Signed** label, and Ctrl+Z undoes signing.
  - **Remember my signature on this device** is optional and off by default. A remembered signature stays in your browser only and is never uploaded, and **Delete saved signature** removes it.
  - These are pictures of a signature, like a signed paper that was scanned. They are not certificate-based digital signatures.
- **Updated: text recognition (OCR).** Tesseract.js 5.1.1 → 7.0.0. On browsers that support it, the new engine runs about 15–35% faster (the project's estimate), and versions 6.0 and 7.0 also fixed memory leaks that could crash long OCR jobs. Tested with English and Russian scans, which were recognized word for word.
- The offline cache was renewed (version 5), so installed copies pick up these changes.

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
