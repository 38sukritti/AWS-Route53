import math
from typing import Optional
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import generate_record_id, generate_zone_id
from app.models.dns_record import DnsRecord
from app.models.hosted_zone import HostedZone
from app.models.user import User
from app.repositories.hosted_zone_repository import HostedZoneRepository
from app.schemas.hosted_zone import (
    HostedZoneCreate,
    HostedZoneListResponse,
    HostedZoneRead,
    HostedZoneUpdate,
)
from app.utils.exceptions import ConflictError, ForbiddenError, NotFoundError
from app.utils.validators import SIMULATED_DEFAULT_NAMESERVERS, SIMULATED_DEFAULT_SOA


class HostedZoneService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = HostedZoneRepository(db)

    def _to_read(self, zone: HostedZone, record_count: int) -> HostedZoneRead:
        return HostedZoneRead(
            zone_id=zone.zone_id,
            domain_name=zone.domain_name,
            description=zone.description or "",
            zone_type=zone.zone_type,  # type: ignore[arg-type]
            vpc_id=zone.vpc_id,
            vpc_region=zone.vpc_region,
            record_count=record_count,
            created_at=zone.created_at,
            updated_at=zone.updated_at,
        )

    def get_owned_zone_or_raise(self, zone_id: str, user: User) -> HostedZone:
        zone = self.repo.get_by_zone_id(zone_id)
        if not zone:
            raise NotFoundError(f"Hosted zone '{zone_id}' was not found")
        if zone.user_id != user.id:
            raise ForbiddenError("You do not have permission to access this hosted zone")
        return zone

    def list_zones(
        self,
        user: User,
        search: Optional[str] = None,
        zone_type: Optional[str] = None,
        sort_by: str = "created_at",
        sort_order: str = "desc",
        page: int = 1,
        page_size: int = 10,
    ) -> HostedZoneListResponse:
        rows, total = self.repo.list_for_user(
            user_id=user.id,
            search=search,
            zone_type=zone_type,
            sort_by=sort_by,
            sort_order=sort_order,
            page=page,
            page_size=page_size,
        )
        total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1
        items = [self._to_read(zone, count) for zone, count in rows]
        return HostedZoneListResponse(
            items=items,
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )

    def get_zone(self, zone_id: str, user: User) -> HostedZoneRead:
        zone = self.get_owned_zone_or_raise(zone_id, user)
        record_count = self.repo.count_records(zone.id)
        return self._to_read(zone, record_count)

    def create_zone(self, payload: HostedZoneCreate, user: User) -> HostedZoneRead:
        existing = self.repo.get_by_user_and_domain(user.id, payload.domain_name)
        if existing:
            raise ConflictError(
                f"A hosted zone for domain '{payload.domain_name}' already exists ({existing.zone_id})"
            )

        zone_id = generate_zone_id()
        while self.repo.get_by_zone_id(zone_id) is not None:
            zone_id = generate_zone_id()

        zone = HostedZone(
            zone_id=zone_id,
            user_id=user.id,
            domain_name=payload.domain_name,
            description=payload.description or "",
            zone_type=payload.zone_type,
            vpc_id=payload.vpc_id if payload.zone_type == "PRIVATE" else None,
            vpc_region=payload.vpc_region if payload.zone_type == "PRIVATE" else None,
        )
        try:
            self.db.add(zone)
            self.db.flush()

            ns_record = DnsRecord(
                record_id=generate_record_id(),
                hosted_zone_id=zone.id,
                record_name=zone.domain_name,
                record_type="NS",
                ttl=172800,
                record_values=SIMULATED_DEFAULT_NAMESERVERS,
                routing_policy="Simple",
                is_protected=True,
                is_system=True,
            )
            soa_record = DnsRecord(
                record_id=generate_record_id(),
                hosted_zone_id=zone.id,
                record_name=zone.domain_name,
                record_type="SOA",
                ttl=900,
                record_values=SIMULATED_DEFAULT_SOA,
                routing_policy="Simple",
                is_protected=True,
                is_system=True,
            )
            self.db.add_all([ns_record, soa_record])
            self.db.commit()
            self.db.refresh(zone)
        except IntegrityError:
            self.db.rollback()
            raise ConflictError(f"A hosted zone for domain '{payload.domain_name}' already exists")

        return self._to_read(zone, 2)

    def update_zone(self, zone_id: str, payload: HostedZoneUpdate, user: User) -> HostedZoneRead:
        zone = self.get_owned_zone_or_raise(zone_id, user)

        if payload.description is not None:
            zone.description = payload.description

        if payload.zone_type is not None:
            zone.zone_type = payload.zone_type

        if zone.zone_type == "PRIVATE":
            if payload.vpc_id is not None:
                zone.vpc_id = payload.vpc_id
            elif not zone.vpc_id:
                zone.vpc_id = "vpc-0a1b2c3d4e5f67890"
            if payload.vpc_region is not None:
                zone.vpc_region = payload.vpc_region
            elif not zone.vpc_region:
                zone.vpc_region = "us-east-1"
        else:
            zone.vpc_id = None
            zone.vpc_region = None

        updated = self.repo.update(zone)
        record_count = self.repo.count_records(updated.id)
        return self._to_read(updated, record_count)

    def delete_zone(self, zone_id: str, user: User) -> None:
        zone = self.get_owned_zone_or_raise(zone_id, user)
        self.repo.delete(zone)

    def bulk_delete_zones(self, zone_ids: list[str], user: User) -> int:
        unique_ids = list(dict.fromkeys(zone_ids))
        zones = [self.get_owned_zone_or_raise(zid, user) for zid in unique_ids]
        for zone in zones:
            self.db.delete(zone)
        self.db.commit()
        return len(zones)
