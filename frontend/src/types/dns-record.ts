export const SUPPORTED_RECORD_TYPES = [
  "A",
  "AAAA",
  "CNAME",
  "TXT",
  "MX",
  "NS",
  "PTR",
  "SRV",
  "CAA",
  "SOA",
] as const;

export type RecordType = (typeof SUPPORTED_RECORD_TYPES)[number];

export const ROUTING_POLICIES = [
  "Simple",
  "Weighted",
  "Latency",
  "Failover",
  "Geolocation",
] as const;

export type RoutingPolicy = (typeof ROUTING_POLICIES)[number];

export type CaaTag = "issue" | "issuewild" | "iodef";

export interface SimpleRecordValue {
  value: string;
}

export interface MxRecordValue {
  priority: number;
  host: string;
}

export interface SrvRecordValue {
  priority: number;
  weight: number;
  port: number;
  target: string;
}

export interface CaaRecordValue {
  flags: number;
  tag: CaaTag;
  value: string;
}

export interface SoaRecordValue {
  mname: string;
  rname: string;
  serial: number;
  refresh: number;
  retry: number;
  expire: number;
  minimum: number;
}

export type DnsRecordValue =
  | SimpleRecordValue
  | MxRecordValue
  | SrvRecordValue
  | CaaRecordValue
  | SoaRecordValue;

export interface DnsRecord {
  record_id: string;
  zone_id: string;
  record_name: string;
  record_type: RecordType;
  ttl: number;
  record_values: DnsRecordValue[];
  display_values: string[];
  routing_policy: RoutingPolicy;
  differentiator: string;
  is_alias: boolean;
  alias_target: string;
  health_check_id: string;
  evaluate_target_health: boolean;
  is_protected: boolean;
  is_system: boolean;
  created_at: string;
  updated_at: string;
}

export interface DnsRecordCreatePayload {
  record_name: string;
  record_type: RecordType;
  ttl: number;
  record_values: DnsRecordValue[];
  routing_policy: RoutingPolicy;
  differentiator?: string;
  is_alias?: boolean;
  alias_target?: string;
  health_check_id?: string;
  evaluate_target_health?: boolean;
  is_protected?: boolean;
}

export interface DnsRecordUpdatePayload {
  record_name?: string;
  record_type?: RecordType;
  ttl?: number;
  record_values?: DnsRecordValue[];
  routing_policy?: RoutingPolicy;
  differentiator?: string;
  is_alias?: boolean;
  alias_target?: string;
  health_check_id?: string;
  evaluate_target_health?: boolean;
  is_protected?: boolean;
}

export interface DnsRecordListResponse {
  items: DnsRecord[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export type DnsRecordSortBy =
  | "record_name"
  | "record_type"
  | "ttl"
  | "routing_policy"
  | "differentiator"
  | "is_alias"
  | "health_check_id"
  | "evaluate_target_health"
  | "record_id"
  | "is_protected"
  | "created_at"
  | "updated_at";

export interface DnsRecordQueryParams {
  search?: string;
  record_type?: RecordType | "";
  routing_policy?: RoutingPolicy | "";
  sort_by?: DnsRecordSortBy;
  sort_order?: "asc" | "desc";
  page?: number;
  page_size?: number;
}

export interface BulkActionResponse {
  affected_count: number;
  message: string;
}

export interface BindPreviewRecord {
  line: number;
  record_name: string;
  record_type: RecordType;
  ttl: number;
  record_values: DnsRecordValue[];
  display_values: string[];
  conflict: boolean;
  existing_record_id: string | null;
}

export interface BindImportIssue {
  line: number;
  raw: string;
  message: string;
}

export interface BindImportPreviewResponse {
  zone_id: string;
  domain_name: string;
  valid_records: BindPreviewRecord[];
  errors: BindImportIssue[];
  warnings: BindImportIssue[];
  conflict_count: number;
}

export interface BindImportCommitResponse {
  created_count: number;
  updated_count: number;
  skipped_count: number;
  error_count: number;
  errors: BindImportIssue[];
}
