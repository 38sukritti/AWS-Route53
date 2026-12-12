import { apiRequest, getApiUrl } from "@/services/api";
import {
  HostedZone,
  HostedZoneCreatePayload,
  HostedZoneListResponse,
  HostedZoneQueryParams,
  HostedZoneUpdatePayload,
} from "@/types/hosted-zone";

export const hostedZonesService = {
  list(params: HostedZoneQueryParams = {}): Promise<HostedZoneListResponse> {
    const query = new URLSearchParams();
    if (params.search) query.set("search", params.search);
    if (params.zone_type) query.set("zone_type", params.zone_type);
    if (params.sort_by) query.set("sort_by", params.sort_by);
    if (params.sort_order) query.set("sort_order", params.sort_order);
    if (params.page) query.set("page", String(params.page));
    if (params.page_size) query.set("page_size", String(params.page_size));

    const qs = query.toString();
    return apiRequest<HostedZoneListResponse>(`/api/hosted-zones${qs ? `?${qs}` : ""}`);
  },

  get(zoneId: string): Promise<HostedZone> {
    return apiRequest<HostedZone>(`/api/hosted-zones/${encodeURIComponent(zoneId)}`);
  },

  create(payload: HostedZoneCreatePayload): Promise<HostedZone> {
    return apiRequest<HostedZone>("/api/hosted-zones", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  update(zoneId: string, payload: HostedZoneUpdatePayload): Promise<HostedZone> {
    return apiRequest<HostedZone>(`/api/hosted-zones/${encodeURIComponent(zoneId)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  remove(zoneId: string): Promise<void> {
    return apiRequest<void>(`/api/hosted-zones/${encodeURIComponent(zoneId)}`, {
      method: "DELETE",
    });
  },

  bulkDelete(zoneIds: string[]): Promise<{ affected_count: number; message: string }> {
    return apiRequest<{ affected_count: number; message: string }>("/api/hosted-zones/bulk-delete", {
      method: "POST",
      body: JSON.stringify({ zone_ids: zoneIds }),
    });
  },

  async downloadExport(zoneId: string, domainName: string, format: "json" | "bind"): Promise<void> {
    const url = getApiUrl(`/api/hosted-zones/${encodeURIComponent(zoneId)}/export?format=${format}`);
    const response = await fetch(url, { credentials: "include" });
    if (!response.ok) {
      throw new Error(`Export failed with status ${response.status}`);
    }
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = format === "bind" ? `${domainName}.zone` : `${domainName}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
  },
};
