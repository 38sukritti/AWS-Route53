import ipaddress
import re
from typing import Any, Dict, List

SUPPORTED_RECORD_TYPES = ("A", "AAAA", "CNAME", "TXT", "MX", "NS", "PTR", "SRV", "CAA", "SOA")
SUPPORTED_ZONE_TYPES = ("PUBLIC", "PRIVATE")
SUPPORTED_ROUTING_POLICIES = ("Simple", "Weighted", "Latency", "Failover", "Geolocation")
SUPPORTED_CAA_TAGS = ("issue", "issuewild", "iodef")

SIMULATED_DEFAULT_NAMESERVERS = [
    {"value": "ns-1024.awsdns-00.org"},
    {"value": "ns-512.awsdns-01.net"},
    {"value": "ns-1536.awsdns-02.co.uk"},
    {"value": "ns-2048.awsdns-03.com"},
]

SIMULATED_DEFAULT_SOA = [
    {
        "mname": "ns-1024.awsdns-00.org",
        "rname": "awsdns-hostmaster.amazon.com",
        "serial": 1,
        "refresh": 7200,
        "retry": 900,
        "expire": 1209600,
        "minimum": 86400,
    }
]

_DOMAIN_LABEL_RE = re.compile(r"^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$")
_RECORD_LABEL_RE = re.compile(r"^(?:\*|[a-zA-Z0-9_](?:[a-zA-Z0-9_-]{0,61}[a-zA-Z0-9_])?)$")
_VPC_ID_RE = re.compile(r"^vpc-[0-9a-fA-F]{8,17}$")


def normalize_domain_name(name: str) -> str:
    return name.strip().rstrip(".").lower()


def validate_hosted_zone_domain(domain_name: str) -> str:
    normalized = normalize_domain_name(domain_name)
    if not normalized or len(normalized) > 253:
        raise ValueError("Domain name must be between 1 and 253 characters")
    labels = normalized.split(".")
    if len(labels) < 2:
        raise ValueError("Domain name must include a top-level domain (e.g., example.com)")
    for label in labels:
        if not _DOMAIN_LABEL_RE.match(label):
            raise ValueError(f"Invalid domain label '{label}'")
    if labels[-1].isdigit() or len(labels[-1]) < 2:
        raise ValueError("Domain name must end with a valid top-level domain")
    return normalized


def validate_hostname(hostname: str, allow_dot: bool = False) -> str:
    raw = hostname.strip()
    if allow_dot and raw == ".":
        return "."
    normalized = normalize_domain_name(raw)
    if not normalized or len(normalized) > 253:
        raise ValueError("Hostname must be between 1 and 253 characters")
    labels = normalized.split(".")
    if len(labels) < 2:
        raise ValueError("Hostname must be a valid domain name (e.g., target.example.com)")
    for idx, label in enumerate(labels):
        if idx == 0 and label.startswith("_"):
            if not _RECORD_LABEL_RE.match(label):
                raise ValueError(f"Invalid hostname label '{label}'")
        elif not _DOMAIN_LABEL_RE.match(label):
            raise ValueError(f"Invalid hostname label '{label}'")
    return normalized


def normalize_and_validate_record_name(record_name: str, zone_domain: str) -> str:
    raw = record_name.strip().rstrip(".").lower()
    zone_norm = normalize_domain_name(zone_domain)

    if raw in ("", "@"):
        return zone_norm

    if raw == zone_norm:
        fqdn = zone_norm
    elif raw.endswith(f".{zone_norm}"):
        fqdn = raw
    else:
        fqdn = f"{raw}.{zone_norm}"

    if len(fqdn) > 253:
        raise ValueError("Record name exceeds maximum DNS length of 253 characters")

    # Validate subdomain prefix labels if any
    prefix = fqdn[: -len(zone_norm)].rstrip(".")
    if prefix:
        prefix_labels = prefix.split(".")
        for idx, label in enumerate(prefix_labels):
            if label == "*" and idx != 0:
                raise ValueError("Wildcard '*' is only allowed as the leftmost label")
            if not _RECORD_LABEL_RE.match(label):
                raise ValueError(f"Invalid DNS record label '{label}'")
    return fqdn


def validate_vpc_id(vpc_id: str | None) -> str | None:
    if vpc_id is None or vpc_id.strip() == "":
        return None
    cleaned = vpc_id.strip()
    if not _VPC_ID_RE.match(cleaned):
        raise ValueError("VPC ID must match AWS format (e.g., vpc-0a1b2c3d4e5f67890)")
    return cleaned


