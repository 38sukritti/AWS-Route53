from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field, field_validator

from app.utils.validators import validate_hosted_zone_domain


class DomainCreate(BaseModel):
    domain_name: str = Field(..., min_length=3, max_length=253)
    registration_years: int = Field(default=1, ge=1, le=10)
    auto_renew: bool = True
    transfer_lock: bool = True
    privacy_protection: bool = True
    contact_email: str = Field(default="", max_length=255)
    create_hosted_zone: bool = True

    @field_validator("domain_name")
    @classmethod
    def check_domain_name(cls, v: str) -> str:
        return validate_hosted_zone_domain(v)


class DomainUpdate(BaseModel):
    auto_renew: Optional[bool] = None
    transfer_lock: Optional[bool] = None
    privacy_protection: Optional[bool] = None
    contact_email: Optional[str] = Field(default=None, max_length=255)
    extend_years: int = Field(default=0, ge=0, le=10)


class DomainRead(BaseModel):
    domain_id: str
    domain_name: str
    status: str
    registration_years: int
    auto_renew: bool
    transfer_lock: bool
    privacy_protection: bool
    contact_email: str
    hosted_zone_id: str
    expires_at: datetime
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class DomainListResponse(BaseModel):
    items: List[DomainRead]
    total: int
    page: int
    page_size: int
    total_pages: int
