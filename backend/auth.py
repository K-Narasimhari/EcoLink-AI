import hashlib
import hmac
import os
import re
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import Depends, HTTPException, Request, Response

try:
    from . import database
except ImportError:
    import database

SESSION_COOKIE_NAME = "ecolink_session"
CSRF_COOKIE_NAME = "ecolink_csrf"
CSRF_HEADER_NAME = "x-csrf-token"

SESSION_TTL_HOURS = int(os.getenv("SESSION_TTL_HOURS", "24"))
REMEMBER_ME_TTL_DAYS = int(os.getenv("REMEMBER_ME_TTL_DAYS", "14"))

SCRYPT_N = 16384
SCRYPT_R = 8
SCRYPT_P = 1
SCRYPT_DKLEN = 32

EMAIL_REGEX = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")


def validate_email_format(email: str) -> str:
    cleaned = email.strip().lower()
    if not cleaned or not EMAIL_REGEX.match(cleaned):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    return cleaned


def validate_password_strength(password: str) -> None:
    if len(password) < 8:
        raise HTTPException(
            status_code=400,
            detail="Password must be at least 8 characters long.",
        )
    if not any(c.islower() for c in password):
        raise HTTPException(
            status_code=400,
            detail="Password must include at least one lowercase letter.",
        )
    if not any(c.isupper() for c in password):
        raise HTTPException(
            status_code=400,
            detail="Password must include at least one uppercase letter.",
        )
    if not any(c.isdigit() for c in password):
        raise HTTPException(
            status_code=400,
            detail="Password must include at least one number.",
        )


def hash_password(password: str) -> str:
    salt = os.urandom(16)
    derived = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=SCRYPT_N,
        r=SCRYPT_R,
        p=SCRYPT_P,
        dklen=SCRYPT_DKLEN,
    )
    return f"scrypt${SCRYPT_N}${SCRYPT_R}${SCRYPT_P}${salt.hex()}${derived.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        scheme, n_str, r_str, p_str, salt_hex, hash_hex = stored_hash.split("$")
        if scheme != "scrypt":
            return False
        salt = bytes.fromhex(salt_hex)
        expected = bytes.fromhex(hash_hex)
        derived = hashlib.scrypt(
            password.encode("utf-8"),
            salt=salt,
            n=int(n_str),
            r=int(r_str),
            p=int(p_str),
            dklen=len(expected),
        )
        return hmac.compare_digest(derived, expected)
    except Exception:
        return False


def _cookie_settings() -> tuple[bool, str]:
    secure = os.getenv("COOKIE_SECURE", "false").strip().lower() == "true"
    samesite = os.getenv("COOKIE_SAMESITE", "lax").strip().lower()
    if samesite not in {"lax", "strict", "none"}:
        samesite = "lax"
    if samesite == "none":
        secure = True
    return secure, samesite


def create_user_session(user_id: str, remember_me: bool = False) -> tuple[str, str, int]:
    session_id = secrets.token_urlsafe(32)
    csrf_token = secrets.token_urlsafe(24)
    ttl = (
        timedelta(days=REMEMBER_ME_TTL_DAYS)
        if remember_me
        else timedelta(hours=SESSION_TTL_HOURS)
    )
    expires_at = (datetime.now(timezone.utc) + ttl).isoformat()
    database.create_session(session_id, user_id, csrf_token, expires_at)
    return session_id, csrf_token, int(ttl.total_seconds())


def set_session_cookies(
    response: Response,
    session_id: str,
    csrf_token: str,
    max_age_seconds: int,
) -> None:
    secure, samesite = _cookie_settings()
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=session_id,
        httponly=True,
        secure=secure,
        samesite=samesite,  # type: ignore[arg-type]
        max_age=max_age_seconds,
        path="/",
    )
    response.set_cookie(
        key=CSRF_COOKIE_NAME,
        value=csrf_token,
        httponly=False,
        secure=secure,
        samesite=samesite,  # type: ignore[arg-type]
        max_age=max_age_seconds,
        path="/",
    )


def clear_session_cookies(response: Response) -> None:
    secure, samesite = _cookie_settings()
    response.delete_cookie(
        key=SESSION_COOKIE_NAME,
        path="/",
        secure=secure,
        samesite=samesite,  # type: ignore[arg-type]
    )
    response.delete_cookie(
        key=CSRF_COOKIE_NAME,
        path="/",
        secure=secure,
        samesite=samesite,  # type: ignore[arg-type]
    )


def get_current_session(request: Request) -> dict[str, Any]:
    session_id = request.cookies.get(SESSION_COOKIE_NAME)
    if not session_id:
        raise HTTPException(status_code=401, detail="Authentication required.")

    session_data = database.get_session_with_user(session_id)
    if not session_data:
        raise HTTPException(status_code=401, detail="Session expired or invalid.")

    user = session_data["user"]
    if not user["isActive"]:
        database.revoke_session(session_id)
        raise HTTPException(
            status_code=403,
            detail="Your account has been deactivated. Contact an administrator.",
        )

    if request.method.upper() in {"POST", "PATCH", "PUT", "DELETE"}:
        csrf_header = request.headers.get(CSRF_HEADER_NAME, "")
        csrf_cookie = request.cookies.get(CSRF_COOKIE_NAME, "")
        expected_csrf = session_data["csrfToken"]
        if (
            not csrf_header
            or not csrf_cookie
            or not hmac.compare_digest(csrf_header, expected_csrf)
            or not hmac.compare_digest(csrf_cookie, expected_csrf)
        ):
            raise HTTPException(status_code=403, detail="Invalid or missing CSRF token.")

    return session_data


def get_current_user(
    session_data: dict[str, Any] = Depends(get_current_session),
) -> dict[str, Any]:
    return session_data["user"]


def require_roles(*allowed_roles: str):
    def _dependency(
        current_user: dict[str, Any] = Depends(get_current_user),
    ) -> dict[str, Any]:
        if current_user["role"] not in allowed_roles:
            raise HTTPException(
                status_code=403,
                detail="You do not have permission to perform this action.",
            )
        return current_user

    return _dependency
