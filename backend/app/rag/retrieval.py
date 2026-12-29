from app.rag.index import DEFAULT_MIN_SCORE, ResourceIndex

DIFFICULTY_ORDER = {"beginner": 0, "intermediate": 1, "advanced": 2}
PUBLIC_FIELDS = ("id", "title", "url", "difficulty", "type", "duration_minutes", "description", "skill")


def public_resource(item: dict, retrieved_by: str, score: float | None = None) -> dict:
    return {**{field: item[field] for field in PUBLIC_FIELDS}, "retrieved_by": retrieved_by, "score": score}


def retrieve_for_gap(
    name: str,
    canonical: str | None,
    index: ResourceIndex,
    k: int = 3,
    min_score: float = DEFAULT_MIN_SCORE,
    skip_skills: set[str] | None = None,
) -> list[dict]:
    """Resources tagged with the exact skill come first (easiest first), then semantic matches."""
    skip_skills = skip_skills or set()
    found, seen = [], set()

    if canonical:
        same_skill = [r for r in index.resources if r["skill"] == canonical]
        for resource in sorted(same_skill, key=lambda r: DIFFICULTY_ORDER[r["difficulty"]]):
            found.append(public_resource(resource, "skill_match"))
            seen.add(resource["id"])

    for resource in index.search(f"Learn {canonical or name}", k=k + 2, min_score=min_score):
        if resource["id"] not in seen and resource["skill"] not in skip_skills:
            found.append(public_resource(resource, "semantic", resource["score"]))
            seen.add(resource["id"])

    return found[:k]
