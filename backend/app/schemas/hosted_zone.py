from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.utils.validators import validate_hosted_zone_domain, validate_vpc_id


class HostedZoneCreate(BaseModel):
    domain_name: str = Field(..., min_length=1, max_length=253)
    description: Optional[str] = Field(default="", max_length=500)
    zone_type: Literal["PUBLIC", "PRIVATE"] = "PUBLIC"
    vpc_id: Optional[str] = Field(default=None, max_length=64)
    vpc_region: Optional[str] = Field(default=None, max_length=32)

    @field_validator("domain_name")
    @classmethod
    def check_domain(cls, value: str) -> str:
        return validate_hosted_zone_domain(value)

    @field_validator("description")
    @classmethod
    def clean_description(cls, value: Optional[str]) -> str:
        return (value or "").strip()

    @field_validator("vpc_id")
    @classmethod
    def check_vpc_id(cls, value: Optional[str]) -> Optional[str]:
        return validate_vpc_id(value)

    @model_validator(mode="after")
    def validate_private_zone_vpc(self) -> "HostedZoneCreate":
        if self.zone_type == "PRIVATE":
            if not self.vpc_id:
                self.vpc_id = "vpc-0a1b2c3d4e5f67890"
            if not self.vpc_region:
                self.vpc_region = "us-east-1"
        else:
            self.vpc_id = None
            self.vpc_region = None
        return self


class HostedZoneUpdate(BaseModel):
    description: Optional[str] = Field(default=None, max_length=500)
    zone_type: Optional[Literal["PUBLIC", "PRIVATE"]] = None
    vpc_id: Optional[str] = Field(default=None, max_length=64)
    vpc_region: Optional[str] = Field(default=None, max_length=32)

    @field_validator("description")
    @classmethod
    def clean_description(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return value.strip()

    @field_validator("vpc_id")
    @classmethod
    def check_vpc_id(cls, value: Optional[str]) -> Optional[str]:
        return validate_vpc_id(value)


class HostedZoneRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    zone_id: str
    domain_name: str
    description: str
    zone_type: Literal["PUBLIC", "PRIVATE"]
    vpc_id: Optional[str] = None
    vpc_region: Optional[str] = None
    record_count: int = 0
    created_at: datetime
    updated_at: datetime


class HostedZoneListResponse(BaseModel):
    items: List[HostedZoneRead]
    total: int
    page: int
    page_size: int
    total_pages: int


class HostedZoneBulkDeleteRequest(BaseModel):
    zone_ids: List[str] = Field(..., min_length=1, max_length=50)


class BulkActionResponse(BaseModel):
    affected_count: int
    message: str
