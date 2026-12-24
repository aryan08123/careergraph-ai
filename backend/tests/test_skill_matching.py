import pytest

from app.services.skill_matcher import find_skill_evidence
from app.services.skill_taxonomy import ALIAS_INDEX, SKILLS, mentions_skill, normalize_skill

RESUME = {
    "technical_skills": ["Machine Learning"],
    "programming_languages": ["Python", "Java"],
    "frameworks": ["Flask"],
    "tools": ["Git"],
    "projects": [
        {
            "name": "FindIt",
            "description": "Built a lost-and-found portal with Flask and MySQL.",
            "technologies": ["Flask", "MySQL"],
        }
    ],
    "experience": [],
    "certifications": ["Docker Essentials"],
    "achievements": [],
}


@pytest.mark.parametrize(
    "text, expected",
    [
        ("ReactJS", "React"),
        ("react.js", "React"),
        ("sklearn", "Scikit-learn"),
        ("Scikit-learn", "Scikit-learn"),
        ("Python programming skills", "Python"),
        ("Experience with Docker", "Docker"),
        ("machine learning concepts", "Machine Learning"),
        ("SQL databases", "SQL"),
        ("C++", "C++"),
        ("Node.js", "Node.js"),
        ("Quantum cooking", None),
        ("", None),
    ],
)
def test_normalize_skill(text, expected):
    assert normalize_skill(text) == expected


def test_mentions_respects_word_boundaries():
    assert mentions_skill("React", "Built a dashboard using ReactJS and Flask")
    assert mentions_skill("Node.js", "Backend written in Node")
    assert not mentions_skill("Go", "Ready to go to market")
    assert not mentions_skill("Java", "Wrote JavaScript code")
    assert not mentions_skill("SQL", "Used MySQL")


def test_taxonomy_has_no_alias_conflicts():
    assert len(ALIAS_INDEX) >= len(SKILLS)


def test_applied_when_project_uses_skill():
    result = find_skill_evidence("Flask", RESUME)
    assert result["level"] == "applied"
    assert result["evidence"][0]["source"] == "project"
    assert result["evidence"][0]["title"] == "FindIt"


def test_listed_when_only_in_skills_section():
    assert find_skill_evidence("Python", RESUME)["level"] == "listed"


def test_listed_when_only_in_certification():
    assert find_skill_evidence("Docker", RESUME)["level"] == "listed"


def test_none_when_not_in_resume():
    result = find_skill_evidence("Kubernetes", RESUME)
    assert result == {"level": "none", "evidence": []}

    