import zlib

import numpy as np
import pytest

from app import create_app
from app.rag.index import ResourceIndex
from app.rag.retrieval import retrieve_for_gap
from app.services.roadmap import build_roadmap, order_tasks, schedule
from app.services.semantic_matcher import SemanticIndex, build_chunks


def fake_embed(texts):
    vectors = np.zeros((len(texts), 2048))
    for row, text in enumerate(texts):
        for word in text.lower().replace(".", " ").replace(":", " ").split():
            vectors[row, zlib.crc32(word.encode()) % 2048] += 1
    norms = np.linalg.norm(vectors, axis=1, keepdims=True)
    return vectors / np.where(norms == 0, 1, norms)


def resource(id, skill, difficulty="beginner"):
    return {
        "id": id, "title": f"{skill} guide", "skill": skill, "topic": "Basics",
        "description": f"Official guide to {skill}.", "difficulty": difficulty, "type": "documentation",
        "url": f"https://example.org/{id}", "duration_minutes": None,
    }


KB = ResourceIndex(
    [resource("k8s-guide", "Kubernetes", "intermediate"), resource("docker-guide", "Docker"),
     resource("docker-advanced", "Docker", "advanced")],
    embed_fn=fake_embed,
)

RESUME = {
    "name": "Sample Candidate",
    "education": [{"degree": "B.Tech, Computer Science", "institution": "Sample University", "year": None}],
    "technical_skills": [], "programming_languages": ["Python"], "frameworks": [], "tools": [],
    "projects": [{"name": "Portal", "description": "A web portal built in Python.", "technologies": ["Python"]}],
    "experience": [], "certifications": [], "achievements": [],
}


def req(name, category, kind="skill"):
    return {"name": name, "category": category, "kind": kind, "quote": f"Needs {name}."}


JOB = {
    "job_title": "Junior Engineer",
    "requirements": [
        req("Python", "mandatory"),
        req("Docker", "mandatory"),
        req("Kubernetes", "preferred"),
        req("Jira", "optional"),
        req("Bachelor's degree in Computer Science", "mandatory", "education"),
    ],
}


def task(skill, hours, prerequisites=(), resource_ids=(), exercise="Practise it."):
    return {
        "skill": skill, "topic": f"Learn {skill}", "why_it_matters": "The job asks for it.",
        "target_level": "beginner", "estimated_hours": hours, "prerequisites": list(prerequisites),
        "resource_ids": list(resource_ids), "practical_exercise": exercise, "expected_outcome": "It works.",
    }


DRAFT = {
    "tasks": [
        task("Kubernetes", 10, ["Docker"]),
        task("Docker", 6, resource_ids=["docker-guide", "made-up-id"],
             exercise="Containerise your project, see https://evil.example/x for hints."),
        task("Jira", 3),
        task("Rust", 5),
    ],
    "capstone": {"title": "Deploy your portal", "description": "Containerise and deploy.", "skills": ["Docker", "Rust"]},
}


def run(captured=None):
    def fake_generate(contents, instruction, schema, api_key, model):
        if captured is not None:
            captured["contents"] = contents
        return DRAFT

    return build_roadmap(
        RESUME, JOB, 8, "key", "model",
        match_index=SemanticIndex(build_chunks(RESUME), embed_fn=fake_embed),
        kb_index=KB, generate=fake_generate,
    )


def test_retrieval_prefers_same_skill_easiest_first():
    results = retrieve_for_gap("Docker", "Docker", KB)
    assert [r["id"] for r in results[:2]] == ["docker-guide", "docker-advanced"]
    assert results[0]["retrieved_by"] == "skill_match"


def test_retrieval_returns_nothing_for_unrelated_skill():
    assert retrieve_for_gap("Jira", "Jira", KB) == []


def test_roadmap_is_grounded_checked_and_scheduled():
    roadmap = run()
    tasks = {t["skill"]: t for t in roadmap["tasks"]}

    assert [t["skill"] for t in roadmap["tasks"]] == ["Docker", "Kubernetes", "Jira"]
    assert [r["id"] for r in tasks["Docker"]["resources"]] == ["docker-guide"]
    assert tasks["Docker"]["resource_source"] == "ai_selected"
    assert tasks["Kubernetes"]["resource_source"] == "retrieval_default"
    assert tasks["Jira"]["resources"] == [] and tasks["Jira"]["note"]
    assert "evil.example" not in tasks["Docker"]["practical_exercise"]
    assert roadmap["checks"] == {"resource_ids_dropped": 1, "urls_stripped": 1, "tasks_dropped": 1}

    assert (tasks["Docker"]["start_week"], tasks["Docker"]["end_week"]) == (1, 1)
    assert (tasks["Kubernetes"]["start_week"], tasks["Kubernetes"]["end_week"]) == (1, 2)
    assert (tasks["Jira"]["start_week"], tasks["Jira"]["end_week"]) == (3, 3)
    assert roadmap["total_hours"] == 19 and roadmap["total_weeks"] == 3
    assert roadmap["capstone"]["skills"] == ["Docker"]
    assert roadmap["skipped"] == [] and roadmap["unplanned"] == []


def test_prompt_contains_allowed_resources_but_not_the_name():
    captured = {}
    run(captured)
    assert "docker-guide" in captured["contents"] and "k8s-guide" in captured["contents"]
    assert "Sample Candidate" not in captured["contents"]


def test_prerequisites_are_ordered_first_even_with_a_cycle():
    kubernetes = {"key": "Kubernetes", "prerequisites": ["Docker"]}
    docker = {"key": "Docker", "prerequisites": []}
    assert [t["key"] for t in order_tasks([kubernetes, docker])] == ["Docker", "Kubernetes"]

    a = {"key": "Docker", "prerequisites": ["Kubernetes"]}
    b = {"key": "Kubernetes", "prerequisites": ["Docker"]}
    assert len(order_tasks([a, b])) == 2


def test_schedule_spans_weeks():
    tasks = [{"estimated_hours": 10}, {"estimated_hours": 4}]
    assert schedule(tasks, 8) == 14
    assert (tasks[0]["start_week"], tasks[0]["end_week"]) == (1, 2)
    assert (tasks[1]["start_week"], tasks[1]["end_week"]) == (2, 2)


@pytest.fixture
def client():
    return create_app().test_client()


def test_route_requires_resume_and_job(client):
    assert client.post("/api/roadmap/generate", json={}).status_code == 400


def test_route_rejects_bad_hours(client):
    for hours in (0, 41, "ten", True):
        body = {"resume": RESUME, "job": JOB, "hours_per_week": hours}
        assert client.post("/api/roadmap/generate", json=body).status_code == 400


def test_route_returns_roadmap(client, monkeypatch):
    monkeypatch.setattr("app.routes.roadmap.build_roadmap", lambda *args, **kwargs: {"tasks": []})
    response = client.post("/api/roadmap/generate", json={"resume": RESUME, "job": JOB})
    assert response.status_code == 200
    assert response.get_json() == {"roadmap": {"tasks": []}}

def test_semantic_fill_skips_skills_the_candidate_already_has():
    everything = retrieve_for_gap("Docker", "Docker", KB, k=5, min_score=-1.0)
    assert "k8s-guide" in [r["id"] for r in everything]

    filtered = retrieve_for_gap("Docker", "Docker", KB, k=5, min_score=-1.0, skip_skills={"Kubernetes"})
    assert "k8s-guide" not in [r["id"] for r in filtered]   