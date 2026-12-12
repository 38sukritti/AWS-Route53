from datetime import datetime, timezone
from typing import Any, List, Optional
from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Index, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class DnsRecord(Base):
    __tablename__ = "dns_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    record_id: Mapped[str] = mapped_column(String(36), unique=True, nullable=False, index=True)
    hosted_zone_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("hosted_zones.id", ondelete="CASCADE"), nullable=False, index=True
    )
    record_name: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    record_type: Mapped[str] = mapped_column(String(10), nullable=False, index=True)
    ttl: Mapped[int] = mapped_column(Integer, nullable=False, default=300)
    record_values: Mapped[List[Any]] = mapped_column(JSON, nullable=False)
    routing_policy: Mapped[str] = mapped_column(String(32), nullable=False, default="Simple")
    differentiator: Mapped[Optional[str]] = mapped_column(String(128), nullable=True, default=None)
    is_alias: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, server_default="0")
    alias_target: Mapped[Optional[str]] = mapped_column(String(255), nullable=True, default=None)
    health_check_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True, default=None)
    evaluate_target_health: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default="0"
    )
    is_protected: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default="0"
    )
    is_system: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default="0"
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    hosted_zone = relationship("HostedZone", back_populates="dns_records")

    __table_args__ = (
        UniqueConstraint(
            "hosted_zone_id",
            "record_name",
            "record_type",
            name="uq_dns_records_zone_name_type",
        ),
        Index("ix_dns_records_zone_type", "hosted_zone_id", "record_type"),
        Index("ix_dns_records_zone_name", "hosted_zone_id", "record_name"),
    )
