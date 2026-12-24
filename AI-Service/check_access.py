"""Checks who the service lets in, and that MOCK_FLAG keeps every AI call at home.
Run: python check_access.py"""

import os

from app.access import allowed

os.environ.pop("AI_SERVICE_SECRET", None)
assert allowed("/health", "10.0.0.5", {})
assert allowed("/speech", "127.0.0.1", {})
assert allowed("/speech", "::1", {})
assert not allowed("/speech", "10.0.0.5", {}), "a stranger without a secret set"
assert not allowed("/speech", "127.0.0.1", {"x-forwarded-for": "1.2.3.4"}), "through a proxy"
assert not allowed("/speech", None, {})
assert not allowed("/docs", "10.0.0.5", {})

os.environ["AI_SERVICE_SECRET"] = "a-long-secret"
assert allowed("/speech", "10.0.0.5", {"x-service-secret": "a-long-secret"})
assert not allowed("/speech", "127.0.0.1", {}), "the secret is required once set"
assert not allowed("/speech", "10.0.0.5", {"x-service-secret": "wrong"})
assert not allowed("/speech", "10.0.0.5", {"x-service-secret": "h\u00e9"})
print("access checks passed")

# Set before the app loads: its own .env never overrides these.
os.environ["MOCK_FLAG"] = "true"
os.environ["OPENAI_API_KEY"] = "not-a-key"

from fastapi.testclient import TestClient

from app.main import app
from app.services import openai_service


def refuse(*args, **kwargs):
    raise AssertionError("an AI call left the machine with MOCK_FLAG on")


openai_service.client.chat.completions.create = refuse
api = TestClient(app, headers={"x-service-secret": "a-long-secret"})

match = {"strongSkills": ["React"], "missingSkills": ["AWS"], "partiallyMatchedSkills": []}
course = {"name": "SQL", "track": "TECH", "goal": "g", "level": "Beginner"}
answered = {
    "questionText": "Q?",
    "questionType": "THEORY",
    "difficulty": "easy",
    "skillTags": ["React"],
    "answerText": "a",
}
calls = {
    "/parse-jd": {"rawText": "React developer"},
    "/parse-resume": {"rawText": "React developer"},
    "/match-resume-jd": {"resume_data": {}, "jd_data": {}},
    "/generate-question": {"roleCategory": "r", "difficulty": "easy", "matchAnalysis": match, "questionNumber": 1},
    "/evaluate-answer": answered,
    "/generate-next-question": {
        "resume_data": {},
        "jd_data": {},
        "match_result": match,
        "previous_question": "Q?",
        "user_answer": "a",
        "evaluation_score": 6,
        "skill_tags": ["React"],
        "skill_graph": {"AWS": {"scores": [], "confidence": 0, "questions_asked": 0}},
        "interview_history": [],
    },
    "/final-report": {"sessionSummary": {}, "resumeSkills": [], "jdSkills": []},
    "/generate-roadmap": course,
    "/generate-module": {**course, "moduleTitle": "Joins"},
    "/code-followups": {
        "statement": "s", "language": "python", "code": "x", "testsPassed": 1, "testsTotal": 5,
    },
    "/analyze-complexity": {"language": "python", "entry": "f", "code": "x"},
    "/review-component": {"statement": "s", "requirements": ["a", "b"], "code": "x"},
    "/language/cards": {"guidance": "g", "level": "A1", "topic": "t", "kind": "vocab", "count": 3},
    "/language/placement": {"guidance": "g", "levels": ["A1"]},
    "/language/converse": {
        "guidance": "g", "level": "A1", "messages": [{"role": "user", "text": "hi"}],
    },
}
for path, body in calls.items():
    reply = api.post(path, json=body)
    assert reply.status_code == 200, (path, reply.status_code, reply.text)
    assert "error" not in reply.json(), (path, reply.text)
print("mock checks passed")
