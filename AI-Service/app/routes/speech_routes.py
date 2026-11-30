from fastapi import APIRouter, HTTPException, Response
from pydantic import BaseModel, Field

from app.services.tts_service import VOICES, VoiceUnavailable, speak

router = APIRouter()


class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=400)
    voice: str = "af_heart"
    speed: float = Field(default=1.0, ge=0.7, le=1.5)


# A plain function, so FastAPI runs the slow work in a thread.
@router.post("/speech")
def speech(data: SpeechRequest):
    if data.voice not in VOICES:
        raise HTTPException(status_code=422, detail="Unknown voice")
    try:
        audio = speak(data.text, data.voice, data.speed)
    except VoiceUnavailable:
        raise HTTPException(status_code=503, detail="Voice unavailable")
    return Response(content=audio, media_type="audio/wav")
