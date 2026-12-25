import re

from app.services.semantic_matcher import DEFAULT_THRESHOLD, SemanticIndex, build_chunks
from app.services.skill_matcher import find_implied_evidence, find_skill_evidence
from app.services.skill_taxonomy import SKILLS, normalize_skill

WEIGHTS = {"mandatory": 3, "preferred": 2, "optional": 1}

SCORES = {
    "applied": 1.0,
    "listed": 0.6,
    "implied_applied": 0.6,
    "implied_listed": 0.4,
    "semantic": 0.4,
    "education_level_only": 0.4,
}

NOT_FOUND = "Not demonstrated in the supplied resume."
SEMANTIC_CATEGORIES = {"concept", "practice"}
PRIORITY_ORDER = {"high": 0, "medium": 1, "low": 2}

LEVEL_RANK = {"diploma": 1, "bachelor": 2, "master": 3, "doctorate": 4}
REQUIRED_WORDS = {
    "bachelor": {"bachelor", "bachelors", "btech", "bsc", "undergraduate"},
    "master": {"master", "masters", "msc", "mtech", "mba"},
    "doctorate": {"phd", "doctorate"},
    "diploma": {"diploma"},
}
RESUME_WORDS = {
    "bachelor": {"btech", "be", "bsc", "bca", "bs", "ba", "bcom", "bachelor", "bachelors", "undergraduate"},
    "master": {"mtech", "me", "msc", "mca", "mba", "ms", "master", "masters"},
    "doctorate": {"phd", "doctorate"},
    "diploma": {"diploma"},
}
FIELD_WORDS = ["computer", "software", "information technology", "data science", "artificial intelligence", "informatics"]


def make_outcome(match_type, score, evidence, explanation):
    return {"match_type": match_type, "score": score, "evidence": evidence, "explanation": explanation}


def status_for(score):
    if score >= 1.0:
        return "demonstrated"
    return "partial" if score > 0 else "not_demonstrated"


def priority_for(category, status):
    if category == "mandatory":
        return "high" if status == "not_demonstrated" else "medium"
    if category == "preferred":
        return "medium" if status == "not_demonstrated" else "low"
    return "low"


def build_index(resume):
    return SemanticIndex(build_chunks(resume))


def match_skill(skill, resume):
    found = find_skill_evidence(skill, resume)
    if found["level"] == "applied":
        first = found["evidence"][0]
        return make_outcome("exact", SCORES["applied"], found["evidence"], f"Used in {first['source']} '{first['title']}'.")
    if found["level"] == "listed":
        return make_outcome(
            "exact", SCORES["listed"], found["evidence"],
            "Listed on the resume, but no project or job describes using it.",
        )

    implied = find_implied_evidence(skill, resume)
    if implied:
        applied = implied["level"] == "applied"
        key = "implied_applied" if applied else "implied_listed"
        how = "used in a project or job" if applied else "only listed"
        return make_outcome(
            "implied", SCORES[key], implied["evidence"],
            f"{skill} is implied by {implied['implied_by']} ({how}).",
        )
    return None


def match_semantic(query, index, threshold):
    match = index.best_match(query, threshold)
    if match is None:
        return make_outcome("none", 0.0, [], NOT_FOUND)
    return make_outcome(
        "semantic", SCORES["semantic"], [match],
        f"Possibly related: the {match['source']} '{match['title']}' is similar in meaning "
        f"(similarity {match['similarity']}). Please check it yourself.",
    )


def required_level(text):
    tokens = set(re.findall(r"[a-z]+", text.lower().replace(".", "")))
    found = [level for level, words in REQUIRED_WORDS.items() if tokens & words]
    if not found:
        return "bachelor" if "degree" in tokens else None
    return min(found, key=LEVEL_RANK.get)


def resume_level(degree):
    tokens = set(re.findall(r"[a-z]+", degree.lower().replace(".", "")))
    found = [level for level, words in RESUME_WORDS.items() if tokens & words]
    return max(found, key=LEVEL_RANK.get) if found else None


def match_education(requirement, resume):
    text = f"{requirement['name']} {requirement['quote']}"
    needed = required_level(text)
    if needed is None:
        return None
    if not resume["education"]:
        return make_outcome("education", 0.0, [], NOT_FOUND)

    best, best_rank = None, 0
    for item in resume["education"]:
        rank = LEVEL_RANK.get(resume_level(item["degree"]), 0)
        if rank > best_rank:
            best, best_rank = item, rank
    if best is None:
        return make_outcome("education", 0.0, [], "No recognisable degree was found in the education section.")

    evidence = [{"source": "education", "title": best["institution"], "snippet": best["degree"]}]
    if best_rank < LEVEL_RANK[needed]:
        return make_outcome(
            "education", 0.0, evidence,
            f"The highest degree found ({best['degree']}) is below the {needed} level the job asks for.",
        )

    field_needed = any(word in text.lower() for word in ("computer", "software"))
    if field_needed and not any(word in best["degree"].lower() for word in FIELD_WORDS):
        return make_outcome(
            "education", SCORES["education_level_only"], evidence,
            f"The degree level fits, but the field ({best['degree']}) may not match. Please check.",
        )
    return make_outcome("education", SCORES["applied"], evidence, f"{best['degree']} satisfies the {needed}-level requirement.")


def match_one(requirement, resume, index, threshold):
    skill = normalize_skill(requirement["name"])
    result = None

    if requirement["kind"] == "education":
        result = match_education(requirement, resume)
    elif skill:
        result = match_skill(skill, resume)
        if result is None and SKILLS[skill]["category"] not in SEMANTIC_CATEGORIES:
            return make_outcome("none", 0.0, [], NOT_FOUND)

    if result is None:
        result = match_semantic(skill or requirement["name"], index, threshold)
    return result


def analyze_match(resume, job, index, threshold=DEFAULT_THRESHOLD):
    rows = []
    breakdown = {category: {"earned": 0.0, "total": 0} for category in WEIGHTS}

    for requirement in job["requirements"]:
        outcome = match_one(requirement, resume, index, threshold)
        category = requirement["category"]
        weight = WEIGHTS[category]
        rows.append({
            "requirement": requirement["name"],
            "category": category,
            "kind": requirement["kind"],
            "quote": requirement["quote"],
            "weight": weight,
            "status": status_for(outcome["score"]),
            **outcome,
        })
        breakdown[category]["earned"] += weight * outcome["score"]
        breakdown[category]["total"] += weight

    earned = sum(part["earned"] for part in breakdown.values())
    total = sum(part["total"] for part in breakdown.values())

    for part in breakdown.values():
        part["percent"] = round(part["earned"] / part["total"] * 100, 1) if part["total"] else None
        part["earned"] = round(part["earned"], 2)

    gaps = [
        {
            "requirement": row["requirement"],
            "category": row["category"],
            "status": row["status"],
            "priority": priority_for(row["category"], row["status"]),
            "reason": row["explanation"],
        }
        for row in rows
        if row["status"] != "demonstrated"
    ]
    gaps.sort(key=lambda gap: PRIORITY_ORDER[gap["priority"]])

    return {
        "summary": {
            "score": round(earned / total * 100, 1) if total else 0.0,
            "earned_weight": round(earned, 2),
            "total_weight": total,
            "counts": {status: sum(r["status"] == status for r in rows)
                       for status in ("demonstrated", "partial", "not_demonstrated")},
        },
        "breakdown": breakdown,
        "matrix": rows,
        "gaps": gaps,
        "method": {"weights": WEIGHTS, "evidence_scores": SCORES, "semantic_threshold": threshold},
    }