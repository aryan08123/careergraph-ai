from app.services.skill_taxonomy import IMPLIED_BY, mentions_skill, normalize_skill

SKILL_FIELDS = ["technical_skills", "programming_languages", "frameworks", "tools"]


def find_skill_evidence(skill: str, resume: dict) -> dict:
    """
    Look for a skill in the resume and report where it was found.
    level: 'applied' (used in a project or job), 'listed' (only claimed), or 'none'.
    """
    evidence = []

    for project in resume["projects"]:
        technologies = {normalize_skill(t) for t in project["technologies"]}
        text = f"{project['name']} {project['description']}"
        if skill in technologies or mentions_skill(skill, text):
            evidence.append({
                "source": "project",
                "title": project["name"],
                "snippet": project["description"][:200],
            })

    for job in resume["experience"]:
        text = f"{job['title']} {job['description']}"
        if mentions_skill(skill, text):
            evidence.append({
                "source": "experience",
                "title": f"{job['title']}, {job['organization']}",
                "snippet": job["description"][:200],
            })

    applied = bool(evidence)

    listed_as = [item for field in SKILL_FIELDS for item in resume[field] if normalize_skill(item) == skill]
    if listed_as:
        evidence.append({"source": "skills_section", "title": "Skills section", "snippet": listed_as[0]})

    for certification in resume["certifications"]:
        if mentions_skill(skill, certification):
            evidence.append({"source": "certification", "title": certification, "snippet": certification})

    level = "applied" if applied else ("listed" if evidence else "none")
    return {"level": level, "evidence": evidence}


def find_implied_evidence(skill: str, resume: dict) -> dict | None:
    """Check whether the resume shows a skill that implies the requested one."""
    fallback = None
    for implier in IMPLIED_BY.get(skill, []):
        found = find_skill_evidence(implier, resume)
        result = {"implied_by": implier, "level": found["level"], "evidence": found["evidence"]}
        if found["level"] == "applied":
            return result
        if found["level"] == "listed" and fallback is None:
            fallback = result
    return fallback

