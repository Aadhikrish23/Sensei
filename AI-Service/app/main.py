from fastapi import FastAPI,Request
from fastapi.responses import JSONResponse
from app.access import allowed
from app.routes import jd_routes
from app.routes import resume_routes
from app.routes import  matching_routes
from app.routes import interview_routes
from app.routes import roadmap_routes
from app.routes import code_routes
from app.routes import component_routes
from app.routes import language_routes
from app.routes import speech_routes
from app.routes import lesson_routes

app = FastAPI()

@app.middleware("http")
async def add_request_id(request: Request, call_next):
    request_id = request.headers.get("x-request-id", "unknown")

    request.state.request_id = request_id

    client = request.client.host if request.client else None
    if not allowed(request.url.path, client, request.headers):
        return JSONResponse({"detail": "Not allowed"}, status_code=401)

    response = await call_next(request)
    return response

app.include_router(jd_routes.router)
app.include_router(resume_routes.router)
app.include_router(matching_routes.router)
app.include_router(interview_routes.router)
app.include_router(roadmap_routes.router)
app.include_router(code_routes.router)
app.include_router(component_routes.router)
app.include_router(language_routes.router)
app.include_router(speech_routes.router)
app.include_router(lesson_routes.router)
@app.get("/")
def root():
    return {"message": "Sensei AI Service is running"}

@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "sensei-ai"
    }