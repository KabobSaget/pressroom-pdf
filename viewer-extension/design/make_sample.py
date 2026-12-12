"""Makes site/sample.pdf, the guide shown in the website demo.

Run with:  python3 design/make_sample.py   (needs the reportlab package)
"""
from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import letter, landscape
from reportlab.lib.units import inch
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase.pdfdoc import PDFString

OUT = Path(__file__).resolve().parent.parent / "site" / "sample.pdf"
INK = HexColor("#15171c")
MUTE = HexColor("#555a65")
ACC = HexColor("#d93a17")

body = ParagraphStyle("body", fontName="Helvetica", fontSize=12, leading=17, textColor=INK)

SECTIONS = [
    ("Welcome", [
        "Pressroom PDF Viewer is a free PDF reader for Chrome and Microsoft Edge. It opens PDFs from websites "
        "automatically, and it can open PDFs saved on your computer. Your files are read on your own device. "
        "Nothing is uploaded, and there are no accounts, ads or tracking.",
        "This guide is a normal PDF, so you can try every tool on it. Use the arrows in the toolbar, or press N "
        "for the next page and P for the previous page.",
    ]),
    ("Finding your way around", [
        "The sidebar shows a small picture of every page. Click a page to jump to it. The Bookmarks tab shows the "
        "document's table of contents, when the PDF has one. This guide has bookmarks, so try them now.",
        "Type a page number in the box at the top to go straight to that page. Press Home for the first page and "
        "End for the last page.",
    ]),
    ("Zoom and page layout", [
        "Choose Fit width, Fit page or a percentage from the zoom menu. You can also hold Ctrl and turn the mouse "
        "wheel, or pinch on a touchpad.",
        "The page display menu shows pages one at a time, as a continuous scroll, wrapped in a grid, or side by "
        "side like an open book. The hand tool lets you drag the page instead of selecting text.",
    ]),
    ("Search", [
        "Press Ctrl and F to search the whole document. Every match is highlighted, and the count tells you how "
        "many there are. You can match upper and lower case, whole words only, or accents.",
        "Try searching for the word pressroom. It appears several times in this guide.",
    ]),
    ("Read aloud", [
        "Pressroom can read the document to you with the voices built into your computer. Click the speaker "
        "button, then press play. Reading starts on the current page and turns the pages for you.",
        "Each sentence is highlighted while it is read, so you can follow along. Change the voice and the speed "
        "at any time. To hear only part of a page, select that text first and then press play.",
    ]),
    ("Night reading, printing and more", [
        "Night reading shows pages with light text on a dark background, which is easier on the eyes in a dark "
        "room. Presentation mode shows one page at a time on the full screen.",
        "You can rotate pages, print, save a copy, and see the document's properties, such as its author and page "
        "size. Press the question mark key to see every keyboard shortcut.",
    ]),
]


def header(c, w, h, title, n):
    c.setFillColor(ACC)
    c.rect(0, h - 0.18 * inch, w, 0.18 * inch, stroke=0, fill=1)
    c.setFillColor(MUTE)
    c.setFont("Helvetica", 9)
    c.drawString(0.9 * inch, 0.6 * inch, "Pressroom PDF Viewer guide")
    c.drawRightString(w - 0.9 * inch, 0.6 * inch, f"Page {n}")
    c.setFillColor(INK)
    c.setFont("Helvetica-Bold", 26)
    c.drawString(0.9 * inch, h - 1.3 * inch, title)


def main():
    OUT.parent.mkdir(parents=True, exist_ok=True)
    c = canvas.Canvas(str(OUT), pagesize=letter)
    c.setTitle("Pressroom PDF Viewer guide")
    c.setAuthor("Pixel Peak Tools")
    c.setSubject("How to use Pressroom PDF Viewer")
    c.setKeywords("PDF viewer, read aloud, Chrome extension")
    c.setCreator("Pressroom PDF Viewer sample generator")
    c._doc.Catalog.Lang = PDFString("en-US")
    n = 0
    for i, (title, paras) in enumerate(SECTIONS):
        n += 1
        last = i == len(SECTIONS) - 1
        size = landscape(letter) if last else letter
        c.setPageSize(size)
        w, h = size
        header(c, w, h, title, n)
        key = f"s{i}"
        c.bookmarkPage(key)
        c.addOutlineEntry(title, key, level=0)
        y = h - 1.8 * inch
        for text in paras:
            p = Paragraph(text, body)
            _, ph = p.wrap(w - 1.8 * inch, h)
            p.drawOn(c, 0.9 * inch, y - ph)
            y -= ph + 14
        if i == 0:
            c.bookmarkHorizontal("s0-list", 0, y)
            c.addOutlineEntry("In this guide", "s0-list", level=1)
            c.setFont("Helvetica-Bold", 13)
            c.drawString(0.9 * inch, y - 10, "In this guide")
            y -= 34
            c.setFont("Helvetica", 12)
            for j, (t, _) in enumerate(SECTIONS[1:], start=1):
                c.setFillColor(HexColor("#3b5bdb"))
                c.drawString(1.1 * inch, y, f"{j}. {t}")
                c.linkRect("", f"s{j}", (1.1 * inch, y - 3, 4.5 * inch, y + 12), relative=0, thickness=0)
                y -= 22
            c.setFillColor(INK)
            c.setFont("Helvetica", 11)
            c.drawString(0.9 * inch, y - 16, "Website:")
            c.setFillColor(HexColor("#3b5bdb"))
            url = "https://kabobsaget.github.io/pressroom-pdf-viewer/"
            c.drawString(1.6 * inch, y - 16, url)
            c.linkURL(url, (1.6 * inch, y - 20, 5.6 * inch, y - 4), relative=0, thickness=0)
            c.setFillColor(INK)
        if last:
            c.setFont("Helvetica-Oblique", 11)
            c.setFillColor(MUTE)
            c.drawString(0.9 * inch, 1.2 * inch, "This page is landscape, to show how mixed page sizes look.")
        c.showPage()
    c.save()
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    main()
