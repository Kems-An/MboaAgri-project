"""
Authentication & authorisation for MboaAgri.

  - bcrypt password hashing
  - JWT bearer tokens (python-jose)
  - get_current_user: loads the user FROM THE DATABASE on every request, so the
    role / status stored in the database is always authoritative (a token can
    never grant a role).
  - require_roles(...): role-based access control dependency
  - simple in-memory login throttling
"""

import logging
import os
import re
import sys
import time
from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone
from typing import Any, Deque, Dict, Optional

import bcrypt
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from database import get_db
from models import AccountStatus, User

_logger = logging.getLogger(__name__)


class ApiError(HTTPException):
    """HTTPException carrying a stable machine-readable code (translated by the frontend)."""

    def __init__(self, status_code: int, code: str, message: str):
        super().__init__(status_code=status_code, detail=message)
        self.code = code


_jwt_secret_from_env = os.getenv("JWT_SECRET_KEY")
_app_env = os.getenv("APP_ENV", os.getenv("ENVIRONMENT", "development")).lower()

if not _jwt_secret_from_env:
    if _app_env == "production":
        _logger.critical("FATAL: JWT_SECRET_KEY is not set. It is required in production. Refusing to start.")
        sys.exit(1)
    _logger.warning("JWT_SECRET_KEY not set; using an insecure development placeholder. Set it before deploying.")

SECRET_KEY: str = _jwt_secret_from_env or "dev-only-insecure-jwt-placeholder-do-not-use-in-prod"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", str(60 * 12)))

security = HTTPBearer(auto_error=False)


# --------------------------- passwords --------------------------------------
PASSWORD_RE_LETTER = re.compile(r"[A-Za-z]")
PASSWORD_RE_DIGIT = re.compile(r"\d")


def password_is_strong(password: str) -> bool:
    return len(password) >= 8 and bool(PASSWORD_RE_LETTER.search(password)) and bool(PASSWORD_RE_DIGIT.search(password))


def get_password_hash(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8")[:72], bcrypt.gensalt()).decode("utf-8")


def verify_password(plain_password: str, hashed_password: Optional[str]) -> bool:
    if not hashed_password:
        return False
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8")[:72], hashed_password.encode("utf-8"))
    except Exception:
        return False


# --------------------------- tokens ------------------------------------------
def create_access_token(data: Dict[str, Any], expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    now = datetime.now(timezone.utc)
    to_encode.update({"exp": now + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)), "iat": now})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def decode_access_token(token: str) -> Dict[str, Any]:
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        raise ApiError(status.HTTP_401_UNAUTHORIZED, "invalid_token", "Invalid or expired authentication token. Please sign in again.")


# --------------------------- dependencies ------------------------------------
def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Session = Depends(get_db),
) -> User:
    if not credentials or not credentials.credentials:
        raise ApiError(status.HTTP_401_UNAUTHORIZED, "not_authenticated", "Authentication required.")
    payload = decode_access_token(credentials.credentials)
    try:
        user_id = int(payload.get("sub"))
    except (TypeError, ValueError):
        raise ApiError(status.HTTP_401_UNAUTHORIZED, "invalid_token", "Invalid token subject.")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise ApiError(status.HTTP_401_UNAUTHORIZED, "invalid_token", "The account belonging to this token no longer exists.")
    if user.status != AccountStatus.ACTIVE.value:
        raise ApiError(status.HTTP_403_FORBIDDEN, "account_suspended", "This account is suspended. Please contact an administrator.")
    return user


def require_roles(*roles: str):
    """Dependency factory: only users whose DATABASE role is in `roles` may call the endpoint."""
    allowed = set(roles)

    def _dep(user: User = Depends(get_current_user)) -> User:
        if user.role not in allowed:
            raise ApiError(status.HTTP_403_FORBIDDEN, "forbidden_role", "Your role does not allow this action.")
        return user

    return _dep


# --------------------------- login throttling --------------------------------
_ATTEMPTS: Dict[str, Deque[float]] = defaultdict(deque)
MAX_ATTEMPTS = int(os.getenv("LOGIN_MAX_ATTEMPTS", "10"))
WINDOW_SECONDS = int(os.getenv("LOGIN_WINDOW_SECONDS", "300"))


def _client_key(request: Request, email: str) -> str:
    host = request.client.host if request.client else "unknown"
    return f"{host}|{email.lower()}"


def check_login_throttle(request: Request, email: str) -> None:
    key = _client_key(request, email)
    q = _ATTEMPTS[key]
    now = time.time()
    while q and now - q[0] > WINDOW_SECONDS:
        q.popleft()
    if len(q) >= MAX_ATTEMPTS:
        raise ApiError(status.HTTP_429_TOO_MANY_REQUESTS, "too_many_attempts", "Too many failed sign-in attempts. Please try again later.")


def record_failed_login(request: Request, email: str) -> None:
    _ATTEMPTS[_client_key(request, email)].append(time.time())


def clear_login_failures(request: Request, email: str) -> None:
    _ATTEMPTS.pop(_client_key(request, email), None)


def reset_throttle() -> None:
    _ATTEMPTS.clear()
