import json
from pathlib import Path

from app.services.skill_taxonomy import SKILLS

KB_FILE = Path(__file__).resolve().parents[2] / "knowledge_base" / "resources.json"

REQUIRED = ["id", "title", "skill", "topic", "description", "difficulty", "type", "url", "duration_minutes"]
DIFFICULTIES = {"beginner", "intermediate", "advanced"}
TYPES = {"documentation", "tutorial", "course", "interactive", "book"}


def load_resources(path: Path = KB_FILE) -> list[dict]:
    """Read the knowledge base and refuse to start if any entry is malformed."""
    with open(path, encoding="utf-8") as file:
        resources = json.load(file)

    if not isinstance(resources, list) or not resources:
        raise ValueError("The knowledge base must be a non-empty list")

    seen_ids, seen_urls = set(), set()
    for number, item in enumerate(resources, start=1):
        missing = [field for field in REQUIRED if field not in item]
        if missing:
            raise ValueError(f"resource {number}: missing fields {missing}")
        if item["id"] in seen_ids:
            raise ValueError(f"duplicate id '{item['id']}'")
        if item["url"] in seen_urls:
            raise ValueError(f"duplicate url '{item['url']}'")
        if not item["url"].startswith("https://"):
            raise ValueError(f"'{item['id']}': url must start with https://")
        if item["skill"] not in SKILLS:
            raise ValueError(f"'{item['id']}': unknown skill '{item['skill']}'")
        if item["difficulty"] not in DIFFICULTIES:
            raise ValueError(f"'{item['id']}': bad difficulty '{item['difficulty']}'")
        if item["type"] not in TYPES:
            raise ValueError(f"'{item['id']}': bad type '{item['type']}'")
        duration = item["duration_minutes"]
        if duration is not None and (not isinstance(duration, int) or duration <= 0):
            raise ValueError(f"'{item['id']}': duration_minutes must be a positive integer or null")
        seen_ids.add(item["id"])
        seen_urls.add(item["url"])

    return resources


def build_chunks(resources: list[dict]) -> list[dict]:
    """
    One chunk per resource. Each entry is only a few sentences long, so splitting it
    would separate the title from its description and make retrieval worse.
    (Long documents would need splitting into overlapping passages.)
    """
    return [
        {
            "resource_id": item["id"],
            "text": f"{item['title']}. Skill: {item['skill']}. Topic: {item['topic']}. {item['description']}",
        }
        for item in resources
    ]

