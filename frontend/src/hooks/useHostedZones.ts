"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/services/api";
import { hostedZonesService } from "@/services/hosted-zones.service";
import {
  HostedZone,
  HostedZoneCreatePayload,
  HostedZoneQueryParams,
  HostedZoneUpdatePayload,
} from "@/types/hosted-zone";

export function useHostedZones(initialParams: HostedZoneQueryParams = {}) {
  const [items, setItems] = useState<HostedZone[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [params, setParams] = useState<HostedZoneQueryParams>({
    search: "",
    zone_type: "",
    sort_by: "created_at",
    sort_order: "desc",
    page: 1,
    page_size: 10,
    ...initialParams,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchZones = useCallback(async (overrideParams?: HostedZoneQueryParams) => {
    const query = overrideParams || params;
    setIsLoading(true);
    setError(null);
    try {
      const res = await hostedZonesService.list(query);
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to load hosted zones";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [params]);

  useEffect(() => {
    fetchZones();
  }, [fetchZones]);

  const updateParams = useCallback((patch: Partial<HostedZoneQueryParams>) => {
    setParams((prev) => ({
      ...prev,
      ...patch,
      page: patch.page !== undefined ? patch.page : 1,
    }));
  }, []);

  const createZone = useCallback(
    async (payload: HostedZoneCreatePayload): Promise<HostedZone> => {
      const created = await hostedZonesService.create(payload);
      await fetchZones();
      return created;
    },
    [fetchZones]
  );

  const updateZone = useCallback(
    async (zoneId: string, payload: HostedZoneUpdatePayload): Promise<HostedZone> => {
      const updated = await hostedZonesService.update(zoneId, payload);
      await fetchZones();
      return updated;
    },
    [fetchZones]
  );

  const deleteZone = useCallback(
    async (zoneId: string): Promise<void> => {
      await hostedZonesService.remove(zoneId);
      const nextPage = items.length === 1 && (params.page || 1) > 1 ? (params.page || 1) - 1 : params.page;
      if (nextPage !== params.page) {
        setParams((prev) => ({ ...prev, page: nextPage }));
      } else {
        await fetchZones();
      }
    },
    [fetchZones, items.length, params.page]
  );

  return {
    items,
    total,
    totalPages,
    params,
    isLoading,
    error,
    updateParams,
    refresh: () => fetchZones(),
    createZone,
    updateZone,
    deleteZone,
  };
}
