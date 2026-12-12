from typing import List, Optional, Tuple
from sqlalchemy import asc, desc, func, or_
from sqlalchemy.orm import Session

from app.models.dns_record import DnsRecord
from app.models.hosted_zone import HostedZone


class HostedZoneRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_zone_id(self, zone_id: str) -> Optional[HostedZone]:
        return self.db.query(HostedZone).filter(HostedZone.zone_id == zone_id).first()

    def get_by_user_and_domain(self, user_id: int, domain_name: str) -> Optional[HostedZone]:
        return (
            self.db.query(HostedZone)
            .filter(HostedZone.user_id == user_id, HostedZone.domain_name == domain_name)
            .first()
        )

    def list_for_user(
        self,
        user_id: int,
        search: Optional[str] = None,
        zone_type: Optional[str] = None,
        sort_by: str = "created_at",
        sort_order: str = "desc",
        page: int = 1,
        page_size: int = 10,
    ) -> Tuple[List[Tuple[HostedZone, int]], int]:
        record_count_subq = (
            self.db.query(
                DnsRecord.hosted_zone_id.label("hz_id"),
                func.count(DnsRecord.id).label("record_count"),
            )
            .group_by(DnsRecord.hosted_zone_id)
            .subquery()
        )

        record_count_col = func.coalesce(record_count_subq.c.record_count, 0)

        query = (
            self.db.query(HostedZone, record_count_col.label("record_count"))
            .outerjoin(record_count_subq, HostedZone.id == record_count_subq.c.hz_id)
            .filter(HostedZone.user_id == user_id)
        )

        if search:
            term = f"%{search.strip()}%"
            query = query.filter(
                or_(
                    HostedZone.domain_name.ilike(term),
                    HostedZone.zone_id.ilike(term),
                    HostedZone.description.ilike(term),
                )
            )

        if zone_type in ("PUBLIC", "PRIVATE"):
            query = query.filter(HostedZone.zone_type == zone_type)

        total = query.count()

        sort_columns = {
            "domain_name": HostedZone.domain_name,
            "zone_id": HostedZone.zone_id,
            "zone_type": HostedZone.zone_type,
            "record_count": record_count_col,
            "created_at": HostedZone.created_at,
            "updated_at": HostedZone.updated_at,
        }
        sort_col = sort_columns.get(sort_by, HostedZone.created_at)
        order_fn = asc if sort_order.lower() == "asc" else desc

        rows = (
            query.order_by(order_fn(sort_col), desc(HostedZone.id))
            .offset((page - 1) * page_size)
            .limit(page_size)
            .all()
        )

        return [(row[0], int(row[1])) for row in rows], total

    def count_records(self, hosted_zone_id: int) -> int:
        return int(
            self.db.query(func.count(DnsRecord.id))
            .filter(DnsRecord.hosted_zone_id == hosted_zone_id)
            .scalar()
            or 0
        )

    def create(self, zone: HostedZone) -> HostedZone:
        self.db.add(zone)
        self.db.commit()
        self.db.refresh(zone)
        return zone

    def update(self, zone: HostedZone) -> HostedZone:
        self.db.add(zone)
        self.db.commit()
        self.db.refresh(zone)
        return zone

    def delete(self, zone: HostedZone) -> None:
        self.db.delete(zone)
        self.db.commit()
