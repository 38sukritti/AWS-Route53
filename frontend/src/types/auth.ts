export type AwsUserType = "root" | "iam";

export interface User {
  id: number;
  username: string;
  email: string;
  aws_account_id: string;
  user_type?: AwsUserType;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface LoginPayload {
  identifier: string;
  password: string;
  user_type?: AwsUserType;
  remember_me: boolean;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
  user_type?: AwsUserType;
  remember_me: boolean;
}

export interface AuthResponse {
  user: User;
  access_token: string;
  token_type: string;
  expires_at: string;
}

export interface RecentZoneSummary {
  zone_id: string;
  domain_name: string;
  zone_type: "PUBLIC" | "PRIVATE";
  record_count: number;
  created_at: string;
}

export interface RecentActivityItem {
  resource_type: string;
  resource_name: string;
  action: string;
  detail: string;
  zone_id: string;
  timestamp: string;
}

export interface DashboardStats {
  total_hosted_zones: number;
  public_hosted_zones: number;
  private_hosted_zones: number;
  total_dns_records: number;
  record_type_counts: Record<string, number>;
  recent_zones: RecentZoneSummary[];
  recent_activity: RecentActivityItem[];
}
