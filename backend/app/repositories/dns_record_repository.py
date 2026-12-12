from typing import List, Optional, Tuple
from sqlalchemy import asc, desc, or_
from sqlalchemy.orm import Session

from app.models.dns_record import DnsRecord


class DnsRecordRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_record_id(self, record_id: str) -> Optional[DnsRecord]:
        return self.db.query(DnsRecord).filter(DnsRecord.record_id == record_id).first()

    def get_by_zone_name_type(
        self,
        hosted_zone_id: int,
        record_name: str,
        record_type: str,
    ) -> Optional[DnsRecord]:
        return (
            self.db.query(DnsRecord)
            .filter(
                DnsRecord.hosted_zone_id == hosted_zone_id,
                DnsRecord.record_name == record_name,
                DnsRecord.record_type == record_type,
            )
            .first()
        )

    def list_for_zone(
        self,
        hosted_zone_id: int,
        search: Optional[str] = None,
        record_type: Optional[str] = None,
        routing_policy: Optional[str] = None,
        sort_by: str = "record_name",
        sort_order: str = "asc",
        page: int = 1,
        page_size: int = 25,
    ) -> Tuple[List[DnsRecord], int]:
        query = self.db.query(DnsRecord).filter(DnsRecord.hosted_zone_id == hosted_zone_id)

        if search:
            term = f"%{search.strip()}%"
            query = query.filter(
                or_(
                    DnsRecord.record_name.ilike(term),
                    DnsRecord.record_id.ilike(term),
                    DnsRecord.differentiator.ilike(term),
                    DnsRecord.health_check_id.ilike(term),
                    DnsRecord.alias_target.ilike(term),
                )
            )

        if record_type:
            query = query.filter(DnsRecord.record_type == record_type.upper())

        if routing_policy:
            query = query.filter(DnsRecord.routing_policy == routing_policy)

        total = query.count()

        sort_columns = {
            "record_name": DnsRecord.record_name,
            "record_type": DnsRecord.record_type,
            "ttl": DnsRecord.ttl,
            "routing_policy": DnsRecord.routing_policy,
            "differentiator": DnsRecord.differentiator,
            "is_alias": DnsRecord.is_alias,
            "health_check_id": DnsRecord.health_check_id,
            "evaluate_target_health": DnsRecord.evaluate_target_health,
            "record_id": DnsRecord.record_id,
            "is_protected": DnsRecord.is_protected,
            "created_at": DnsRecord.created_at,
            "updated_at": DnsRecord.updated_at,
        }
        sort_col = sort_columns.get(sort_by, DnsRecord.record_name)
        order_fn = desc if sort_order.lower() == "desc" else asc

        items = (
            query.order_by(order_fn(sort_col), asc(DnsRecord.record_type), asc(DnsRecord.id))
            .offset((page - 1) * page_size)
            .limit(page_size)
            .all()
        )

        return items, total

    def list_all_for_zone(self, hosted_zone_id: int) -> List[DnsRecord]:
        return (
            self.db.query(DnsRecord)
            .filter(DnsRecord.hosted_zone_id == hosted_zone_id)
            .order_by(asc(DnsRecord.record_name), asc(DnsRecord.record_type))
            .all()
        )

    def create(self, record: DnsRecord) -> DnsRecord:
        self.db.add(record)
        self.db.commit()
        self.db.refresh(record)
        return record

    def update(self, record: DnsRecord) -> DnsRecord:
        self.db.add(record)
        self.db.commit()
        self.db.refresh(record)
        return record

    def delete(self, record: DnsRecord) -> None:
        self.db.delete(record)
        self.db.commit()
