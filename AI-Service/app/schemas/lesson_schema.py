from typing import Literal

from pydantic import BaseModel, Field


class LessonDraftRequest(BaseModel):
    topic: str = Field(..., min_length=1, max_length=200)
    groupTitle: str = Field("", max_length=200)
    courseTitle: str = Field("", max_length=200)
    level: str = Field("", max_length=100)
    kind: Literal["lesson", "quiz"] = "lesson"
