from datetime import datetime
from typing import Dict, List
from pydantic import BaseModel, ConfigDict


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    email: str
    aws_account_id: str
    user_type: str = "root"
    is_active: bool
    created_at: datetime
    updated_at: datetime


class RecentZoneSummary(BaseModel):
    zone_id: str
    domain_name: str
    zone_type: str
    record_count: int
    created_at: datetime


class RecentActivityItem(BaseModel):
    resource_type: str
    resource_name: str
    action: str
    detail: str
    zone_id: str
    timestamp: datetime


class DashboardStats(BaseModel):
    total_hosted_zones: int
    public_hosted_zones: int
    private_hosted_zones: int
    total_dns_records: int
    record_type_counts: Dict[str, int]
    recent_zones: List[RecentZoneSummary]
    recent_activity: List[RecentActivityItem] = []
