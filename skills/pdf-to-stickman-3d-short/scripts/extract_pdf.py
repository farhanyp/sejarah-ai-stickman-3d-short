#!/usr/bin/env python3
"""Extract structured text and page breakdown from a PDF script/document."""
import json
import shutil
import subprocess
import sys
from pathlib import Path


def extract_with_pdftotext(pdf_path: Path) -> list[str] | None:
    if not shutil.which("pdftotext"):
        return None
    res = subprocess.run(
        ["pdftotext", "-layout", str(pdf_path), "-"],
        capture_output=True,
        text=True,
        check=False,
    )
    if res.returncode != 0:
        return None
    raw_pages = res.stdout.split("\x0c")
    return [p.strip() for p in raw_pages if p.strip()]


def extract_with_pypdf(pdf_path: Path) -> list[str]:
    try:
        from pypdf import PdfReader
    except ImportError:
        subprocess.run([sys.executable, "-m", "pip", "install", "-q", "pypdf"], check=True)
        from pypdf import PdfReader

    reader = PdfReader(str(pdf_path))
    pages = []
    for page in reader.pages:
        txt = (page.extract_text() or "").strip()
        pages.append(txt)
    return pages


def main():
    if len(sys.argv) < 2:
        print("Usage: extract_pdf.py <input.pdf> [out.json]", file=sys.stderr)
        sys.exit(1)

    pdf_path = Path(sys.argv[1]).expanduser().resolve()
    if not pdf_path.exists():
        print(f"Error: PDF not found: {pdf_path}", file=sys.stderr)
        sys.exit(1)

    pages = extract_with_pdftotext(pdf_path)
    method = "pdftotext"
    if pages is None:
        pages = extract_with_pypdf(pdf_path)
        method = "pypdf"

    full_text = "\n\n".join(pages).strip()
    word_count = len(full_text.split())
    payload = {
        "source": str(pdf_path),
        "method": method,
        "page_count": len(pages),
        "word_count": word_count,
        "estimated_seconds_at_3_7_wps": round(word_count / 3.7, 2),
        "pages": [{"page": i + 1, "text": t} for i, t in enumerate(pages)],
        "full_text": full_text,
    }

    if len(sys.argv) >= 3:
        out_path = Path(sys.argv[2]).expanduser().resolve()
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
        print(f"Extracted {len(pages)} pages ({word_count} words) -> {out_path}")
    else:
        print(json.dumps(payload, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
