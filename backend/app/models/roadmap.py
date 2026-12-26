from enum import Enum

from pydantic import BaseModel


class Level(str, Enum):
    beginner = "beginner"
    intermediate = "intermediate"
    advanced = "advanced"


class RoadmapTask(BaseModel):
    skill: str
    topic: str
    why_it_matters: str
    target_level: Level
    estimated_hours: int
    prerequisites: list[str]
    resource_ids: list[str]
    practical_exercise: str
    expected_outcome: str


class Capstone(BaseModel):
    title: str
    description: str
    skills: list[str]


class RoadmapDraft(BaseModel):
    tasks: list[RoadmapTask]
    capstone: Capstone | None

    