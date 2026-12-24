import os
import json
import time
from typing import Optional

from openai import OpenAI
from dotenv import load_dotenv
from fastapi import Request

from app.utils.ai_logger import log_ai_request, log_ai_response, log_ai_error
from app.utils.skill_normalizer import normalize_resume_data

load_dotenv()

client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

# With MOCK_FLAG=true nothing leaves this machine: every call answers with its
# sample instead, for development without a key or a bill.
USE_MOCK = os.getenv("MOCK_FLAG", "false").lower() == "true"

MODEL = os.getenv("OPENAI_MODEL", "gpt-6-luna")
# "none" answers straight away and allows a temperature. "low", "medium" and
# "high" make the model think first, which costs more and takes longer.
REASONING_EFFORT = os.getenv("OPENAI_REASONING_EFFORT", "none")
# Thinking is paid out of the same output limit as the answer.
REASONING_HEADROOM = 4000


def completion_options(model: str, effort: str, temperature: float, max_tokens: int):
    # The gpt-4 family does not take a reasoning effort.
    if model.startswith("gpt-4"):
        return {"temperature": temperature, "max_completion_tokens": max_tokens}
    if effort == "none":
        return {
            "reasoning_effort": effort,
            "temperature": temperature,
            "max_completion_tokens": max_tokens,
        }
    # A thinking model only accepts the default temperature.
    return {
        "reasoning_effort": effort,
        "max_completion_tokens": max_tokens + REASONING_HEADROOM,
    }


def call_openai(
    prompt: str,
    request: Request,
    max_tokens: int = 1200,
    system: str = "You are an expert HR analyst. Always return valid JSON. Return ONLY JSON.",
    model: Optional[str] = None,
    temperature: float = 0.2,
    effort: Optional[str] = None,
    sample: Optional[dict] = None,
):
    if USE_MOCK:
        if sample is None:
            raise RuntimeError("MOCK_FLAG is on and this call has no sample reply")
        return sample

    request_id = getattr(request.state, "request_id", "unknown")

    start = time.time()
    model = model or MODEL

    try:
        log_ai_request(request_id, prompt)

        response = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": system},
                {"role": "user", "content": prompt}
            ],
            response_format={"type": "json_object"},
            **completion_options(model, effort or REASONING_EFFORT, temperature, max_tokens),
        )

        duration = round((time.time() - start) * 1000, 2)

        content = response.choices[0].message.content

        log_ai_response(request_id, content, duration, model, response.usage)

        return json.loads(content)

    except Exception as e:
        log_ai_error(request_id, str(e))
        raise


