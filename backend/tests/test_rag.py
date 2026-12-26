import json
import zlib

import numpy as np
import pytest

from app.rag.index import ResourceIndex
from app.rag.ingest import build_chunks, load_resources


def fake_embed(texts):
    """Stand-in for the real model: counts words into a large hashed vector."""
    vectors = np.zeros((len(texts), 2048))
    for row, text in enumerate(texts):
        for word in text.lower().replace(".", " ").replace(":", " ").split():
            vectors[row, zlib.crc32(word.encode()) % 2048] += 1
    norms = np.linalg.norm(vectors, axis=1, keepdims=True)
    return vectors / np.where(norms == 0, 1, norms)


def item(**changes):
    base = {
        "id": "python-tutorial",
        "title": "Python Tutorial",
        "skill": "Python",
        "topic": "Programming basics",
        "description": "Learn Python programming from scratch.",
        "difficulty": "beginner",
        "type": "tutorial",
        "url": "https://example.org/python",
        "duration_minutes": None,
    }
    return {**base, **changes}


def write_kb(tmp_path, items):
    path = tmp_path / "kb.json"
    path.write_text(json.dumps(items), encoding="utf-8")
    return path


def test_real_knowledge_base_is_valid():
    resources = load_resources()
    assert len(resources) >= 30
    assert len({r["url"] for r in resources}) == len(resources)


def test_rejects_duplicate_ids(tmp_path):
    path = write_kb(tmp_path, [item(), item(url="https://example.org/other")])
    with pytest.raises(ValueError, match="duplicate id"):
        load_resources(path)


def test_rejects_unknown_skill(tmp_path):
    with pytest.raises(ValueError, match="unknown skill"):
        load_resources(write_kb(tmp_path, [item(skill="Underwater Basket Weaving")]))


def test_rejects_non_https_url(tmp_path):
    with pytest.raises(ValueError, match="https"):
        load_resources(write_kb(tmp_path, [item(url="http://example.org")]))


def test_rejects_missing_field(tmp_path):
    broken = item()
    del broken["topic"]
    with pytest.raises(ValueError, match="missing"):
        load_resources(write_kb(tmp_path, [broken]))


def test_chunk_contains_title_and_skill():
    text = build_chunks([item()])[0]["text"]
    assert "Python Tutorial" in text and "Skill: Python" in text


def make_index():
    docker = item(
        id="docker-guide", title="Docker Guide", skill="Docker", topic="Containers",
        description="Package applications into containers.", url="https://example.org/docker",
    )
    return ResourceIndex([item(), docker], embed_fn=fake_embed)


def test_search_returns_relevant_resource_first():
    results = make_index().search("Python programming tutorial", k=2, min_score=-1.0)
    assert results[0]["id"] == "python-tutorial"
    assert results[0]["score"] > results[1]["score"]


def test_search_respects_min_score():
    assert make_index().search("zzz qqq", min_score=0.5) == []


def test_search_respects_k():
    assert len(make_index().search("python", k=1, min_score=-1.0)) == 1

    