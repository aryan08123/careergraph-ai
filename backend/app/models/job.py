from enum import Enum

from pydantic import BaseModel


class Category(str, Enum):
    mandatory = "mandatory"
    preferred = "preferred"
    optional = "optional"


class Kind(str, Enum):
    skill = "skill"
    experience = "experience"
    education = "education"
    other = "other"


class Requirement(BaseModel):
    name: str
    category: Category
    kind: Kind
    quote: str


class JobDescription(BaseModel):
    job_title: str | None
    company: str | None
    requirements: list[Requirement]
    responsibilities: list[str]
    keywords: list[str]

    