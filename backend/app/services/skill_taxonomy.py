import json
import re
from pathlib import Path

from app.services.resume_parser import is_written_in

DATA_FILE = Path(__file__).resolve().parent.parent / "data" / "skills.json"

# Words that wrap a skill name in a job description: "Python programming skills" -> "python"
FILLER_WORDS = {
    "skills", "skill", "programming", "concepts", "concept", "fundamentals", "basics",
    "knowledge", "experience", "proficiency", "understanding", "strong", "of", "with", "in",
    "database", "databases", "framework", "frameworks", "library", "libraries",
    "language", "languages", "tool", "tools", "technologies",
}


def make_key(text: str) -> str:
    """'Node.js' and 'nodejs' and 'NODE JS' all become 'nodejs'."""
    return re.sub(r"[^a-z0-9+#]", "", text.lower())


def load_taxonomy():
    with open(DATA_FILE, encoding="utf-8") as file:
        skills = json.load(file)

    index = {}
    for name, info in skills.items():
        for variant in [name, *info["aliases"]]:
            key = make_key(variant)
            if key in index and index[key] != name:
                raise ValueError(f"'{variant}' belongs to both {index[key]} and {name}")
            index[key] = name
    return skills, index


SKILLS, ALIAS_INDEX = load_taxonomy()


def normalize_skill(text: str) -> str | None:
    """Return the canonical skill name, or None if the text is not a known skill."""
    key = make_key(text)
    if key in ALIAS_INDEX:
        return ALIAS_INDEX[key]

    words = [w for w in re.findall(r"[\w+#.\-/&]+", text.lower()) if w not in FILLER_WORDS]
    return ALIAS_INDEX.get(make_key(" ".join(words)))


def mentions_skill(skill: str, text: str) -> bool:
    """True if the skill (or one of its aliases) is written in the text."""
    info = SKILLS[skill]
    if not info.get("text_match", True):
        return False
    return any(is_written_in(name, text) for name in [skill, *info["aliases"]])


# A skill that is implied by having used another one: SQL is implied by MySQL.
IMPLIED_BY = {
    "SQL": ["MySQL", "PostgreSQL", "SQLite"],
    "NoSQL": ["MongoDB", "Redis"],
    "Machine Learning": ["Scikit-learn", "TensorFlow", "PyTorch", "Keras"],
    "Deep Learning": ["TensorFlow", "PyTorch", "Keras"],
    "NLP": ["NLTK", "spaCy", "Hugging Face"],
    "Computer Vision": ["OpenCV"],
    "Git": ["GitHub"],
    "Data Analysis": ["Pandas"],
    "Data Visualization": ["Matplotlib", "Seaborn"],
    "LLM": ["LangChain"],
}

