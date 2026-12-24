"""Writes the PDF fixtures for the browser suite. Run from this directory:

    python3 make-fixtures.py

Needs reportlab (for the image-only page) and pypdf (for the encrypted copy).
"""

import io
import zlib

from pypdf import PdfReader, PdfWriter
from reportlab.lib.pagesizes import A5
from reportlab.pdfgen import canvas

WIDTH, HEIGHT = 420, 595

# Page 1 holds the heading and two of the four "garlic"s; page 2 one; page 3 one
# and a link back to page 1.
PAGES = [
    [
        ("H1", 24, "Introduction"),
        ("P", 12, "Plant garlic in autumn, a hand apart."),
        ("P", 12, "Wild garlic likes shade."),
    ],
    [("H2", 18, "Beds"), ("P", 12, "Rotate the garlic bed each year.")],
    [("H2", 18, "Harvest"), ("P", 12, "Lift garlic when the leaves yellow."), ("P", 12, "Back to the start")],
]


def escape(text: str) -> str:
    return text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def tagged() -> bytes:
    """A tagged three-page PDF, written by hand so its structure tree is exact."""
    objects: list[bytes] = []

    def add(body: bytes) -> int:
        objects.append(body)
        return len(objects)

    catalog = add(b"")
    pages = add(b"")
    font = add(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>")
    struct_root = add(b"")
    parent_tree = add(b"")
    document = add(b"")
    info = add(b"<< /Title (Fixture report) >>")

    page_ids: list[int] = []
    elements: list[int] = []
    parents: list[list[int]] = []
    link_page_one_annot = None
    for index, lines in enumerate(PAGES):
        page_id = add(b"")
        page_ids.append(page_id)
        stream = []
        page_elements = []
        y = HEIGHT - 72
        for mcid, (role, size, text) in enumerate(lines):
            stream.append(
                f"/{role} <</MCID {mcid}>> BDC BT /F1 {size} Tf 48 {y} Td ({escape(text)}) Tj ET EMC".encode()
            )
            element = add(b"")
            page_elements.append(element)
            elements.append(element)
            objects[element - 1] = (
                f"<< /Type /StructElem /S /{role} /P {document} 0 R /Pg {page_id} 0 R /K {mcid} >>".encode()
            )
            y -= size + 18
        content = zlib.compress(b"\n".join(stream))
        contents = add(b"<< /Length %d /Filter /FlateDecode >>\nstream\n" % len(content) + content + b"\nendstream")
        annots = b""
        if index == 2:
            link_page_one_annot = add(
                f"<< /Type /Annot /Subtype /Link /Rect [48 {y + 18} 200 {y + 36}] /Border [0 0 0] "
                f"/Dest [{page_ids[0]} 0 R /XYZ 0 {HEIGHT} null] >>".encode()
            )
            annots = f" /Annots [{link_page_one_annot} 0 R]".encode()
        objects[page_id - 1] = (
            f"<< /Type /Page /Parent {pages} 0 R /MediaBox [0 0 {WIDTH} {HEIGHT}] "
            f"/Resources << /Font << /F1 {font} 0 R >> >> /Contents {contents} 0 R "
            f"/StructParents {index}".encode()
            + annots
            + b" >>"
        )
        parents.append(page_elements)

    outline = add(b"")
    entries = [add(b"") for _ in PAGES]
    titles = ["Introduction", "Beds", "Harvest"]
    for i, entry in enumerate(entries):
        prev = f" /Prev {entries[i - 1]} 0 R" if i > 0 else ""
        nxt = f" /Next {entries[i + 1]} 0 R" if i < len(entries) - 1 else ""
        objects[entry - 1] = (
            f"<< /Title ({titles[i]}) /Parent {outline} 0 R /Dest [{page_ids[i]} 0 R /XYZ 0 {HEIGHT} null]{prev}{nxt} >>".encode()
        )
    objects[outline - 1] = (
        f"<< /Type /Outlines /First {entries[0]} 0 R /Last {entries[-1]} 0 R /Count {len(entries)} >>".encode()
    )

    kids = " ".join(f"{p} 0 R" for p in page_ids)
    objects[pages - 1] = f"<< /Type /Pages /Kids [{kids}] /Count {len(page_ids)} >>".encode()
    nums = " ".join(f"{i} [{' '.join(f'{e} 0 R' for e in els)}]" for i, els in enumerate(parents))
    objects[parent_tree - 1] = f"<< /Nums [{nums}] >>".encode()
    objects[document - 1] = (
        f"<< /Type /StructElem /S /Document /P {struct_root} 0 R /K [{' '.join(f'{e} 0 R' for e in elements)}] >>".encode()
    )
    objects[struct_root - 1] = (
        f"<< /Type /StructTreeRoot /K {document} 0 R /ParentTree {parent_tree} 0 R /ParentTreeNextKey {len(PAGES)} >>".encode()
    )
    objects[catalog - 1] = (
        f"<< /Type /Catalog /Pages {pages} 0 R /StructTreeRoot {struct_root} 0 R /MarkInfo << /Marked true >> "
        f"/Outlines {outline} 0 R /Lang (en) >>".encode()
    )

    out = io.BytesIO()
    out.write(b"%PDF-1.7\n%\xe2\xe3\xcf\xd3\n")
    offsets = []
    for number, body in enumerate(objects, start=1):
        offsets.append(out.tell())
        out.write(b"%d 0 obj\n" % number + body + b"\nendobj\n")
    xref = out.tell()
    out.write(b"xref\n0 %d\n0000000000 65535 f \n" % (len(objects) + 1))
    for offset in offsets:
        out.write(b"%010d 00000 n \n" % offset)
    out.write(
        f"trailer\n<< /Size {len(objects) + 1} /Root {catalog} 0 R /Info {info} 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode()
    )
    return out.getvalue()


def image_only() -> bytes:
    """A page with a drawing and no text, as a scan would be."""
    out = io.BytesIO()
    page = canvas.Canvas(out, pagesize=A5)
    page.setTitle("Scanned plan")
    page.setFillColorRGB(0.4, 0.6, 0.3)
    page.rect(60, 300, 300, 200, fill=1, stroke=0)
    page.showPage()
    page.save()
    return out.getvalue()


def encrypted(source: bytes) -> bytes:
    writer = PdfWriter(clone_from=PdfReader(io.BytesIO(source)))
    writer.encrypt(user_password="basil", owner_password="basil-owner", algorithm="AES-128")
    out = io.BytesIO()
    writer.write(out)
    return out.getvalue()


if __name__ == "__main__":
    report = tagged()
    with open("report.pdf", "wb") as f:
        f.write(report)
    with open("scan.pdf", "wb") as f:
        f.write(image_only())
    with open("locked.pdf", "wb") as f:
        f.write(encrypted(report))
