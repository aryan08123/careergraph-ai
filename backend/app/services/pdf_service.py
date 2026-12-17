import pymupdf

MAX_PAGES = 10


class PDFError(Exception):
    """A problem with the uploaded file that the user can understand."""


def extract_text(data: bytes) -> dict:
    if not data.startswith(b"%PDF-"):
        raise PDFError("This file is not a valid PDF.")

    try:
        with pymupdf.open(stream=data, filetype="pdf") as doc:
            if doc.needs_pass:
                raise PDFError("This PDF is password-protected.")
            if doc.page_count == 0:
                raise PDFError("This PDF is empty or corrupted.")
            if doc.page_count > MAX_PAGES:
                raise PDFError(f"Please upload at most {MAX_PAGES} pages.")

            text = "\n".join(page.get_text(sort=True) for page in doc).strip()
            has_images = any(page.get_images() for page in doc)
            pages = doc.page_count
    except PDFError:
        raise
    except Exception as error:
        raise PDFError("This PDF is corrupted and cannot be read.") from error

    if not text:
        if has_images:
            raise PDFError("This looks like a scanned PDF. It needs OCR, which is not supported yet.")
        raise PDFError("No text was found in this PDF.")

    return {"text": text, "pages": pages}

