export interface RegisteredDomain {
  domain_id: string;
  domain_name: string;
  status: string;
  registration_years: number;
  auto_renew: boolean;
  transfer_lock: boolean;
  privacy_protection: boolean;
  contact_email: string;
  hosted_zone_id: string;
  expires_at: string;
  created_at: string;
  updated_at: string;
}

export interface DomainCreatePayload {
  domain_name: string;
  registration_years: number;
  auto_renew: boolean;
  transfer_lock: boolean;
  privacy_protection: boolean;
  contact_email?: string;
  create_hosted_zone: boolean;
}

export interface DomainUpdatePayload {
  auto_renew?: boolean;
  transfer_lock?: boolean;
  privacy_protection?: boolean;
  contact_email?: string;
  extend_years?: number;
}

export interface DomainListResponse {
  items: RegisteredDomain[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DomainQueryParams {
  search?: string;
  sort_by?: "domain_name" | "expires_at" | "auto_renew" | "transfer_lock" | "created_at";
  sort_order?: "asc" | "desc";
  page?: number;
  page_size?: number;
}
