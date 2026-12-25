import copy

import numpy as np

from app import create_app
from app.services.matching import analyze_match
from app.services.semantic_matcher import SemanticIndex, build_chunks


def fake_embed(texts):
    """Stand-in for the real model: three topics plus a small constant."""
    vectors = []
    for text in texts:
        text = text.lower()
        ml = 1.0 if ("machine" in text or "classifier" in text) else 0.0
        web = 1.0 if "flask" in text else 0.0
        kube = 1.0 if "kubernetes" in text else 0.0
        vectors.append([ml, web, kube, 0.3])
    array = np.array(vectors)
    return array / np.linalg.norm(array, axis=1, keepdims=True)


RESUME = {
    "technical_skills": [],
    "programming_languages": ["Python"],
    "frameworks": ["Flask"],
    "tools": [],
    "projects": [
        {"name": "FindIt", "description": "Built a lost-and-found portal with Flask and MySQL.", "technologies": ["Flask", "MySQL"]},
        {"name": "Spam Filter", "description": "Trained a classifier to detect spam emails.", "technologies": ["Python"]},
    ],
    "experience": [],
    "achievements": [],
    "certifications": ["Docker Essentials"],
    "education": [{"degree": "B.Tech, Computer Science and Engineering", "institution": "SRM", "year": None}],
}


def req(name, category="mandatory", kind="skill"):
    return {"name": name, "category": category, "kind": kind, "quote": name}


JOB = {
    "requirements": [
        req("Flask"),
        req("Machine learning concepts"),
        req("Kubernetes"),
        req("Bachelor's degree in Computer Science or a related field", kind="education"),
        req("SQL", "preferred"),
        req("Docker", "preferred"),
    ]
}


def run(resume, requirements):
    index = SemanticIndex(build_chunks(resume), embed_fn=fake_embed)
    return analyze_match(resume, {"requirements": requirements}, index)


def test_weighted_score_and_counts():
    summary = run(RESUME, JOB["requirements"])["summary"]
    # (3*1.0 + 3*0.4 + 3*0 + 3*1.0 + 2*0.6 + 2*0.6) / (3+3+3+3+2+2) = 9.6 / 16
    assert summary["score"] == 60.0
    assert summary["counts"] == {"demonstrated": 2, "partial": 3, "not_demonstrated": 1}


def test_each_requirement_gets_the_expected_status():
    matrix = run(RESUME, JOB["requirements"])["matrix"]
    found = {row["requirement"]: (row["status"], row["match_type"]) for row in matrix}
    assert found["Flask"] == ("demonstrated", "exact")
    assert found["Machine learning concepts"] == ("partial", "semantic")
    assert found["Kubernetes"] == ("not_demonstrated", "none")
    assert found["SQL"] == ("partial", "implied")
    assert found["Docker"] == ("partial", "exact")
    assert found["Bachelor's degree in Computer Science or a related field"] == ("demonstrated", "education")


def test_skill_gaps_are_prioritised():
    gaps = run(RESUME, JOB["requirements"])["gaps"]
    assert [(g["requirement"], g["priority"]) for g in gaps] == [
        ("Kubernetes", "high"),
        ("Machine learning concepts", "medium"),
        ("SQL", "low"),
        ("Docker", "low"),
    ]


def test_degree_below_requirement():
    result = run(RESUME, [req("Master's degree in Computer Science", kind="education")])
    assert result["matrix"][0]["status"] == "not_demonstrated"


def test_degree_field_mismatch_is_partial():
    resume = copy.deepcopy(RESUME)
    resume["education"] = [{"degree": "B.Com, Commerce", "institution": "ABC College", "year": None}]
    result = run(resume, [req("Bachelor's degree in Computer Science", kind="education")])
    assert result["matrix"][0]["status"] == "partial"


def test_job_without_requirements():
    result = run(RESUME, [])
    assert result["summary"]["score"] == 0.0
    assert result["summary"]["counts"] == {"demonstrated": 0, "partial": 0, "not_demonstrated": 0}


def test_route_rejects_bad_input():
    client = create_app().test_client()
    assert client.post("/api/match/analyze", json={}).status_code == 400
    assert client.post("/api/match/analyze", json={"resume": RESUME, "job": {}}).status_code == 400


def test_route_returns_match(monkeypatch):
    monkeypatch.setattr(
        "app.routes.match.build_index",
        lambda resume: SemanticIndex(build_chunks(resume), embed_fn=fake_embed),
    )
    response = create_app().test_client().post("/api/match/analyze", json={"resume": RESUME, "job": JOB})
    assert response.status_code == 200
    assert response.get_json()["match"]["summary"]["score"] == 60.0

    