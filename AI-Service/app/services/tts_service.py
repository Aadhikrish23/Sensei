"""Reads text aloud with Kokoro-82M (Apache-2.0).

Needs Python 3.10 or newer. The model is fetched on first use, at a fixed
revision, into KOKORO_DIR (AI-Service/models by default).
"""

import io
import logging
import os
import threading
import urllib.request
import wave
from pathlib import Path

logger = logging.getLogger("tts")

REPOSITORY = "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/"
REVISION = "1939ad2a8e416c0acfeecc08a694d14ef25f2231"
# The 8-bit model is 92 MB. onnx/model.onnx (326 MB) is a little faster.
MODEL_FILE = os.getenv("KOKORO_MODEL", "onnx/model_quantized.onnx")
MODEL_DIR = Path(os.getenv("KOKORO_DIR", Path(__file__).resolve().parents[2] / "models"))

# The language each voice speaks, for turning letters into sounds.
VOICES = {
    "af_heart": "en-us",
    "af_bella": "en-us",
    "am_michael": "en-us",
    "am_fenrir": "en-us",
    "bf_emma": "en-gb",
    "bm_george": "en-gb",
}

_lock = threading.Lock()
_engine = None


class VoiceUnavailable(Exception):
    pass


def _fetch(name: str) -> Path:
    path = MODEL_DIR / Path(name).name
    if path.exists():
        return path

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    partial = path.with_name(path.name + ".part")
    logger.info("Downloading voice file %s", name)
    try:
        url = f"{REPOSITORY}{REVISION}/{name}"
        with urllib.request.urlopen(url, timeout=60) as response, open(partial, "wb") as out:
            expected = int(response.headers.get("Content-Length") or 0)
            while True:
                block = response.read(1 << 20)
                if not block:
                    break
                out.write(block)
        # A cut-off download must not be mistaken for the file next time.
        if expected and partial.stat().st_size != expected:
            raise IOError(f"{name} arrived incomplete")
        partial.replace(path)
    finally:
        if partial.exists():
            partial.unlink()
    return path


def _load():
    import numpy as np
    from kokoro_onnx import Kokoro

    styles = {
        voice: np.fromfile(_fetch(f"voices/{voice}.bin"), dtype=np.float32).reshape(-1, 1, 256)
        for voice in VOICES
    }
    voices = MODEL_DIR / "voices.npz"
    np.savez(voices, **styles)
    return Kokoro(str(_fetch(MODEL_FILE)), str(voices))


def speak(text: str, voice: str, speed: float) -> bytes:
    """The text as a 16-bit mono WAV file."""
    global _engine

    # One sentence at a time: the model already uses every core.
    with _lock:
        try:
            import numpy as np

            if _engine is None:
                _engine = _load()
            samples, rate = _engine.create(text, voice=voice, speed=speed, lang=VOICES[voice])
        except Exception as error:
            logger.exception("Speech generation failed")
            raise VoiceUnavailable(str(error)) from error

    audio = io.BytesIO()
    with wave.open(audio, "wb") as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(rate)
        out.writeframes((np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes())
    return audio.getvalue()
