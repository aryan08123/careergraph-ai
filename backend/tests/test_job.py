import pytest

from app import create_app
from app.services.job_parser import mark_verified


@pytest.fixture
def client():
    return create_app().test_client()


def test_rejects_missing_text(client):
    assert client.post("/api/job/analyze", json={}).status_code == 400


def test_rejects_short_text(client):
    assert client.post("/api/job/analyze", json={"job_description": "Python"}).status_code == 400


def test_rejects_huge_text(client):
    response = client.post("/api/job/analyze", json={"job_description": "a" * 15001})
    assert response.status_code == 413


def test_returns_parsed_job(client, monkeypatch):
    monkeypatch.setattr("app.routes.job.parse_job", lambda text, key, model: {"job_title": "Intern"})
    response = client.post("/api/job/analyze", json={"job_description": "x" * 60})
    assert response.status_code == 200
    assert response.get_json()["job"]["job_title"] == "Intern"


def test_quotes_are_checked_against_the_text():
    job = {"requirements": [{"quote": "Knowledge of  Python"}, {"quote": "Ten years of Rust"}]}
    result = mark_verified(job, "We want knowledge of Python and SQL.")
    assert result["requirements"][0]["quote_verified"] is True
    assert result["requirements"][1]["quote_verified"] is False


    