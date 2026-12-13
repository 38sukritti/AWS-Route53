from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, EmailStr, Field, field_validator

from app.schemas.user import UserRead


class LoginRequest(BaseModel):
    identifier: str = Field(..., min_length=1, max_length=255, description="Email address or username")
    password: str = Field(..., min_length=1, max_length=255)
    user_type: Optional[Literal["root", "iam"]] = Field(
        default=None,
        description="Optional AWS account access type validation: root or iam",
    )
    remember_me: bool = False


class RegisterRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=64, pattern=r"^[a-zA-Z0-9._-]+$")
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=255)
    user_type: Literal["root", "iam"] = Field(
        default="root",
        description="AWS account access type: root or iam",
    )
    remember_me: bool = True

    @field_validator("username")
    @classmethod
    def clean_username(cls, v: str) -> str:
        return v.strip()

    @field_validator("email")
    @classmethod
    def clean_email(cls, v: EmailStr) -> str:
        return str(v).strip().lower()


class AuthResponse(BaseModel):
    user: UserRead
    access_token: str
    token_type: str = "bearer"
    expires_at: datetime


class MessageResponse(BaseModel):
    message: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ForgotPasswordResponse(BaseModel):
    message: str
    simulated_notice: str
