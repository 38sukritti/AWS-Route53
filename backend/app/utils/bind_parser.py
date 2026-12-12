import shlex
from dataclasses import dataclass
from typing import Any, Dict, List, Optional, Tuple

from app.utils.validators import (
    SUPPORTED_RECORD_TYPES,
    format_record_values_display,
    normalize_and_validate_record_name,
    validate_record_values,
)


@dataclass
class ParsedBindRecord:
    line: int
    record_name: str
    record_type: str
    ttl: int
    record_values: List[Dict[str, Any]]
    display_values: List[str]


@dataclass
class BindIssue:
    line: int
    raw: str
    message: str


@dataclass
class BindParseResult:
    records: List[ParsedBindRecord]
    errors: List[BindIssue]
    warnings: List[BindIssue]


def _strip_inline_comment(line: str) -> str:
    in_quotes = False
    escaped = False
    for idx, ch in enumerate(line):
        if escaped:
            escaped = False
            continue
        if ch == "\\":
            escaped = True
            continue
        if ch == '"':
            in_quotes = not in_quotes
        elif ch == ";" and not in_quotes:
            return line[:idx]
    return line


def _parse_rdata(record_type: str, tokens: List[str]) -> Dict[str, Any]:
    if record_type in ("A", "AAAA", "CNAME", "NS", "PTR"):
        if len(tokens) != 1:
            raise ValueError(f"{record_type} record expects a single value")
        return {"value": tokens[0]}

    if record_type == "TXT":
        if not tokens:
            raise ValueError("TXT record expects text data")
        joined = " ".join(tokens)
        return {"value": joined}

    if record_type == "MX":
        if len(tokens) != 2:
            raise ValueError("MX record expects '<priority> <mail-server>'")
        return {"priority": int(tokens[0]), "host": tokens[1]}

    if record_type == "SRV":
        if len(tokens) != 4:
            raise ValueError("SRV record expects '<priority> <weight> <port> <target>'")
        return {
            "priority": int(tokens[0]),
            "weight": int(tokens[1]),
            "port": int(tokens[2]),
            "target": tokens[3],
        }

    if record_type == "CAA":
        if len(tokens) != 3:
            raise ValueError("CAA record expects '<flags> <tag> <value>'")
        return {
            "flags": int(tokens[0]),
            "tag": tokens[1],
            "value": tokens[2],
        }

    if record_type == "SOA":
        if len(tokens) != 7:
            raise ValueError("SOA record expects '<mname> <rname> <serial> <refresh> <retry> <expire> <minimum>'")
        return {
            "mname": tokens[0],
            "rname": tokens[1],
            "serial": int(tokens[2]),
            "refresh": int(tokens[3]),
            "retry": int(tokens[4]),
            "expire": int(tokens[5]),
            "minimum": int(tokens[6]),
        }

    raise ValueError(f"Unsupported record type '{record_type}'")


def parse_bind_zone(content: str, zone_domain: str) -> BindParseResult:
    origin = zone_domain.strip().rstrip(".").lower()
    default_ttl = 300
    last_owner = origin

    grouped: Dict[Tuple[str, str], ParsedBindRecord] = {}
    errors: List[BindIssue] = []
    warnings: List[BindIssue] = []

    raw_lines = content.splitlines()
    for line_no, raw_line in enumerate(raw_lines, start=1):
        stripped_comment = _strip_inline_comment(raw_line).rstrip()
        if not stripped_comment.strip():
            continue

        trimmed = stripped_comment.strip()
        if trimmed.upper().startswith("$ORIGIN"):
            parts = trimmed.split()
            if len(parts) < 2:
                errors.append(BindIssue(line_no, raw_line.strip(), "$ORIGIN directive is missing a domain"))
            else:
                origin = parts[1].strip().rstrip(".").lower()
                last_owner = origin
            continue

        if trimmed.upper().startswith("$TTL"):
            parts = trimmed.split()
            if len(parts) < 2 or not parts[1].isdigit():
                errors.append(BindIssue(line_no, raw_line.strip(), "$TTL directive requires an integer value"))
            else:
                default_ttl = int(parts[1])
            continue

        starts_with_ws = raw_line[0].isspace()
        try:
            tokens = shlex.split(stripped_comment)
        except ValueError as exc:
            errors.append(BindIssue(line_no, raw_line.strip(), f"Malformed quotes: {exc}"))
            continue

        if not tokens:
            continue

        idx = 0
        if starts_with_ws:
            owner_raw = last_owner
        else:
            owner_raw = tokens[0]
            idx = 1

        ttl = default_ttl
        # Parse optional TTL and Class (IN/CH/HS) in either order
        while idx < len(tokens):
            tok = tokens[idx]
            upper = tok.upper()
            if tok.isdigit() and upper not in SUPPORTED_RECORD_TYPES:
                ttl = int(tok)
                idx += 1
            elif upper in ("IN", "CH", "HS"):
                idx += 1
            else:
                break

        if idx >= len(tokens):
            errors.append(BindIssue(line_no, raw_line.strip(), "Missing DNS record type"))
            continue

        rtype = tokens[idx].upper()
        rdata_tokens = tokens[idx + 1 :]

        if rtype not in SUPPORTED_RECORD_TYPES:
            errors.append(BindIssue(line_no, raw_line.strip(), f"Unsupported record type '{rtype}'"))
            continue

        # Resolve owner relative to $ORIGIN, then validate against hosted zone domain
        if owner_raw == "@":
            resolved_owner = origin
        elif owner_raw.endswith("."):
            resolved_owner = owner_raw.rstrip(".").lower()
        elif origin == zone_domain.lower() and owner_raw.lower() == origin:
            resolved_owner = origin
        elif owner_raw.lower().endswith(f".{origin}"):
            resolved_owner = owner_raw.lower()
        else:
            resolved_owner = f"{owner_raw.lower()}.{origin}"

        last_owner = resolved_owner

        if not resolved_owner == zone_domain.lower() and not resolved_owner.endswith(f".{zone_domain.lower()}"):
            errors.append(
                BindIssue(
                    line_no,
                    raw_line.strip(),
                    f"Record '{resolved_owner}' does not belong to hosted zone '{zone_domain}'",
                )
            )
            continue

        try:
            fqdn = normalize_and_validate_record_name(resolved_owner, zone_domain)
            if rtype == "CNAME" and fqdn == zone_domain.lower():
                raise ValueError("CNAME records cannot be created at the zone apex")
            rdata_item = _parse_rdata(rtype, rdata_tokens)
            validated_single = validate_record_values(rtype, [rdata_item])
        except ValueError as exc:
            errors.append(BindIssue(line_no, raw_line.strip(), str(exc)))
            continue

        key = (fqdn, rtype)
        if key in grouped:
            if rtype == "CNAME":
                errors.append(
                    BindIssue(line_no, raw_line.strip(), f"Duplicate CNAME record for '{fqdn}'")
                )
                continue
            grouped[key].record_values.extend(validated_single)
            grouped[key].display_values = format_record_values_display(rtype, grouped[key].record_values)
        else:
            grouped[key] = ParsedBindRecord(
                line=line_no,
                record_name=fqdn,
                record_type=rtype,
                ttl=ttl,
                record_values=validated_single,
                display_values=format_record_values_display(rtype, validated_single),
            )

    return BindParseResult(
        records=list(grouped.values()),
        errors=errors,
        warnings=warnings,
    )
