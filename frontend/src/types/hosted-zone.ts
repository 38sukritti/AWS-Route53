export type ZoneType = "PUBLIC" | "PRIVATE";

export interface HostedZone {
  zone_id: string;
  domain_name: string;
  description: string;
  zone_type: ZoneType;
  vpc_id: string | null;
  vpc_region: string | null;
  record_count: number;
  created_at: string;
  updated_at: string;
}

export interface HostedZoneCreatePayload {
  domain_name: string;
  description?: string;
  zone_type: ZoneType;
  vpc_id?: string | null;
  vpc_region?: string | null;
}

export interface HostedZoneUpdatePayload {
  description?: string;
  zone_type?: ZoneType;
  vpc_id?: string | null;
  vpc_region?: string | null;
}

export interface HostedZoneListResponse {
  items: HostedZone[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface HostedZoneQueryParams {
  search?: string;
  zone_type?: ZoneType | "";
  sort_by?: "domain_name" | "zone_id" | "zone_type" | "record_count" | "created_at" | "updated_at";
  sort_order?: "asc" | "desc";
  page?: number;
  page_size?: number;
}
