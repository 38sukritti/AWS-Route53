"""Idempotent database seed script for AWS Route 53 Console Clone."""
import sys
from pathlib import Path

# Ensure backend root is in sys.path when executed directly
BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import get_settings
from app.core.security import generate_record_id, generate_zone_id, hash_password
from app.database.database import SessionLocal
from app.models.dns_record import DnsRecord
from app.models.hosted_zone import HostedZone
from app.models.user import User
from app.utils.validators import SIMULATED_DEFAULT_NAMESERVERS, SIMULATED_DEFAULT_SOA


def ensure_default_zone_records(db) -> None:
    """Idempotently ensure every hosted zone has system NS and SOA apex records."""
    zones = db.query(HostedZone).all()
    for zone in zones:
        ns = (
            db.query(DnsRecord)
            .filter(
                DnsRecord.hosted_zone_id == zone.id,
                DnsRecord.record_name == zone.domain_name,
                DnsRecord.record_type == "NS",
            )
            .first()
        )
        if not ns:
            db.add(
                DnsRecord(
                    record_id=generate_record_id(),
                    hosted_zone_id=zone.id,
                    record_name=zone.domain_name,
                    record_type="NS",
                    ttl=172800,
                    routing_policy="Simple",
                    record_values=SIMULATED_DEFAULT_NAMESERVERS,
                    is_protected=True,
                    is_system=True,
                )
            )
        else:
            ns.is_system = True
            ns.is_protected = True

        soa = (
            db.query(DnsRecord)
            .filter(
                DnsRecord.hosted_zone_id == zone.id,
                DnsRecord.record_name == zone.domain_name,
                DnsRecord.record_type == "SOA",
            )
            .first()
        )
        if not soa:
            db.add(
                DnsRecord(
                    record_id=generate_record_id(),
                    hosted_zone_id=zone.id,
                    record_name=zone.domain_name,
                    record_type="SOA",
                    ttl=900,
                    routing_policy="Simple",
                    record_values=SIMULATED_DEFAULT_SOA,
                    is_protected=True,
                    is_system=True,
                )
            )