def validate_record_values(record_type: str, values: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    if record_type not in SUPPORTED_RECORD_TYPES:
        raise ValueError(f"Unsupported record type '{record_type}'")
    if not values or not isinstance(values, list):
        raise ValueError("At least one record value is required")
    if len(values) > 100:
        raise ValueError("Cannot exceed 100 values in a single record set")

    normalized_values: List[Dict[str, Any]] = []

    for idx, item in enumerate(values, start=1):
        if not isinstance(item, dict):
            raise ValueError(f"Record value #{idx} must be an object")

        if record_type == "A":
            raw_ip = str(item.get("value", "")).strip()
            try:
                ip = ipaddress.IPv4Address(raw_ip)
            except ipaddress.AddressValueError:
                raise ValueError(f"Value #{idx} '{raw_ip}' is not a valid IPv4 address")
            normalized_values.append({"value": str(ip)})

        elif record_type == "AAAA":
            raw_ip = str(item.get("value", "")).strip()
            try:
                ip = ipaddress.IPv6Address(raw_ip)
            except ipaddress.AddressValueError:
                raise ValueError(f"Value #{idx} '{raw_ip}' is not a valid IPv6 address")
            normalized_values.append({"value": str(ip)})

        elif record_type in ("CNAME", "NS", "PTR"):
            raw_host = str(item.get("value", "")).strip()
            if record_type == "CNAME" and len(values) > 1:
                raise ValueError("CNAME records can only have a single target value")
            host = validate_hostname(raw_host)
            normalized_values.append({"value": host})

        elif record_type == "TXT":
            raw_txt = str(item.get("value", "")).strip()
            if not raw_txt:
                raise ValueError(f"TXT value #{idx} cannot be empty")
            if len(raw_txt) > 4096:
                raise ValueError(f"TXT value #{idx} exceeds 4096 characters")
            normalized_values.append({"value": raw_txt})

        elif record_type == "MX":
            priority = item.get("priority")
            host = str(item.get("host", "")).strip()
            if priority is None or isinstance(priority, bool):
                raise ValueError(f"MX value #{idx} requires a numeric priority (0-65535)")
            try:
                prio_int = int(priority)
            except (TypeError, ValueError):
                raise ValueError(f"MX value #{idx} priority must be an integer")
            if not (0 <= prio_int <= 65535):
                raise ValueError(f"MX value #{idx} priority must be between 0 and 65535")
            validated_host = validate_hostname(host)
            normalized_values.append({"priority": prio_int, "host": validated_host})

        elif record_type == "SRV":
            for field_name, min_v, max_v in (
                ("priority", 0, 65535),
                ("weight", 0, 65535),
                ("port", 1, 65535),
            ):
                val = item.get(field_name)
                if val is None or isinstance(val, bool):
                    raise ValueError(f"SRV value #{idx} requires '{field_name}'")
                try:
                    num = int(val)
                except (TypeError, ValueError):
                    raise ValueError(f"SRV value #{idx} '{field_name}' must be an integer")
                if not (min_v <= num <= max_v):
                    raise ValueError(f"SRV value #{idx} '{field_name}' must be between {min_v} and {max_v}")
            target = validate_hostname(str(item.get("target", "")), allow_dot=True)
            normalized_values.append(
                {
                    "priority": int(item["priority"]),
                    "weight": int(item["weight"]),
                    "port": int(item["port"]),
                    "target": target,
                }
            )

        elif record_type == "CAA":
            flags = item.get("flags")
            tag = str(item.get("tag", "")).strip().lower()
            val = str(item.get("value", "")).strip()
            if flags is None or isinstance(flags, bool):
                raise ValueError(f"CAA value #{idx} requires numeric flags (0-255)")
            try:
                flags_int = int(flags)
            except (TypeError, ValueError):
                raise ValueError(f"CAA value #{idx} flags must be an integer")
            if not (0 <= flags_int <= 255):
                raise ValueError(f"CAA value #{idx} flags must be between 0 and 255")
            if tag not in SUPPORTED_CAA_TAGS:
                raise ValueError(f"CAA value #{idx} tag must be one of {', '.join(SUPPORTED_CAA_TAGS)}")
            if not val or len(val) > 512:
                raise ValueError(f"CAA value #{idx} value must be between 1 and 512 characters")
            normalized_values.append({"flags": flags_int, "tag": tag, "value": val})

        elif record_type == "SOA":
            if len(values) > 1:
                raise ValueError("SOA records can only have a single value")
            mname = validate_hostname(str(item.get("mname", "")))
            rname = validate_hostname(str(item.get("rname", "")))
            parsed_ints: Dict[str, int] = {}
            for field_name, min_v in (
                ("serial", 0),
                ("refresh", 1),
                ("retry", 1),
                ("expire", 1),
                ("minimum", 0),
            ):
                raw_num = item.get(field_name)
                if raw_num is None or isinstance(raw_num, bool):
                    raise ValueError(f"SOA value requires '{field_name}'")
                try:
                    num = int(raw_num)
                except (TypeError, ValueError):
                    raise ValueError(f"SOA '{field_name}' must be an integer")
                if num < min_v or num > 2147483647:
                    raise ValueError(f"SOA '{field_name}' must be between {min_v} and 2147483647")
                parsed_ints[field_name] = num
            normalized_values.append(
                {
                    "mname": mname,
                    "rname": rname,
                    **parsed_ints,
                }
            )

    return normalized_values


def format_record_values_display(
    record_type: str,
    values: List[Dict[str, Any]],
    is_alias: bool = False,
    alias_target: str | None = None,
) -> List[str]:
    if is_alias and alias_target:
        return [alias_target]
    formatted: List[str] = []
    for item in values:
        if record_type == "MX":
            formatted.append(f"{item.get('priority')} {item.get('host')}")
        elif record_type == "SRV":
            formatted.append(
                f"{item.get('priority')} {item.get('weight')} {item.get('port')} {item.get('target')}"
            )
        elif record_type == "CAA":
            formatted.append(f"{item.get('flags')} {item.get('tag')} \"{item.get('value')}\"")
        elif record_type == "SOA":
            formatted.append(
                f"{item.get('mname')}. {item.get('rname')}. "
                f"{item.get('serial')} {item.get('refresh')} {item.get('retry')} "
                f"{item.get('expire')} {item.get('minimum')}"
            )
        elif record_type == "TXT":
            val = str(item.get("value", ""))
            if val.startswith('"') and val.endswith('"'):
                formatted.append(val)
            else:
                formatted.append(f'"{val}"')
        else:
            formatted.append(str(item.get("value", "")))
    return formatted
