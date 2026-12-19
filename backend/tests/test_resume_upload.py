from io import BytesIO

import pymupdf
import pytest

from app import create_app


@pytest.fixture
def client():
    return create_app().test_client()


def make_pdf(text="", image=False):
    with pymupdf.open() as doc:
        page = doc.new_page()
        if text:
            page.insert_text((72, 72), text)
        if image:
            pixmap = pymupdf.Pixmap(pymupdf.csRGB, pymupdf.IRect(0, 0, 50, 50), False)
            pixmap.clear_with(200)
            page.insert_image(pymupdf.Rect(72, 72, 200, 200), pixmap=pixmap)
        return doc.tobytes()


def upload(client, data, name="resume.pdf"):
    return client.post("/api/resume/upload", data={"resume": (BytesIO(data), name)})


def test_returns_parsed_resume(client, monkeypatch):
    monkeypatch.setattr(
        "app.routes.resume.parse_resume",
        lambda text, key, model: {"technical_skills": ["Python"]},
    )
    response = upload(client, make_pdf("Skills: Python, Flask"))
    assert response.status_code == 200
    assert response.get_json()["resume"]["technical_skills"] == ["Python"]


def test_rejects_wrong_type(client):
    assert upload(client, b"hello", "resume.txt").status_code == 415


def test_rejects_fake_pdf(client):
    assert upload(client, b"not really a pdf").status_code == 422


def test_rejects_blank_pdf(client):
    assert upload(client, make_pdf()).status_code == 422


def test_explains_scanned_pdf(client):
    response = upload(client, make_pdf(image=True))
    assert "OCR" in response.get_json()["error"]


def test_rejects_large_file(client):
    assert upload(client, b"0" * (6 * 1024 * 1024)).status_code == 413

    