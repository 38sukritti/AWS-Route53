from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class RegisteredDomain(Base):
    __tablename__ = "registered_domains"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    domain_id: Mapped[str] = mapped_column(String(32), unique=True, nullable=False, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    domain_name: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="Registered")
    registration_years: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    auto_renew: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    transfer_lock: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    privacy_protection: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    contact_email: Mapped[str] = mapped_column(String(255), nullable=False, default="")
    hosted_zone_id: Mapped[str] = mapped_column(String(32), nullable=False, default="")
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    __table_args__ = (
        UniqueConstraint("user_id", "domain_name", name="uq_registered_domains_user_domain"),
    )
