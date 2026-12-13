import { apiRequest } from "@/services/api";
import {
  DomainCreatePayload,
  DomainListResponse,
  DomainQueryParams,
  DomainUpdatePayload,
  RegisteredDomain,
} from "@/types/domain";

export const domainsService = {
  list(params: DomainQueryParams = {}): Promise<DomainListResponse> {
    const query = new URLSearchParams();
    if (params.search) query.set("search", params.search);
    if (params.sort_by) query.set("sort_by", params.sort_by);
    if (params.sort_order) query.set("sort_order", params.sort_order);
    if (params.page) query.set("page", String(params.page));
    if (params.page_size) query.set("page_size", String(params.page_size));
    const qs = query.toString();
    return apiRequest<DomainListResponse>(`/api/domains${qs ? `?${qs}` : ""}`);
  },

  create(payload: DomainCreatePayload): Promise<RegisteredDomain> {
    return apiRequest<RegisteredDomain>("/api/domains", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  update(domainId: string, payload: DomainUpdatePayload): Promise<RegisteredDomain> {
    return apiRequest<RegisteredDomain>(`/api/domains/${encodeURIComponent(domainId)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  remove(domainId: string): Promise<void> {
    return apiRequest<void>(`/api/domains/${encodeURIComponent(domainId)}`, {
      method: "DELETE",
    });
  },
};
