import secrets
from typing import Tuple
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import create_access_token, hash_password, verify_password
from app.models.session import UserSession
from app.models.user import User
from app.schemas.auth import AuthResponse, LoginRequest, RegisterRequest
from app.schemas.user import UserRead
from app.utils.exceptions import ConflictError, UnauthorizedError


class AuthService:
    def __init__(self, db: Session):
        self.db = db

    def _issue_session(self, user: User, remember_me: bool) -> Tuple[AuthResponse, str]:
        token, jti, expires_at = create_access_token(
            user_id=user.id,
            email=user.email,
            remember_me=remember_me,
        )

        session_row = UserSession(
            jti=jti,
            user_id=user.id,
            remember_me=remember_me,
            is_revoked=False,
            expires_at=expires_at,
        )
        self.db.add(session_row)
        self.db.commit()

        response = AuthResponse(
            user=UserRead.model_validate(user),
            access_token=token,
            expires_at=expires_at,
        )
        return response, token

    def authenticate_user(self, payload: LoginRequest) -> Tuple[AuthResponse, str]:
        identifier = payload.identifier.strip().lower()
        user = (
            self.db.query(User)
            .filter(or_(User.email == identifier, User.username == payload.identifier.strip()))
            .first()
        )
        if not user or not verify_password(payload.password, user.hashed_password):
            raise UnauthorizedError("Invalid email/username or password")

        if payload.user_type and user.user_type != payload.user_type:
            expected_label = "Root user" if user.user_type == "root" else "IAM user"
            raise UnauthorizedError(f"This account is registered as {expected_label}. Select '{expected_label}' to sign in.")

        if not user.is_active:
            raise UnauthorizedError("User account is disabled")

        return self._issue_session(user, payload.remember_me)

    def register_user(self, payload: RegisterRequest) -> Tuple[AuthResponse, str]:
        existing_email = self.db.query(User).filter(User.email == payload.email).first()
        if existing_email:
            raise ConflictError("An account with this email address already exists")

        existing_username = self.db.query(User).filter(User.username == payload.username).first()
        if existing_username:
            raise ConflictError("This username is already taken")

        aws_account_id = "".join(str(secrets.randbelow(10)) for _ in range(12))
        user = User(
            username=payload.username,
            email=payload.email,
            hashed_password=hash_password(payload.password),
            aws_account_id=aws_account_id,
            user_type=payload.user_type,
            is_active=True,
        )
        self.db.add(user)
        try:
            self.db.flush()
        except IntegrityError:
            self.db.rollback()
            raise ConflictError("An account with this email or username already exists")

        return self._issue_session(user, payload.remember_me)

    def revoke_session(self, session_row: UserSession) -> None:
        session_row.is_revoked = True
        self.db.add(session_row)
        self.db.commit()
