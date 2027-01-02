from pathlib import Path

import fitz
import pytest

import app.services.rag.extraction as extraction
from app.config import settings
from app.services.rag.chunking import chunk_pages
from app.services.rag.extraction import OCR_WARNING, ExtractedPage, extract_pages, find_unit

RESOURCE_BOOK = (
    "knowledge/sources/Grade 12- Chemistry Resource Book- "
    "General & Inorganic Chemistry (Unit 1, 2, 3 & 6)- English.pdf"
)
SCANNED_BOOK = (
    "knowledge/sources/Grade 13- Chemistry Resource Book- "
    "Physical Chemistry- Part II (Unit 11, 12 & 13)- English.pdf"
)


def test_extract_pages_detects_unit_and_section():
    pages = extract_pages(RESOURCE_BOOK, start_page=20, end_page=20)
    assert len(pages) == 1
    assert pages[0].unit == "1"
    assert pages[0].section == "Atomic number, isotopes and mass number"
    assert pages[0].page_number == 20


def test_chunk_pages_splits_long_text_with_overlap():
    long_text = " ".join(f"word{i}" for i in range(1200))
    page = ExtractedPage(page_number=1, unit="1", section="Test", text=long_text)
    chunks = chunk_pages([page])

    assert len(chunks) > 1
    for chunk in chunks:
        assert chunk.unit == "1"
        assert chunk.section == "Test"
        assert chunk.page_number == 1


def test_chunk_pages_skips_empty_pages():
    page = ExtractedPage(page_number=1, unit=None, section=None, text="   ")
    assert chunk_pages([page]) == []


@pytest.mark.parametrize(
    ("header", "unit"),
    [
        ("G. C. E. (A/L) CHEMISTRY: Unit 1", "1"),
        ("G.C.E. (A/L) CHEMISTRY : UNIT 12 | Chemical Equilibrium", "12"),
        ("G. C. E. (A/L) CHEMISTRY - UNIT 14", "14"),
        ("G.C.E. (A/L) CHEMISTRY: UNIT 08", "8"),
    ],
)
def test_every_book_header_style_gives_the_unit(header: str, unit: str):
    assert find_unit(header) == unit


@pytest.mark.parametrize(
    "text",
    ["Chemical kinetics studies the rate of reactions.", "Organic Chemistry\nUnit 07\nUnit 08"],
)
def test_text_without_a_header_has_no_unit(text: str):
    assert find_unit(text) is None


def _two_page_pdf(tmp_path: Path) -> str:
    doc = fitz.open()
    doc.new_page().insert_text((72, 72), "G. C. E. (A/L) CHEMISTRY - UNIT 11 Rate of reaction")
    doc.new_page()  # a scanned page looks like this: no text layer
    path = tmp_path / "book.pdf"
    doc.save(path)
    return str(path)


def test_a_page_without_text_is_read_by_ocr_when_tesseract_is_given(tmp_path, monkeypatch):
    monkeypatch.setattr(extraction, "ocr_page_text", lambda page, tessdata: "CHEMISTRY : UNIT 12 Kc")
    pages = extract_pages(_two_page_pdf(tmp_path), tessdata="tessdata")

    assert [(p.unit, p.ocr) for p in pages] == [("11", False), ("12", True)]
    assert pages[1].warnings == [OCR_WARNING]
    assert [c.ocr for c in chunk_pages(pages)] == [False, True]


def test_without_tesseract_a_scanned_page_stays_empty(tmp_path, monkeypatch):
    monkeypatch.setattr(
        extraction, "ocr_page_text", lambda page, tessdata: pytest.fail("OCR was not asked for")
    )
    pages = extract_pages(_two_page_pdf(tmp_path))

    assert (pages[1].text.strip(), pages[1].ocr) == ("", False)
    assert "page has no extractable text (possibly image-only)" in pages[1].warnings


@pytest.mark.skipif(
    not settings.tessdata_prefix or not Path(SCANNED_BOOK).is_file(),
    reason="needs Tesseract (TESSDATA_PREFIX) and the scanned Units 11-13 book",
)
def test_real_ocr_reads_a_scanned_unit_12_page():
    page = extract_pages(SCANNED_BOOK, start_page=131, end_page=131, tessdata=settings.tessdata_prefix)[0]
    assert (page.unit, page.ocr) == ("12", True)
    assert "conjugate" in page.text.lower()