def seed_database() -> None:
    settings = get_settings()
    db = SessionLocal()
    try:
        demo_user = db.query(User).filter(User.email == settings.SEED_DEMO_EMAIL).first()
        if not demo_user:
            demo_user = User(
                username=settings.SEED_DEMO_USERNAME,
                email=settings.SEED_DEMO_EMAIL,
                hashed_password=hash_password(settings.SEED_DEMO_PASSWORD),
                aws_account_id="482910384712",
                user_type="root",
                is_active=True,
            )
            db.add(demo_user)
            db.flush()

        existing_zone_count = (
            db.query(HostedZone).filter(HostedZone.user_id == demo_user.id).count()
        )
        if existing_zone_count == 0:
            prod_zone = HostedZone(
                zone_id=generate_zone_id(),
                user_id=demo_user.id,
                domain_name="example-cloud.com",
                description="Primary production public hosted zone for web, mail, and API endpoints",
                zone_type="PUBLIC",
            )
            internal_zone = HostedZone(
                zone_id=generate_zone_id(),
                user_id=demo_user.id,
                domain_name="internal.route53.local",
                description="Private VPC service discovery hosted zone",
                zone_type="PRIVATE",
                vpc_id="vpc-0f9e8d7c6b5a43210",
                vpc_region="us-east-1",
            )
            staging_zone = HostedZone(
                zone_id=generate_zone_id(),
                user_id=demo_user.id,
                domain_name="staging-app.io",
                description="Pre-production staging environment domain",
                zone_type="PUBLIC",
            )
            db.add_all([prod_zone, internal_zone, staging_zone])
            db.flush()

            prod_records = [
                DnsRecord(
                    record_id=generate_record_id(),
                    hosted_zone_id=prod_zone.id,
                    record_name="example-cloud.com",
                    record_type="NS",
                    ttl=172800,
                    routing_policy="Simple",
                    record_values=[
                        {"value": "ns-1024.awsdns-00.org"},
                        {"value": "ns-512.awsdns-01.net"},
                        {"value": "ns-1536.awsdns-02.co.uk"},
                        {"value": "ns-2048.awsdns-03.com"},
                    ],
                ),
                DnsRecord(
                    record_id=generate_record_id(),
                    hosted_zone_id=prod_zone.id,
                    record_name="example-cloud.com",
                    record_type="A",
                    ttl=300,
                    routing_policy="Simple",
                    record_values=[
                        {"value": "52.94.236.248"},
                        {"value": "54.239.28.85"},
                    ],
                ),
                DnsRecord(
                    record_id=generate_record_id(),
                    hosted_zone_id=prod_zone.id,
                    record_name="example-cloud.com",
                    record_type="AAAA",
                    ttl=300,
                    routing_policy="Simple",
                    record_values=[{"value": "2600:1f18:22ba:8c00::1"}],
                ),
                DnsRecord(
                    record_id=generate_record_id(),
                    hosted_zone_id=prod_zone.id,
                    record_name="www.example-cloud.com",
                    record_type="CNAME",
                    ttl=300,
                    routing_policy="Simple",
                    record_values=[{"value": "example-cloud.com"}],
                ),
                DnsRecord(
                    record_id=generate_record_id(),
                    hosted_zone_id=prod_zone.id,
                    record_name="example-cloud.com",
                    record_type="MX",
                    ttl=3600,
                    routing_policy="Simple",
                    record_values=[
                        {"priority": 10, "host": "inbound-smtp.us-east-1.amazonaws.com"},
                        {"priority": 20, "host": "backup-mx.example-cloud.com"},
                    ],
                ),
                DnsRecord(
                    record_id=generate_record_id(),
                    hosted_zone_id=prod_zone.id,
                    record_name="example-cloud.com",
                    record_type="TXT",
                    ttl=300,
                    routing_policy="Simple",
                    record_values=[
                        {"value": "v=spf1 include:amazonses.com ~all"},
                        {"value": "route53-site-verification=9f8e7d6c5b4a3210"},
                    ],
                ),
                DnsRecord(
                    record_id=generate_record_id(),
                    hosted_zone_id=prod_zone.id,
                    record_name="10.236.94.52.example-cloud.com",
                    record_type="PTR",
                    ttl=300,
                    routing_policy="Simple",
                    record_values=[{"value": "edge-gw-01.example-cloud.com"}],
                ),
                DnsRecord(
                    record_id=generate_record_id(),
                    hosted_zone_id=prod_zone.id,
                    record_name="_sip._tcp.example-cloud.com",
                    record_type="SRV",
                    ttl=600,
                    routing_policy="Weighted",
                    record_values=[
                        {"priority": 10, "weight": 60, "port": 5060, "target": "sip1.example-cloud.com"},
                        {"priority": 10, "weight": 40, "port": 5060, "target": "sip2.example-cloud.com"},
                    ],
                ),
                DnsRecord(
                    record_id=generate_record_id(),
                    hosted_zone_id=prod_zone.id,
                    record_name="example-cloud.com",
                    record_type="CAA",
                    ttl=3600,
                    routing_policy="Simple",
                    record_values=[
                        {"flags": 0, "tag": "issue", "value": "amazon.com"},
                        {"flags": 0, "tag": "issuewild", "value": "letsencrypt.org"},
                    ],
                ),
            ]

            internal_records = [
                DnsRecord(
                    record_id=generate_record_id(),
                    hosted_zone_id=internal_zone.id,
                    record_name="db.internal.route53.local",
                    record_type="A",
                    ttl=60,
                    routing_policy="Simple",
                    record_values=[{"value": "10.0.14.22"}],
                ),
                DnsRecord(
                    record_id=generate_record_id(),
                    hosted_zone_id=internal_zone.id,
                    record_name="cache.internal.route53.local",
                    record_type="CNAME",
                    ttl=60,
                    routing_policy="Simple",
                    record_values=[{"value": "redis-cluster-01.internal.route53.local"}],
                ),
            ]

            staging_records = [
                DnsRecord(
                    record_id=generate_record_id(),
                    hosted_zone_id=staging_zone.id,
                    record_name="api.staging-app.io",
                    record_type="A",
                    ttl=120,
                    routing_policy="Latency",
                    record_values=[{"value": "198.51.100.42"}],
                ),
                DnsRecord(
                    record_id=generate_record_id(),
                    hosted_zone_id=staging_zone.id,
                    record_name="staging-app.io",
                    record_type="TXT",
                    ttl=300,
                    routing_policy="Simple",
                    record_values=[{"value": "env=staging"}],
                ),
            ]

            db.add_all(prod_records + internal_records + staging_records)

        # Secondary user to demonstrate/verify multi-tenant isolation
        second_user = db.query(User).filter(User.email == "devops@route53console.local").first()
        if not second_user:
            second_user = User(
                username="devops-lead",
                email="devops@route53console.local",
                hashed_password=hash_password("DevOps!Route53#2026"),
                aws_account_id="910283746501",
                user_type="iam",
                is_active=True,
            )
            db.add(second_user)
            db.flush()
            isolated_zone = HostedZone(
                zone_id=generate_zone_id(),
                user_id=second_user.id,
                domain_name="isolated-tenant.org",
                description="Secondary user hosted zone (isolated ownership)",
                zone_type="PUBLIC",
            )
            db.add(isolated_zone)
            db.flush()

        ensure_default_zone_records(db)
        db.commit()
        print("Database seeded successfully.")
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
