import { apiRequest } from "@/services/api";
import {
  BindImportCommitResponse,
  BindImportPreviewResponse,
  BulkActionResponse,
  DnsRecord,
  DnsRecordCreatePayload,
  DnsRecordListResponse,
  DnsRecordQueryParams,
  DnsRecordUpdatePayload,
} from "@/types/dns-record";

export const dnsRecordsService = {
  list(zoneId: string, params: DnsRecordQueryParams = {}): Promise<DnsRecordListResponse> {
    const query = new URLSearchParams();
    if (params.search) query.set("search", params.search);
    if (params.record_type) query.set("record_type", params.record_type);
    if (params.routing_policy) query.set("routing_policy", params.routing_policy);
    if (params.sort_by) query.set("sort_by", params.sort_by);
    if (params.sort_order) query.set("sort_order", params.sort_order);
    if (params.page) query.set("page", String(params.page));
    if (params.page_size) query.set("page_size", String(params.page_size));

    const qs = query.toString();
    return apiRequest<DnsRecordListResponse>(
      `/api/hosted-zones/${encodeURIComponent(zoneId)}/records${qs ? `?${qs}` : ""}`
    );
  },

  get(zoneId: string, recordId: string): Promise<DnsRecord> {
    return apiRequest<DnsRecord>(
      `/api/hosted-zones/${encodeURIComponent(zoneId)}/records/${encodeURIComponent(recordId)}`
    );
  },

  create(zoneId: string, payload: DnsRecordCreatePayload): Promise<DnsRecord> {
    return apiRequest<DnsRecord>(`/api/hosted-zones/${encodeURIComponent(zoneId)}/records`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  update(
    zoneId: string,
    recordId: string,
    payload: DnsRecordUpdatePayload
  ): Promise<DnsRecord> {
    return apiRequest<DnsRecord>(
      `/api/hosted-zones/${encodeURIComponent(zoneId)}/records/${encodeURIComponent(recordId)}`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      }
    );
  },

  remove(zoneId: string, recordId: string): Promise<void> {
    return apiRequest<void>(
      `/api/hosted-zones/${encodeURIComponent(zoneId)}/records/${encodeURIComponent(recordId)}`,
      {
        method: "DELETE",
      }
    );
  },

  updateProtection(zoneId: string, recordId: string, isProtected: boolean): Promise<DnsRecord> {
    return apiRequest<DnsRecord>(
      `/api/hosted-zones/${encodeURIComponent(zoneId)}/records/${encodeURIComponent(recordId)}/protection`,
      {
        method: "PATCH",
        body: JSON.stringify({ is_protected: isProtected }),
      }
    );
  },

  bulkDelete(zoneId: string, recordIds: string[]): Promise<BulkActionResponse> {
    return apiRequest<BulkActionResponse>(
      `/api/hosted-zones/${encodeURIComponent(zoneId)}/records/bulk-delete`,
      {
        method: "POST",
        body: JSON.stringify({ record_ids: recordIds }),
      }
    );
  },

  bulkUpdateTtl(zoneId: string, recordIds: string[], ttl: number): Promise<BulkActionResponse> {
    return apiRequest<BulkActionResponse>(
      `/api/hosted-zones/${encodeURIComponent(zoneId)}/records/bulk-ttl`,
      {
        method: "POST",
        body: JSON.stringify({ record_ids: recordIds, ttl }),
      }
    );
  },

  previewBindImport(zoneId: string, content: string): Promise<BindImportPreviewResponse> {
    return apiRequest<BindImportPreviewResponse>(
      `/api/hosted-zones/${encodeURIComponent(zoneId)}/records/import/preview`,
      {
        method: "POST",
        body: JSON.stringify({ content }),
      }
    );
  },

  commitBindImport(
    zoneId: string,
    content: string,
    conflictMode: "skip" | "overwrite"
  ): Promise<BindImportCommitResponse> {
    return apiRequest<BindImportCommitResponse>(
      `/api/hosted-zones/${encodeURIComponent(zoneId)}/records/import/commit`,
      {
        method: "POST",
        body: JSON.stringify({ content, conflict_mode: conflictMode }),
      }
    );
  },
};
