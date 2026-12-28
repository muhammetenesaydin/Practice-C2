import base64
import hashlib
import hmac
import json
import os
import time
from typing import Optional

from fastapi import Header, HTTPException

TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7  # 7 days


def _get_username() -> str:
    return os.getenv("ADMIN_USERNAME", "admin").strip() or "admin"


def _get_password() -> str:
    return os.getenv("ADMIN_PASSWORD", "")


def _get_secret() -> bytes:
    raw = os.getenv("ADMIN_SECRET", "").strip() or _get_password()
    return raw.encode("utf-8")


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)


def verify_credentials(username: str, password: str) -> bool:
    configured_pw = _get_password()
    if not configured_pw:
        return False
    u_ok = hmac.compare_digest(username.strip().encode("utf-8"), _get_username().encode("utf-8"))
    p_ok = hmac.compare_digest(password.encode("utf-8"), configured_pw.encode("utf-8"))
    return u_ok and p_ok


def create_token(username: str) -> str:
    payload = {
        "sub": username,
        "role": "admin",
        "exp": int(time.time()) + TOKEN_TTL_SECONDS,
    }
    encoded = _b64url_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    sig = hmac.new(_get_secret(), encoded.encode("ascii"), hashlib.sha256).digest()
    return f"{encoded}.{_b64url_encode(sig)}"


def verify_token(token: str) -> Optional[str]:
    try:
        encoded, sig_b64 = token.split(".", 1)
    except ValueError:
        return None
    expected_sig = hmac.new(_get_secret(), encoded.encode("ascii"), hashlib.sha256).digest()
    if not hmac.compare_digest(_b64url_encode(expected_sig), sig_b64):
        return None
    try:
        payload = json.loads(_b64url_decode(encoded).decode("utf-8"))
    except Exception:
        return None
    if payload.get("role") != "admin":
        return None
    if int(payload.get("exp", 0)) < int(time.time()):
        return None
    return str(payload.get("sub") or "admin")


def _extract_bearer(authorization: Optional[str]) -> Optional[str]:
    if not authorization:
        return None
    parts = authorization.strip().split(" ", 1)
    if len(parts) == 2 and parts[0].lower() == "bearer":
        return parts[1].strip()
    return None


def get_optional_admin(authorization: Optional[str] = Header(default=None)) -> Optional[str]:
    token = _extract_bearer(authorization)
    if not token:
        return None
    return verify_token(token)


def require_admin(authorization: Optional[str] = Header(default=None)) -> str:
    username = get_optional_admin(authorization)
    if not username:
        raise HTTPException(
            status_code=401,
            detail="Bu işlem için admin girişi gereklidir.",
        )
    return username
