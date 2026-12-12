from datetime import datetime, timezone
from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.dependencies import get_current_auth_context, get_current_user
from app.database.database import get_db
from app.models.session import UserSession
from app.models.user import User
from app.schemas.auth import (
    AuthResponse,
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    LoginRequest,
    MessageResponse,
    RegisterRequest,
)
from app.schemas.user import UserRead
from app.services.auth_service import AuthService

router = APIRouter(prefix="/api/auth", tags=["Authentication"])
settings = get_settings()


def _set_session_cookie(response: Response, token: str, expires_at: datetime) -> None:
    max_age = int((expires_at - datetime.now(timezone.utc)).total_seconds())
    cookie_kwargs = {
        "key": settings.COOKIE_NAME,
        "value": token,
        "httponly": True,
        "secure": settings.COOKIE_SECURE,
        "samesite": settings.COOKIE_SAMESITE,
        "max_age": max(max_age, 60),
        "path": "/",
    }
    if settings.COOKIE_DOMAIN:
        cookie_kwargs["domain"] = settings.COOKIE_DOMAIN
    response.set_cookie(**cookie_kwargs)


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(
    payload: RegisterRequest,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    auth_response, token = AuthService(db).register_user(payload)
    _set_session_cookie(response, token, auth_response.expires_at)
    return auth_response


@router.post("/login", response_model=AuthResponse, status_code=status.HTTP_200_OK)
def login(
    payload: LoginRequest,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    auth_service = AuthService(db)
    auth_response, token = auth_service.authenticate_user(payload)
    _set_session_cookie(response, token, auth_response.expires_at)
    return auth_response


@router.post("/logout", response_model=MessageResponse, status_code=status.HTTP_200_OK)
def logout(
    response: Response,
    auth_context: tuple[User, UserSession] = Depends(get_current_auth_context),
    db: Session = Depends(get_db),
) -> MessageResponse:
    _, session_row = auth_context
    AuthService(db).revoke_session(session_row)

    delete_kwargs = {
        "key": settings.COOKIE_NAME,
        "path": "/",
        "httponly": True,
        "secure": settings.COOKIE_SECURE,
        "samesite": settings.COOKIE_SAMESITE,
    }
    if settings.COOKIE_DOMAIN:
        delete_kwargs["domain"] = settings.COOKIE_DOMAIN

    response.delete_cookie(**delete_kwargs)
    return MessageResponse(message="Logged out successfully")


@router.get("/me", response_model=UserRead, status_code=status.HTTP_200_OK)
def get_me(current_user: User = Depends(get_current_user)) -> UserRead:
    return UserRead.model_validate(current_user)


@router.post("/forgot-password", response_model=ForgotPasswordResponse, status_code=status.HTTP_200_OK)
def forgot_password(payload: ForgotPasswordRequest) -> ForgotPasswordResponse:
    return ForgotPasswordResponse(
        message=f"If an account exists for {payload.email}, a simulated reset workflow notice has been recorded.",
        simulated_notice=(
            "This is a simulated AWS Route 53 educational environment without live email delivery. "
            "You can create a new account at /signup or use the seeded demo account from README.md."
        ),
    )
