"""Checks who the service lets in. Run: python check_access.py"""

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
