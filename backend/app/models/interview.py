from enum import Enum

from pydantic import BaseModel


class QuestionType(str, Enum):
    technical = "technical"
    conceptual = "conceptual"
    project = "project"
    scenario = "scenario"


class Difficulty(str, Enum):
    easy = "easy"
    medium = "medium"
    hard = "hard"


class Question(BaseModel):
    type: QuestionType
    difficulty: Difficulty
    focus: str
    question: str
    why_relevant: str
    answer_outline: list[str]
    follow_ups: list[str]


class QuestionSet(BaseModel):
    questions: list[Question]
    