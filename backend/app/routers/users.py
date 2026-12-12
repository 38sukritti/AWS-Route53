from typing import Dict
from fastapi import APIRouter, Depends, status
from sqlalchemy import desc, func
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.database import get_db
from app.models.dns_record import DnsRecord
from app.models.hosted_zone import HostedZone
from app.models.user import User
from app.schemas.user import DashboardStats, RecentActivityItem, RecentZoneSummary
from app.utils.validators import SUPPORTED_RECORD_TYPES

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/stats", response_model=DashboardStats, status_code=status.HTTP_200_OK)
def get_dashboard_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DashboardStats:
    total_zones = (
        db.query(func.count(HostedZone.id))
        .filter(HostedZone.user_id == current_user.id)
        .scalar()
        or 0
    )
    public_zones = (
        db.query(func.count(HostedZone.id))
        .filter(HostedZone.user_id == current_user.id, HostedZone.zone_type == "PUBLIC")
        .scalar()
        or 0
    )
    private_zones = (
        db.query(func.count(HostedZone.id))
        .filter(HostedZone.user_id == current_user.id, HostedZone.zone_type == "PRIVATE")
        .scalar()
        or 0
    )

    type_rows = (
        db.query(DnsRecord.record_type, func.count(DnsRecord.id))
        .join(HostedZone, DnsRecord.hosted_zone_id == HostedZone.id)
        .filter(HostedZone.user_id == current_user.id)
        .group_by(DnsRecord.record_type)
        .all()
    )
    record_type_counts: Dict[str, int] = {rtype: 0 for rtype in SUPPORTED_RECORD_TYPES}
    total_records = 0
    for rtype, count in type_rows:
        record_type_counts[rtype] = int(count)
        total_records += int(count)

    recent_rows = (
        db.query(HostedZone, func.count(DnsRecord.id).label("rec_count"))
        .outerjoin(DnsRecord, HostedZone.id == DnsRecord.hosted_zone_id)
        .filter(HostedZone.user_id == current_user.id)
        .group_by(HostedZone.id)
        .order_by(desc(HostedZone.created_at))
        .limit(5)
        .all()
    )
    recent_zones = [
        RecentZoneSummary(
            zone_id=zone.zone_id,
            domain_name=zone.domain_name,
            zone_type=zone.zone_type,
            record_count=int(rec_count),
            created_at=zone.created_at,
        )
        for zone, rec_count in recent_rows
    ]

    recent_records = (
        db.query(DnsRecord, HostedZone)
        .join(HostedZone, DnsRecord.hosted_zone_id == HostedZone.id)
        .filter(HostedZone.user_id == current_user.id)
        .order_by(desc(DnsRecord.updated_at))
        .limit(6)
        .all()
    )

    activity_items: list[RecentActivityItem] = []
    for zone, _ in recent_rows:
        action = "Updated" if zone.updated_at > zone.created_at else "Created"
        activity_items.append(
            RecentActivityItem(
                resource_type="Hosted Zone",
                resource_name=zone.domain_name,
                action=action,
                detail=f"{zone.zone_type} zone ({zone.zone_id})",
                zone_id=zone.zone_id,
                timestamp=zone.updated_at,
            )
        )
    for rec, zone in recent_records:
        action = "Updated" if rec.updated_at > rec.created_at else "Created"
        activity_items.append(
            RecentActivityItem(
                resource_type="DNS Record",
                resource_name=rec.record_name,
                action=action,
                detail=f"{rec.record_type} · TTL {rec.ttl}s",
                zone_id=zone.zone_id,
                timestamp=rec.updated_at,
            )
        )

    activity_items.sort(key=lambda item: item.timestamp, reverse=True)

    return DashboardStats(
        total_hosted_zones=int(total_zones),
        public_hosted_zones=int(public_zones),
        private_hosted_zones=int(private_zones),
        total_dns_records=total_records,
        record_type_counts=record_type_counts,
        recent_zones=recent_zones,
        recent_activity=activity_items[:8],
    )
