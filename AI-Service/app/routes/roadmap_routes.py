from typing import List

from fastapi import APIRouter, Request
from pydantic import BaseModel

from app.services.roadmap_generator import generate_module, generate_roadmap

router = APIRouter()


class RoadmapRequest(BaseModel):
    name: str
    track: str
    goal: str
    level: str
    notes: str = ""


class ModuleRequest(RoadmapRequest):
    moduleTitle: str
    otherModules: List[str] = []
    keptItems: List[str] = []


# Plain functions: FastAPI runs them in a thread, so a slow generation
# does not block other requests.
@router.post("/generate-roadmap")
def roadmap_endpoint(data: RoadmapRequest, request: Request):
    return generate_roadmap(data, request)


@router.post("/generate-module")
def module_endpoint(data: ModuleRequest, request: Request):
    return generate_module(data, request)
