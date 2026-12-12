from datetime import datetime
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.utils.validators import (
    SUPPORTED_RECORD_TYPES,
    SUPPORTED_ROUTING_POLICIES,
    validate_hostname,
    validate_record_values,
)

RecordTypeLiteral = Literal["A", "AAAA", "CNAME", "TXT", "MX", "NS", "PTR", "SRV", "CAA", "SOA"]
RoutingPolicyLiteral = Literal["Simple", "Weighted", "Latency", "Failover", "Geolocation"]


class DnsRecordCreate(BaseModel):
    record_name: str = Field(default="", max_length=253)
    record_type: RecordTypeLiteral
    ttl: int = Field(default=300, ge=0, le=2147483647)
    record_values: List[Dict[str, Any]] = Field(default_factory=list, max_length=100)
    routing_policy: RoutingPolicyLiteral = "Simple"
    differentiator: Optional[str] = Field(default=None, max_length=128)
    is_alias: bool = False
    alias_target: Optional[str] = Field(default=None, max_length=255)
    health_check_id: Optional[str] = Field(default=None, max_length=64)
    evaluate_target_health: bool = False
    is_protected: bool = False

    @model_validator(mode="after")
    def check_values(self) -> "DnsRecordCreate":
        if self.record_type not in SUPPORTED_RECORD_TYPES:
            raise ValueError(f"Unsupported record type '{self.record_type}'")
        if self.routing_policy not in SUPPORTED_ROUTING_POLICIES:
            raise ValueError(f"Unsupported routing policy '{self.routing_policy}'")
        if self.differentiator is not None:
            self.differentiator = self.differentiator.strip() or None
        if self.health_check_id is not None:
            self.health_check_id = self.health_check_id.strip() or None
        if self.is_alias:
            if not self.alias_target or not self.alias_target.strip():
                raise ValueError("Alias target is required when Alias is enabled")
            self.alias_target = validate_hostname(self.alias_target)
            if not self.record_values:
                self.record_values = [{"value": self.alias_target}]
        else:
            self.alias_target = None
            self.record_values = validate_record_values(self.record_type, self.record_values)
        return self


class DnsRecordUpdate(BaseModel):
    record_name: Optional[str] = Field(default=None, max_length=253)
    record_type: Optional[RecordTypeLiteral] = None
    ttl: Optional[int] = Field(default=None, ge=0, le=2147483647)
    record_values: Optional[List[Dict[str, Any]]] = Field(default=None, max_length=100)
    routing_policy: Optional[RoutingPolicyLiteral] = None
    differentiator: Optional[str] = Field(default=None, max_length=128)
    is_alias: Optional[bool] = None
    alias_target: Optional[str] = Field(default=None, max_length=255)
    health_check_id: Optional[str] = Field(default=None, max_length=64)
    evaluate_target_health: Optional[bool] = None
    is_protected: Optional[bool] = None


class DnsRecordProtectionUpdate(BaseModel):
    is_protected: bool


class DnsRecordRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    record_id: str
    zone_id: str
    record_name: str
    record_type: RecordTypeLiteral
    ttl: int
    record_values: List[Dict[str, Any]]
    display_values: List[str]
    routing_policy: str
    differentiator: Optional[str] = None
    is_alias: bool = False
    alias_target: Optional[str] = None
    health_check_id: Optional[str] = None
    evaluate_target_health: bool = False
    is_protected: bool = False
    is_system: bool = False
    created_at: datetime
    updated_at: datetime


class DnsRecordListResponse(BaseModel):
    items: List[DnsRecordRead]
    total: int
    page: int
    page_size: int
    total_pages: int


class DnsRecordBulkDeleteRequest(BaseModel):
    record_ids: List[str] = Field(..., min_length=1, max_length=100)


class DnsRecordBulkTtlRequest(BaseModel):
    record_ids: List[str] = Field(..., min_length=1, max_length=100)
    ttl: int = Field(..., ge=0, le=2147483647)


class BindImportRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=500000)
    conflict_mode: Literal["skip", "overwrite"] = "skip"


class BindPreviewRecord(BaseModel):
    line: int
    record_name: str
    record_type: RecordTypeLiteral
    ttl: int
    record_values: List[Dict[str, Any]]
    display_values: List[str]
    conflict: bool = False
    existing_record_id: Optional[str] = None


class BindImportIssue(BaseModel):
    line: int
    raw: str
    message: str


class BindImportPreviewResponse(BaseModel):
    zone_id: str
    domain_name: str
    valid_records: List[BindPreviewRecord]
    errors: List[BindImportIssue]
    warnings: List[BindImportIssue]
    conflict_count: int


class BindImportCommitResponse(BaseModel):
    created_count: int
    updated_count: int
    skipped_count: int
    error_count: int
    errors: List[BindImportIssue]
