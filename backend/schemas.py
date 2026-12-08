from typing import Literal

from pydantic import (
    BaseModel,
    Field,
    AliasChoices,
    field_validator
)


# =====================================
# START INTERVIEW
# =====================================

class Start(BaseModel):

    role: str = Field(
        default="AI/ML Engineer",
        max_length=100
    )

    company: str = Field(
        default="General",
        max_length=80
    )

    experience: Literal[
        "Fresher",
        "Internship",
        "0-1 years",
        "1-3 years",
        "3-5 years",
        "5+ years"
    ] = "Fresher"

    difficulty: Literal[
        "Auto",
        "Beginner",
        "Intermediate",
        "Advanced",
        "Expert"
    ] = "Auto"

    expected_ctc: float = Field(
        default=6,
        ge=0.1,
        le=200,
        validation_alias=AliasChoices(
            "expected_ctc",
            "package"
        )
    )

    count: int = Field(
        default=10,
        ge=1,
        le=25,
        validation_alias=AliasChoices(
            "count",
            "limit"
        )
    )

    resume: str = Field(
        default="",
        max_length=12000
    )

    jd: str = Field(
        default="",
        max_length=12000
    )

    rounds: bool = False

    round: Literal[
        "Technical",
        "HR",
        "Behavioral",
        "Coding",
        "System Design",
        "Mixed"
    ] = "Technical"

    voice: bool = True


    @field_validator("difficulty", mode="before")
    @classmethod
    def normalize_difficulty(cls, value):

        mapping = {
            "adaptive": "Auto",
            "auto": "Auto",
            "easy": "Beginner",
            "beginner": "Beginner",
            "medium": "Intermediate",
            "intermediate": "Intermediate",
            "hard": "Advanced",
            "advanced": "Advanced",
            "expert": "Expert"
        }

        return mapping.get(
            str(value).strip().lower(),
            value
        )


    @field_validator("experience", mode="before")
    @classmethod
    def normalize_experience(cls, value):

        mapping = {
            "fresher": "Fresher",
            "internship": "Internship",
            "0-1 years": "0-1 years",
            "1-3 years": "1-3 years",
            "3-5 years": "3-5 years",
            "5+ years": "5+ years"
        }

        return mapping.get(
            str(value).strip().lower(),
            value
        )


    @field_validator("company", mode="before")
    @classmethod
    def normalize_company(cls, value):

        return str(value or "").strip() or "General"


# =====================================
# SUBMIT ANSWER
# =====================================

class Answer(BaseModel):

    answer: str = Field(
        min_length=1,
        max_length=8000
    )

    seconds: float = Field(
        default=0,
        ge=0,
        le=3600
    )

    voice: bool = False

    session_id: str | None = None

    @field_validator("answer", mode="before")
    @classmethod
    def clean_answer(cls, value):

        if isinstance(value, str):
            return value.strip()

        return value


# =====================================
# AI INTERVIEW COACH
# =====================================

class Coach(BaseModel):

    question: str = Field(
        min_length=1,
        max_length=2000
    )

    answer: str = Field(
        min_length=1,
        max_length=8000
    )


# =====================================
# RESUME AND ATS ANALYSIS
# =====================================

class Analysis(BaseModel):

    resume: str = Field(
        default="",
        max_length=12000
    )

    jd: str = Field(
        default="",
        max_length=12000
    )