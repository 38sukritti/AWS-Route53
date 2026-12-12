from datetime import datetime, timezone
from typing import Optional

import jwt
from fastapi import Cookie, Depends, Header
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import decode_access_token
from app.database.database import get_db
from app.models.session import UserSession
from app.models.user import User
from app.utils.exceptions import UnauthorizedError

settings = get_settings()


def _extract_token(
    cookie_token: Optional[str],
    authorization: Optional[str],
) -> Optional[str]:
    if authorization:
        parts = authorization.split()
        if len(parts) == 2 and parts[0].lower() == "bearer":
            return parts[1]
    if cookie_token:
        return cookie_token
    return None


def get_current_auth_context(
    db: Session = Depends(get_db),
    route53_session: Optional[str] = Cookie(default=None, alias=settings.COOKIE_NAME),
    authorization: Optional[str] = Header(default=None),
) -> tuple[User, UserSession]:
    token = _extract_token(route53_session, authorization)
    if not token:
        raise UnauthorizedError("Authentication credentials were not provided")

    try:
        payload = decode_access_token(token)
    except jwt.ExpiredSignatureError:
        raise UnauthorizedError("Session has expired. Please sign in again.")
    except jwt.InvalidTokenError:
        raise UnauthorizedError("Invalid authentication token")

    jti = payload.get("jti")
    sub = payload.get("sub")
    if not jti or not sub:
        raise UnauthorizedError("Malformed authentication token")

    try:
        user_id = int(sub)
    except ValueError:
        raise UnauthorizedError("Malformed user subject")

    session_row = (
        db.query(UserSession)
        .filter(UserSession.jti == jti, UserSession.user_id == user_id)
        .first()
    )
    if not session_row or session_row.is_revoked:
        raise UnauthorizedError("Session has been revoked or logged out")

    expires_at = session_row.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at <= datetime.now(timezone.utc):
        raise UnauthorizedError("Session has expired. Please sign in again.")

    user = db.query(User).filter(User.id == user_id).first()
    if not user or not user.is_active:
        raise UnauthorizedError("User account is inactive or missing")

    return user, session_row


def get_current_user(
    auth_context: tuple[User, UserSession] = Depends(get_current_auth_context),
) -> User:
    return auth_context[0]
