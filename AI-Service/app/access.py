"""Who may call this service. Every other route spends money or processor time.

With AI_SERVICE_SECRET set, callers must send it as x-service-secret (the
backend does). Without it, only programs on this machine are let in, so a
deployment that forgets the secret is closed rather than open.
"""

import hmac
import os

# Hosting platforms call these to see that the service is up.
OPEN_PATHS = {"/", "/health"}
THIS_MACHINE = {"127.0.0.1", "::1"}


def allowed(path: str, client_host, headers) -> bool:
    if path in OPEN_PATHS:
        return True

    secret = os.getenv("AI_SERVICE_SECRET")
    if secret:
        given = headers.get("x-service-secret", "")
        return hmac.compare_digest(given.encode(), secret.encode())

    # A forwarded request came from somewhere else, through a proxy.
    return client_host in THIS_MACHINE and "x-forwarded-for" not in headers
