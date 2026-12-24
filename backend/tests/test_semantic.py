import numpy as np

from app.services.semantic_matcher import SemanticIndex, build_chunks
from app.services.skill_matcher import find_implied_evidence
from app.services.skill_taxonomy import IMPLIED_BY, SKILLS


def fake_embed(texts):
    """Tiny stand-in for the real model: two topics, 'machine learning' and 'cooking'."""
    vectors = []
    for text in texts:
        text = text.lower()
        ml = 1.0 if ("machine" in text or "classifier" in text) else 0.0
        cooking = 1.0 if "cook" in text else 0.0
        vectors.append([ml, cooking, 0.1])
    array = np.array(vectors)
    return array / np.linalg.norm(array, axis=1, keepdims=True)


RESUME = {
    "projects": [
        {"name": "Spam Filter", "description": "Trained a classifier to detect spam emails.", "technologies": ["MySQL"]},
        {"name": "Recipe App", "description": "An app where people share cooking recipes.", "technologies": []},
    ],
    "experience": [],
    "achievements": [],
    "certifications": ["Docker"],
    "technical_skills": [],
    "programming_languages": [],
    "frameworks": [],
    "tools": [],
}


def test_short_text_is_not_used_as_evidence():
    chunks = build_chunks(RESUME)
    assert [chunk["title"] for chunk in chunks] == ["Spam Filter", "Recipe App"]


def test_semantic_match_finds_the_right_project():
    index = SemanticIndex(build_chunks(RESUME), embed_fn=fake_embed)
    match = index.best_match("machine learning", threshold=0.5)
    assert match["title"] == "Spam Filter"
    assert match["similarity"] > 0.9


def test_semantic_match_ignores_weak_similarity():
    index = SemanticIndex(build_chunks(RESUME), embed_fn=fake_embed)
    assert index.best_match("kubernetes", threshold=0.5) is None


def test_semantic_match_handles_empty_resume():
    assert SemanticIndex([], embed_fn=fake_embed).best_match("anything") is None


def test_sql_is_implied_by_mysql():
    result = find_implied_evidence("SQL", RESUME)
    assert result["implied_by"] == "MySQL"
    assert result["level"] == "applied"


def test_nothing_implied_without_evidence():
    assert find_implied_evidence("Computer Vision", RESUME) is None


def test_implication_table_uses_real_skills():
    names = set(IMPLIED_BY) | {s for group in IMPLIED_BY.values() for s in group}
    assert names <= set(SKILLS)


    