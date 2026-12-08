from fastapi import APIRouter, Request

from app.schemas.lesson_schema import LessonDraftRequest
from app.services.lesson_writer import write_lesson

router = APIRouter()


# A plain function: FastAPI runs it in a thread, so a slow draft does not
# block other requests.
@router.post("/write-lesson")
def write_lesson_endpoint(data: LessonDraftRequest, request: Request):
    return write_lesson(data, request)
