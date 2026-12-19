from pydantic import BaseModel


class Education(BaseModel):
    degree: str
    institution: str
    year: str | None


class Project(BaseModel):
    name: str
    description: str
    technologies: list[str]


class Experience(BaseModel):
    title: str
    organization: str
    description: str


class Resume(BaseModel):
    name: str | None
    education: list[Education]
    technical_skills: list[str]
    programming_languages: list[str]
    frameworks: list[str]
    tools: list[str]
    projects: list[Project]
    experience: list[Experience]
    certifications: list[str]
    achievements: list[str]

    