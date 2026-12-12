from typing import Literal, Optional
from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.database import get_db
from app.models.user import User
from app.schemas.dns_record import (
    BindImportCommitResponse,
    BindImportPreviewResponse,
    BindImportRequest,
    DnsRecordBulkDeleteRequest,
    DnsRecordBulkTtlRequest,
    DnsRecordCreate,
    DnsRecordListResponse,
    DnsRecordProtectionUpdate,
    DnsRecordRead,
    DnsRecordUpdate,
    RecordTypeLiteral,
    RoutingPolicyLiteral,
)
from app.schemas.hosted_zone import BulkActionResponse
from app.services.dns_record_service import DnsRecordService

router = APIRouter(prefix="/api/hosted-zones/{zone_id}/records", tags=["DNS Records"])


@router.get("", response_model=DnsRecordListResponse, status_code=status.HTTP_200_OK)
def list_dns_records(
    zone_id: str,
    search: Optional[str] = Query(default=None, max_length=255),
    record_type: Optional[RecordTypeLiteral] = Query(default=None),
    routing_policy: Optional[RoutingPolicyLiteral] = Query(default=None),
    sort_by: Literal[
        "record_name",
        "record_type",
        "ttl",
        "routing_policy",
        "differentiator",
        "is_alias",
        "health_check_id",
        "evaluate_target_health",
        "record_id",
        "is_protected",
        "created_at",
        "updated_at",
    ] = Query(default="record_name"),
    sort_order: Literal["asc", "desc"] = Query(default="asc"),
    page: int = Query(default=1, ge=1, le=10000),
    page_size: int = Query(default=25, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DnsRecordListResponse:
    return DnsRecordService(db).list_records(
        zone_id=zone_id,
        user=current_user,
        search=search,
        record_type=record_type,
        routing_policy=routing_policy,
        sort_by=sort_by,
        sort_order=sort_order,
        page=page,
        page_size=page_size,
    )


@router.post("", response_model=DnsRecordRead, status_code=status.HTTP_201_CREATED)
def create_dns_record(
    zone_id: str,
    payload: DnsRecordCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DnsRecordRead:
    return DnsRecordService(db).create_record(zone_id=zone_id, payload=payload, user=current_user)


@router.post("/bulk-delete", response_model=BulkActionResponse, status_code=status.HTTP_200_OK)
def bulk_delete_dns_records(
    zone_id: str,
    payload: DnsRecordBulkDeleteRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BulkActionResponse:
    deleted = DnsRecordService(db).bulk_delete_records(
        zone_id=zone_id,
        record_ids=payload.record_ids,
        user=current_user,
    )
    return BulkActionResponse(affected_count=deleted, message=f"Deleted {deleted} DNS record(s)")


@router.post("/bulk-ttl", response_model=BulkActionResponse, status_code=status.HTTP_200_OK)
def bulk_update_dns_record_ttl(
    zone_id: str,
    payload: DnsRecordBulkTtlRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BulkActionResponse:
    updated = DnsRecordService(db).bulk_update_ttl(
        zone_id=zone_id,
        record_ids=payload.record_ids,
        ttl=payload.ttl,
        user=current_user,
    )
    return BulkActionResponse(affected_count=updated, message=f"Updated TTL for {updated} DNS record(s)")


@router.post("/import/preview", response_model=BindImportPreviewResponse, status_code=status.HTTP_200_OK)
def preview_bind_import(
    zone_id: str,
    payload: BindImportRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BindImportPreviewResponse:
    return DnsRecordService(db).preview_bind_import(
        zone_id=zone_id,
        content=payload.content,
        user=current_user,
    )


@router.post("/import/commit", response_model=BindImportCommitResponse, status_code=status.HTTP_200_OK)
def commit_bind_import(
    zone_id: str,
    payload: BindImportRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BindImportCommitResponse:
    return DnsRecordService(db).commit_bind_import(
        zone_id=zone_id,
        content=payload.content,
        conflict_mode=payload.conflict_mode,
        user=current_user,
    )


@router.get("/{record_id}", response_model=DnsRecordRead, status_code=status.HTTP_200_OK)
def get_dns_record(
    zone_id: str,
    record_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DnsRecordRead:
    return DnsRecordService(db).get_record(zone_id=zone_id, record_id=record_id, user=current_user)


@router.put("/{record_id}", response_model=DnsRecordRead, status_code=status.HTTP_200_OK)
def update_dns_record(
    zone_id: str,
    record_id: str,
    payload: DnsRecordUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DnsRecordRead:
    return DnsRecordService(db).update_record(
        zone_id=zone_id, record_id=record_id, payload=payload, user=current_user
    )


@router.patch("/{record_id}/protection", response_model=DnsRecordRead, status_code=status.HTTP_200_OK)
def update_dns_record_protection(
    zone_id: str,
    record_id: str,
    payload: DnsRecordProtectionUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DnsRecordRead:
    return DnsRecordService(db).update_record_protection(
        zone_id=zone_id,
        record_id=record_id,
        is_protected=payload.is_protected,
        user=current_user,
    )


@router.delete("/{record_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_dns_record(
    zone_id: str,
    record_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    DnsRecordService(db).delete_record(zone_id=zone_id, record_id=record_id, user=current_user)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
