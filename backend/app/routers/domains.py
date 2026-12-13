import math
import secrets
from datetime import datetime, timedelta, timezone
from typing import Literal, Optional

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy import asc, desc
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.database import get_db
from app.models.domain import RegisteredDomain
from app.models.hosted_zone import HostedZone
from app.models.user import User
from app.schemas.domain import DomainCreate, DomainListResponse, DomainRead, DomainUpdate
from app.schemas.hosted_zone import HostedZoneCreate
from app.services.hosted_zone_service import HostedZoneService
from app.utils.exceptions import ConflictError, ForbiddenError, NotFoundError

router = APIRouter(prefix="/api/domains", tags=["Domains"])


def _generate_domain_id() -> str:
    return f"dom_{secrets.token_hex(6)}"


def _get_owned_domain(db: Session, domain_id: str, user: User) -> RegisteredDomain:
    domain = db.query(RegisteredDomain).filter(RegisteredDomain.domain_id == domain_id).first()
    if not domain:
        raise NotFoundError(f"Domain '{domain_id}' not found")
    if domain.user_id != user.id:
        raise ForbiddenError("You do not have permission to access this domain")
    return domain


@router.get("", response_model=DomainListResponse, status_code=status.HTTP_200_OK)
def list_domains(
    search: Optional[str] = Query(default=None, max_length=255),
    sort_by: Literal["domain_name", "expires_at", "auto_renew", "transfer_lock", "created_at"] = Query(
        default="created_at"
    ),
    sort_order: Literal["asc", "desc"] = Query(default="desc"),
    page: int = Query(default=1, ge=1, le=10000),
    page_size: int = Query(default=10, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DomainListResponse:
    query = db.query(RegisteredDomain).filter(RegisteredDomain.user_id == current_user.id)
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            (RegisteredDomain.domain_name.ilike(pattern))
            | (RegisteredDomain.domain_id.ilike(pattern))
            | (RegisteredDomain.status.ilike(pattern))
        )

    sort_col_map = {
        "domain_name": RegisteredDomain.domain_name,
        "expires_at": RegisteredDomain.expires_at,
        "auto_renew": RegisteredDomain.auto_renew,
        "transfer_lock": RegisteredDomain.transfer_lock,
        "created_at": RegisteredDomain.created_at,
    }
    col = sort_col_map.get(sort_by, RegisteredDomain.created_at)
    query = query.order_by(asc(col) if sort_order == "asc" else desc(col))

    total = query.count()
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1
    items = query.offset((page - 1) * page_size).limit(page_size).all()

    return DomainListResponse(
        items=[DomainRead.model_validate(d) for d in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.post("", response_model=DomainRead, status_code=status.HTTP_201_CREATED)
def register_domain(
    payload: DomainCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DomainRead:
    existing = (
        db.query(RegisteredDomain)
        .filter(
            RegisteredDomain.user_id == current_user.id,
            RegisteredDomain.domain_name == payload.domain_name,
        )
        .first()
    )
    if existing:
        raise ConflictError(f"Domain '{payload.domain_name}' is already registered in your account")

    linked_zone_id = ""
    existing_zone = (
        db.query(HostedZone)
        .filter(
            HostedZone.user_id == current_user.id,
            HostedZone.domain_name == payload.domain_name,
        )
        .first()
    )
    if existing_zone:
        linked_zone_id = existing_zone.zone_id
    elif payload.create_hosted_zone:
        created_zone = HostedZoneService(db).create_zone(
            HostedZoneCreate(
                domain_name=payload.domain_name,
                description=f"Auto-created hosted zone for registered domain {payload.domain_name}",
                zone_type="PUBLIC",
            ),
            current_user,
        )
        linked_zone_id = created_zone.zone_id

    expires_at = datetime.now(timezone.utc) + timedelta(days=365 * payload.registration_years)
    domain = RegisteredDomain(
        domain_id=_generate_domain_id(),
        user_id=current_user.id,
        domain_name=payload.domain_name,
        status="Registered",
        registration_years=payload.registration_years,
        auto_renew=payload.auto_renew,
        transfer_lock=payload.transfer_lock,
        privacy_protection=payload.privacy_protection,
        contact_email=payload.contact_email.strip() or current_user.email,
        hosted_zone_id=linked_zone_id,
        expires_at=expires_at,
    )
    db.add(domain)
    db.commit()
    db.refresh(domain)
    return DomainRead.model_validate(domain)


@router.get("/{domain_id}", response_model=DomainRead, status_code=status.HTTP_200_OK)
def get_domain(
    domain_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DomainRead:
    domain = _get_owned_domain(db, domain_id, current_user)
    return DomainRead.model_validate(domain)


@router.put("/{domain_id}", response_model=DomainRead, status_code=status.HTTP_200_OK)
def update_domain(
    domain_id: str,
    payload: DomainUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DomainRead:
    domain = _get_owned_domain(db, domain_id, current_user)
    if payload.auto_renew is not None:
        domain.auto_renew = payload.auto_renew
    if payload.transfer_lock is not None:
        domain.transfer_lock = payload.transfer_lock
    if payload.privacy_protection is not None:
        domain.privacy_protection = payload.privacy_protection
    if payload.contact_email is not None:
        domain.contact_email = payload.contact_email.strip() or current_user.email
    if payload.extend_years > 0:
        base_dt = domain.expires_at
        if base_dt.tzinfo is None:
            base_dt = base_dt.replace(tzinfo=timezone.utc)
        domain.expires_at = base_dt + timedelta(days=365 * payload.extend_years)
        domain.registration_years += payload.extend_years
        domain.status = "Renewed"

    db.add(domain)
    db.commit()
    db.refresh(domain)
    return DomainRead.model_validate(domain)


@router.delete("/{domain_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_domain(
    domain_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    domain = _get_owned_domain(db, domain_id, current_user)
    if domain.transfer_lock:
        raise ConflictError(
            f"Domain '{domain.domain_name}' has Transfer lock enabled. Disable Transfer lock before removing it."
        )
    db.delete(domain)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
