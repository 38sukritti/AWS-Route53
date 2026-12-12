import math
from typing import Optional
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import generate_record_id
from app.models.dns_record import DnsRecord
from app.models.hosted_zone import HostedZone
from app.models.user import User
from app.repositories.dns_record_repository import DnsRecordRepository
from app.schemas.dns_record import (
    BindImportCommitResponse,
    BindImportIssue,
    BindImportPreviewResponse,
    BindPreviewRecord,
    DnsRecordCreate,
    DnsRecordListResponse,
    DnsRecordRead,
    DnsRecordUpdate,
)
from app.services.hosted_zone_service import HostedZoneService
from app.utils.bind_parser import parse_bind_zone
from app.utils.exceptions import BadRequestError, ConflictError, NotFoundError
from app.utils.validators import (
    format_record_values_display,
    normalize_and_validate_record_name,
    validate_hostname,
    validate_record_values,
)


class DnsRecordService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = DnsRecordRepository(db)
        self.zone_service = HostedZoneService(db)

    def _to_read(self, record: DnsRecord, zone: HostedZone) -> DnsRecordRead:
        return DnsRecordRead(
            record_id=record.record_id,
            zone_id=zone.zone_id,
            record_name=record.record_name,
            record_type=record.record_type,  # type: ignore[arg-type]
            ttl=record.ttl,
            record_values=record.record_values,
            display_values=format_record_values_display(
                record.record_type,
                record.record_values,
                is_alias=record.is_alias,
                alias_target=record.alias_target,
            ),
            routing_policy=record.routing_policy,
            differentiator=record.differentiator,
            is_alias=record.is_alias,
            alias_target=record.alias_target,
            health_check_id=record.health_check_id,
            evaluate_target_health=record.evaluate_target_health,
            is_protected=record.is_protected,
            is_system=record.is_system,
            created_at=record.created_at,
            updated_at=record.updated_at,
        )

    def _get_record_in_owned_zone(
        self,
        zone_id: str,
        record_id: str,
        user: User,
    ) -> tuple[HostedZone, DnsRecord]:
        zone = self.zone_service.get_owned_zone_or_raise(zone_id, user)
        record = self.repo.get_by_record_id(record_id)
        if not record or record.hosted_zone_id != zone.id:
            raise NotFoundError(f"DNS record '{record_id}' was not found in hosted zone '{zone_id}'")
        return zone, record

    def list_records(
        self,
        zone_id: str,
        user: User,
        search: Optional[str] = None,
        record_type: Optional[str] = None,
        routing_policy: Optional[str] = None,
        sort_by: str = "record_name",
        sort_order: str = "asc",
        page: int = 1,
        page_size: int = 25,
    ) -> DnsRecordListResponse:
        zone = self.zone_service.get_owned_zone_or_raise(zone_id, user)
        items, total = self.repo.list_for_zone(
            hosted_zone_id=zone.id,
            search=search,
            record_type=record_type,
            routing_policy=routing_policy,
            sort_by=sort_by,
            sort_order=sort_order,
            page=page,
            page_size=page_size,
        )
        total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1
        return DnsRecordListResponse(
            items=[self._to_read(item, zone) for item in items],
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )

    def get_record(self, zone_id: str, record_id: str, user: User) -> DnsRecordRead:
        zone, record = self._get_record_in_owned_zone(zone_id, record_id, user)
        return self._to_read(record, zone)

    def create_record(self, zone_id: str, payload: DnsRecordCreate, user: User) -> DnsRecordRead:
        zone = self.zone_service.get_owned_zone_or_raise(zone_id, user)

        try:
            fqdn = normalize_and_validate_record_name(payload.record_name, zone.domain_name)
            if payload.is_alias:
                if not payload.alias_target:
                    raise ValueError("Alias target is required when Alias is enabled")
                alias_target = validate_hostname(payload.alias_target)
                validated_values = [{"value": alias_target}]
            else:
                alias_target = None
                validated_values = validate_record_values(payload.record_type, payload.record_values)
        except ValueError as exc:
            raise BadRequestError(str(exc))

        if payload.record_type == "CNAME" and fqdn == zone.domain_name:
            raise BadRequestError("CNAME records cannot be created at the zone apex")

        existing = self.repo.get_by_zone_name_type(zone.id, fqdn, payload.record_type)
        if existing:
            raise ConflictError(
                f"A {payload.record_type} record for '{fqdn}' already exists in this hosted zone"
            )

        record = DnsRecord(
            record_id=generate_record_id(),
            hosted_zone_id=zone.id,
            record_name=fqdn,
            record_type=payload.record_type,
            ttl=payload.ttl,
            record_values=validated_values,
            routing_policy=payload.routing_policy,
            differentiator=payload.differentiator,
            is_alias=payload.is_alias,
            alias_target=alias_target,
            health_check_id=payload.health_check_id,
            evaluate_target_health=payload.evaluate_target_health,
            is_protected=payload.is_protected,
            is_system=False,
        )
        try:
            created = self.repo.create(record)
        except IntegrityError:
            self.db.rollback()
            raise ConflictError(
                f"A {payload.record_type} record for '{fqdn}' already exists in this hosted zone"
            )

        return self._to_read(created, zone)

    def update_record(
        self,
        zone_id: str,
        record_id: str,
        payload: DnsRecordUpdate,
        user: User,
    ) -> DnsRecordRead:
        zone, record = self._get_record_in_owned_zone(zone_id, record_id, user)

        target_name = record.record_name
        if payload.record_name is not None:
            try:
                target_name = normalize_and_validate_record_name(payload.record_name, zone.domain_name)
            except ValueError as exc:
                raise BadRequestError(str(exc))

        target_type = payload.record_type or record.record_type
        target_is_alias = payload.is_alias if payload.is_alias is not None else record.is_alias
        target_alias = payload.alias_target if payload.alias_target is not None else record.alias_target
        target_values = payload.record_values if payload.record_values is not None else record.record_values

        if target_type == "CNAME" and target_name == zone.domain_name:
            raise BadRequestError("CNAME records cannot be created at the zone apex")

        try:
            if target_is_alias:
                if not target_alias or not target_alias.strip():
                    raise ValueError("Alias target is required when Alias is enabled")
                target_alias = validate_hostname(target_alias)
                validated_values = [{"value": target_alias}]
            else:
                target_alias = None
                validated_values = validate_record_values(target_type, target_values)
        except ValueError as exc:
            raise BadRequestError(str(exc))

        if target_name != record.record_name or target_type != record.record_type:
            conflict = self.repo.get_by_zone_name_type(zone.id, target_name, target_type)
            if conflict and conflict.id != record.id:
                raise ConflictError(
                    f"A {target_type} record for '{target_name}' already exists in this hosted zone"
                )

        record.record_name = target_name
        record.record_type = target_type
        record.record_values = validated_values
        record.is_alias = target_is_alias
        record.alias_target = target_alias
        if payload.ttl is not None:
            record.ttl = payload.ttl
        if payload.routing_policy is not None:
            record.routing_policy = payload.routing_policy
        if payload.differentiator is not None:
            record.differentiator = payload.differentiator.strip() or None
        if payload.health_check_id is not None:
            record.health_check_id = payload.health_check_id.strip() or None
        if payload.evaluate_target_health is not None:
            record.evaluate_target_health = payload.evaluate_target_health
        if payload.is_protected is not None:
            record.is_protected = payload.is_protected

        try:
            updated = self.repo.update(record)
        except IntegrityError:
            self.db.rollback()
            raise ConflictError(
                f"A {target_type} record for '{target_name}' already exists in this hosted zone"
            )

        return self._to_read(updated, zone)

    def update_record_protection(
        self,
        zone_id: str,
        record_id: str,
        is_protected: bool,
        user: User,
    ) -> DnsRecordRead:
        zone, record = self._get_record_in_owned_zone(zone_id, record_id, user)
        record.is_protected = is_protected
        updated = self.repo.update(record)
        return self._to_read(updated, zone)

    def delete_record(self, zone_id: str, record_id: str, user: User) -> None:
        _, record = self._get_record_in_owned_zone(zone_id, record_id, user)
        if record.is_protected:
            raise ConflictError(
                f"Record '{record.record_name}' ({record.record_type}) is protected against deletion. "
                "Disable record protection first."
            )
        self.repo.delete(record)

    def export_zone_bind(self, zone_id: str, user: User) -> str:
        zone = self.zone_service.get_owned_zone_or_raise(zone_id, user)
        records = self.repo.list_all_for_zone(zone.id)
        lines = [
            "; Exported from AWS Route 53 Console Clone (Simulated)",
            f"; Hosted Zone ID: {zone.zone_id}",
            f"; Zone Type: {zone.zone_type}",
            f"$ORIGIN {zone.domain_name}.",
            "",
        ]
        for rec in records:
            if rec.is_alias and rec.alias_target:
                lines.append(
                    f"; ALIAS {rec.record_name}. -> {rec.alias_target}. ({rec.record_type})"
                )
                continue
            display_vals = format_record_values_display(rec.record_type, rec.record_values)
            owner_name = f"{rec.record_name}."
            for val in display_vals:
                if rec.record_type in ("CNAME", "NS", "PTR"):
                    rendered = f"{val}." if not val.endswith(".") else val
                elif rec.record_type == "MX":
                    prio, host = val.split(" ", 1)
                    rendered = f"{prio} {host}." if not host.endswith(".") else val
                elif rec.record_type == "SRV":
                    parts = val.split(" ", 3)
                    target = parts[3]
                    if target != "." and not target.endswith("."):
                        target = f"{target}."
                    rendered = f"{parts[0]} {parts[1]} {parts[2]} {target}"
                else:
                    rendered = val
                lines.append(f"{owner_name:<35} {rec.ttl:<8} IN  {rec.record_type:<6} {rendered}")
        return "\n".join(lines) + "\n"

    def bulk_delete_records(self, zone_id: str, record_ids: list[str], user: User) -> int:
        unique_ids = list(dict.fromkeys(record_ids))
        records = [self._get_record_in_owned_zone(zone_id, rid, user)[1] for rid in unique_ids]
        protected = [f"{r.record_name} ({r.record_type})" for r in records if r.is_protected]
        if protected:
            raise ConflictError(
                f"Cannot delete protected record(s): {', '.join(protected)}. Disable record protection first."
            )
        for rec in records:
            self.db.delete(rec)
        self.db.commit()
        return len(records)

    def bulk_update_ttl(self, zone_id: str, record_ids: list[str], ttl: int, user: User) -> int:
        unique_ids = list(dict.fromkeys(record_ids))
        records = [self._get_record_in_owned_zone(zone_id, rid, user)[1] for rid in unique_ids]
        for rec in records:
            rec.ttl = ttl
            self.db.add(rec)
        self.db.commit()
        return len(records)

    def preview_bind_import(self, zone_id: str, content: str, user: User) -> BindImportPreviewResponse:
        zone = self.zone_service.get_owned_zone_or_raise(zone_id, user)
        parsed = parse_bind_zone(content, zone.domain_name)

        preview_records: list[BindPreviewRecord] = []
        conflict_count = 0
        for rec in parsed.records:
            existing = self.repo.get_by_zone_name_type(zone.id, rec.record_name, rec.record_type)
            is_conflict = existing is not None
            if is_conflict:
                conflict_count += 1
            preview_records.append(
                BindPreviewRecord(
                    line=rec.line,
                    record_name=rec.record_name,
                    record_type=rec.record_type,  # type: ignore[arg-type]
                    ttl=rec.ttl,
                    record_values=rec.record_values,
                    display_values=rec.display_values,
                    conflict=is_conflict,
                    existing_record_id=existing.record_id if existing else None,
                )
            )

        return BindImportPreviewResponse(
            zone_id=zone.zone_id,
            domain_name=zone.domain_name,
            valid_records=preview_records,
            errors=[BindImportIssue(line=e.line, raw=e.raw, message=e.message) for e in parsed.errors],
            warnings=[BindImportIssue(line=w.line, raw=w.raw, message=w.message) for w in parsed.warnings],
            conflict_count=conflict_count,
        )

    def commit_bind_import(
        self,
        zone_id: str,
        content: str,
        conflict_mode: str,
        user: User,
    ) -> BindImportCommitResponse:
        zone = self.zone_service.get_owned_zone_or_raise(zone_id, user)
        parsed = parse_bind_zone(content, zone.domain_name)

        created_count = 0
        updated_count = 0
        skipped_count = 0

        for rec in parsed.records:
            existing = self.repo.get_by_zone_name_type(zone.id, rec.record_name, rec.record_type)
            if existing:
                if conflict_mode == "overwrite":
                    existing.ttl = rec.ttl
                    existing.record_values = rec.record_values
                    self.db.add(existing)
                    updated_count += 1
                else:
                    skipped_count += 1
            else:
                new_rec = DnsRecord(
                    record_id=generate_record_id(),
                    hosted_zone_id=zone.id,
                    record_name=rec.record_name,
                    record_type=rec.record_type,
                    ttl=rec.ttl,
                    record_values=rec.record_values,
                    routing_policy="Simple",
                )
                self.db.add(new_rec)
                created_count += 1

        self.db.commit()
        return BindImportCommitResponse(
            created_count=created_count,
            updated_count=updated_count,
            skipped_count=skipped_count,
            error_count=len(parsed.errors),
            errors=[BindImportIssue(line=e.line, raw=e.raw, message=e.message) for e in parsed.errors],
        )
