from typing import Literal, Optional
from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.database import get_db
from app.models.user import User
from app.schemas.hosted_zone import (
    BulkActionResponse,
    HostedZoneBulkDeleteRequest,
    HostedZoneCreate,
    HostedZoneListResponse,
    HostedZoneRead,
    HostedZoneUpdate,
)
from app.services.dns_record_service import DnsRecordService
from app.services.hosted_zone_service import HostedZoneService

router = APIRouter(prefix="/api/hosted-zones", tags=["Hosted Zones"])


@router.get("", response_model=HostedZoneListResponse, status_code=status.HTTP_200_OK)
def list_hosted_zones(
    search: Optional[str] = Query(default=None, max_length=255),
    zone_type: Optional[Literal["PUBLIC", "PRIVATE"]] = Query(default=None),
    sort_by: Literal[
        "domain_name", "zone_id", "zone_type", "record_count", "created_at", "updated_at"
    ] = Query(default="created_at"),
    sort_order: Literal["asc", "desc"] = Query(default="desc"),
    page: int = Query(default=1, ge=1, le=10000),
    page_size: int = Query(default=10, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> HostedZoneListResponse:
    return HostedZoneService(db).list_zones(
        user=current_user,
        search=search,
        zone_type=zone_type,
        sort_by=sort_by,
        sort_order=sort_order,
        page=page,
        page_size=page_size,
    )


@router.post("", response_model=HostedZoneRead, status_code=status.HTTP_201_CREATED)
def create_hosted_zone(
    payload: HostedZoneCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> HostedZoneRead:
    return HostedZoneService(db).create_zone(payload=payload, user=current_user)


@router.post("/bulk-delete", response_model=BulkActionResponse, status_code=status.HTTP_200_OK)
def bulk_delete_hosted_zones(
    payload: HostedZoneBulkDeleteRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BulkActionResponse:
    deleted = HostedZoneService(db).bulk_delete_zones(zone_ids=payload.zone_ids, user=current_user)
    return BulkActionResponse(
        affected_count=deleted,
        message=f"Deleted {deleted} hosted zone(s)",
    )


@router.get("/{zone_id}", response_model=HostedZoneRead, status_code=status.HTTP_200_OK)
def get_hosted_zone(
    zone_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> HostedZoneRead:
    return HostedZoneService(db).get_zone(zone_id=zone_id, user=current_user)


@router.put("/{zone_id}", response_model=HostedZoneRead, status_code=status.HTTP_200_OK)
def update_hosted_zone(
    zone_id: str,
    payload: HostedZoneUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> HostedZoneRead:
    return HostedZoneService(db).update_zone(zone_id=zone_id, payload=payload, user=current_user)


@router.delete("/{zone_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_hosted_zone(
    zone_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    HostedZoneService(db).delete_zone(zone_id=zone_id, user=current_user)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/{zone_id}/export", status_code=status.HTTP_200_OK)
def export_hosted_zone(
    zone_id: str,
    format: Literal["json", "bind"] = Query(default="json"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    zone_service = HostedZoneService(db)
    record_service = DnsRecordService(db)
    zone = zone_service.get_zone(zone_id=zone_id, user=current_user)

    if format == "bind":
        bind_text = record_service.export_zone_bind(zone_id=zone_id, user=current_user)
        return Response(
            content=bind_text,
            media_type="text/plain; charset=utf-8",
            headers={
                "Content-Disposition": f'attachment; filename="{zone.domain_name}.zone"'
            },
        )

    records_page = record_service.list_records(
        zone_id=zone_id,
        user=current_user,
        page=1,
        page_size=1000,
    )
    return {
        "hosted_zone": zone.model_dump(mode="json"),
        "records": [rec.model_dump(mode="json") for rec in records_page.items],
    }
