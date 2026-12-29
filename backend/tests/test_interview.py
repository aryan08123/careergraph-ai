import zlib

import numpy as np
import pytest

from app import create_app
from app.services.interview import build_interview
from app.services.semantic_matcher import SemanticIndex, build_chunks


def fake_embed(texts):
    vectors = np.zeros((len(texts), 2048))
    for row, text in enumerate(texts):
        for word in text.lower().replace(".", " ").split():
            vectors[row, zlib.crc32(word.encode()) % 2048] += 1
    norms = np.linalg.norm(vectors, axis=1, keepdims=True)
    return vectors / np.where(norms == 0, 1, norms)


RESUME = {
    "name": "Sample Candidate",
    "education": [],
    "technical_skills": [], "programming_languages": ["Python"], "frameworks": [], "tools": [],
    "projects": [{"name": "Portal", "description": "A web portal built in Python.", "technologies": ["Python"]}],
    "experience": [], "certifications": [], "achievements": [],
}


def req(name, category):
    return {"name": name, "category": category, "kind": "skill", "quote": f"Needs {name}."}


JOB = {
    "job_title": "Junior Engineer",
    "responsibilities": ["Build and test features."],
    "requirements": [req("Python", "mandatory"), req("Docker", "mandatory"), req("Kubernetes", "preferred")],
}


def question(kind, focus, text, **changes):
    base = {
        "type": kind, "difficulty": "medium", "focus": focus, "question": text,
        "why_relevant": "The job asks for it.", "answer_outline": ["Point one", "Point two"],
        "follow_ups": ["Why?", "What else?"],
    }
    return {**base, **changes}


DRAFT = {
    "questions": [
        question("scenario", "Docker", "How would you learn Docker quickly?",
                 why_relevant="Start at https://evil.example/x today."),
        question("project", "portal", "What trade-offs did you make in Portal?"),
        question("conceptual", "python", "Explain how Python manages memory."),
        question("technical", "Python", "Write a function that reverses a string.",
                 answer_outline=["1", "2", "3", "4", "5", "6", "7"]),
        question("project", "Python", "Tell me about Python."),
        question("technical", "Rust", "What is a borrow checker?"),
        question("technical", "Python", "write a function that REVERSES a string."),
    ]
}


def run(captured=None, job=JOB, resume=RESUME):
    def fake_generate(contents, instruction, schema, api_key, model):
        if captured is not None:
            captured["contents"] = contents
        return DRAFT

    return build_interview(
        resume, job, "key", "model",
        match_index=SemanticIndex(build_chunks(resume), embed_fn=fake_embed), generate=fake_generate,
    )


def test_questions_are_checked_cleaned_and_ordered():
    result = run()
    assert [(q["type"], q["focus"]) for q in result["questions"]] == [
        ("technical", "Python"), ("conceptual", "Python"), ("project", "Portal"), ("scenario", "Docker"),
    ]
    assert result["checks"] == {"questions_dropped": 3, "urls_stripped": 1}
    assert result["counts"] == {"technical": 1, "conceptual": 1, "project": 1, "scenario": 1}

    by_focus = {(q["type"], q["focus"]): q for q in result["questions"]}
    assert by_focus[("scenario", "Docker")]["focus_status"] == "not_demonstrated"
    assert by_focus[("project", "Portal")]["focus_status"] == "project"
    assert "evil.example" not in by_focus[("scenario", "Docker")]["why_relevant"]


def test_answer_outline_is_trimmed():
    technical = run()["questions"][0]
    assert technical["answer_outline"] == ["1", "2", "3", "4", "5"]


def test_prompt_contains_evidence_but_not_the_name():
    captured = {}
    run(captured)
    assert "Portal" in captured["contents"] and "Docker" in captured["contents"]
    assert "Sample Candidate" not in captured["contents"]


def test_no_model_call_without_requirements_or_projects():
    empty_resume = {**RESUME, "projects": []}
    empty_job = {"job_title": "Empty", "requirements": []}

    def must_not_be_called(*args):
        raise AssertionError("Gemini should not be called")

    result = build_interview(
        empty_resume, empty_job, "key", "model",
        match_index=SemanticIndex([], embed_fn=fake_embed), generate=must_not_be_called,
    )
    assert result["questions"] == []


@pytest.fixture
def client():
    return create_app().test_client()


def test_route_requires_resume_and_job(client):
    assert client.post("/api/interview/generate", json={}).status_code == 400


def test_route_returns_questions(client, monkeypatch):
    monkeypatch.setattr("app.routes.interview.build_interview", lambda *args, **kwargs: {"questions": []})
    response = client.post("/api/interview/generate", json={"resume": RESUME, "job": JOB})
    assert response.status_code == 200
    assert response.get_json() == {"interview": {"questions": []}}

    