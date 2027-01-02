import hashlib
import re
from dataclasses import dataclass, field

import fitz  # PyMuPDF

# Page headers across the NIE books: "CHEMISTRY: Unit 3", "CHEMISTRY : UNIT 12",
# "CHEMISTRY - UNIT 14". The ":" or "-" is required: a cover page's "Chemistry / Unit 08" is no header.
UNIT_HEADER_RE = re.compile(r"CHEMISTRY\s*[:\-–]\s*UNIT\s*0*(\d+)", re.IGNORECASE)

# 300 dpi is what Tesseract reads printed text best at.
OCR_DPI = 300
OCR_LANGUAGE = "eng"
OCR_WARNING = "text read by OCR from a scanned image; formulas and numbers may be wrong"

# Matches numbered section headings like "1.1.5 Atomic number, isotopes..."
SECTION_HEADER_RE = re.compile(r"^(\d+\.\d+(?:\.\d+)?)\s+(.+)$", re.MULTILINE)

# Private-use-area codepoints: PDFs sometimes embed symbol fonts (for
# formulas/equations) that PyMuPDF decodes into these. They render as boxes
# in normal text, so pages containing them get flagged for manual review.
PRIVATE_USE_RE = re.compile(r"[-]")


@dataclass
class ExtractedPage:
    page_number: int  # 1-indexed PDF page index
    unit: str | None
    section: str | None
    text: str
    warnings: list[str] = field(default_factory=list)
    ocr: bool = False  # True when the text came from OCR, not the PDF's own text layer


def compute_checksum(file_path: str) -> str:
    sha256 = hashlib.sha256()
    with open(file_path, "rb") as f:
        for chunk in iter(lambda: f.read(8192), b""):
            sha256.update(chunk)
    return sha256.hexdigest()


def find_unit(text: str) -> str | None:
    match = UNIT_HEADER_RE.search(text)
    return match.group(1) if match else None


def ocr_page_text(page: fitz.Page, tessdata: str) -> str:
    """Read a scanned page with Tesseract, through PyMuPDF's built-in OCR."""
    textpage = page.get_textpage_ocr(language=OCR_LANGUAGE, dpi=OCR_DPI, full=True, tessdata=tessdata)
    return page.get_text(textpage=textpage)


def extract_pages(
    file_path: str,
    start_page: int = 1,
    end_page: int | None = None,
    tessdata: str | None = None,
) -> list[ExtractedPage]:
    """Extract text per page, tracking the current unit/section as we go.

    Unit and section headers persist across pages until a new one is found,
    since a section can span multiple PDF pages. With `tessdata` (Tesseract's
    language folder), a page with no text layer is read by OCR instead.
    """
    doc = fitz.open(file_path)
    total_pages = doc.page_count
    end_page = min(end_page or total_pages, total_pages)

    pages: list[ExtractedPage] = []
    current_unit: str | None = None
    current_section: str | None = None

    for i in range(start_page - 1, end_page):
        page = doc[i]
        text = page.get_text()
        warnings: list[str] = []
        ocr = False

        if not text.strip() and tessdata:
            text = ocr_page_text(page, tessdata)
            ocr = bool(text.strip())
            if ocr:
                warnings.append(OCR_WARNING)

        current_unit = find_unit(text) or current_unit

        section_matches = list(SECTION_HEADER_RE.finditer(text))
        if section_matches:
            current_section = section_matches[-1].group(2).strip()

        if PRIVATE_USE_RE.search(text):
            warnings.append(
                "page contains embedded symbol-font characters "
                "(likely equations/formulas) that may not extract correctly"
            )

        if not text.strip():
            warnings.append("page has no extractable text (possibly image-only)")

        pages.append(
            ExtractedPage(
                page_number=i + 1,
                unit=current_unit,
                section=current_section,
                text=text,
                warnings=warnings,
                ocr=ocr,
            )
        )

    doc.close()
    return pages
