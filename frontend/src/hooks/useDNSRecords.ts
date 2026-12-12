"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/services/api";
import { dnsRecordsService } from "@/services/dns-records.service";
import { hostedZonesService } from "@/services/hosted-zones.service";
import {
  DnsRecord,
  DnsRecordCreatePayload,
  DnsRecordQueryParams,
  DnsRecordUpdatePayload,
} from "@/types/dns-record";
import { HostedZone } from "@/types/hosted-zone";

export function useDNSRecords(zoneId: string) {
  const [zone, setZone] = useState<HostedZone | null>(null);
  const [records, setRecords] = useState<DnsRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [params, setParams] = useState<DnsRecordQueryParams>({
    search: "",
    record_type: "",
    routing_policy: "",
    sort_by: "record_name",
    sort_order: "asc",
    page: 1,
    page_size: 25,
  });
  const [isLoadingZone, setIsLoadingZone] = useState(true);
  const [isLoadingRecords, setIsLoadingRecords] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchZone = useCallback(async () => {
    setIsLoadingZone(true);
    setError(null);
    try {
      const data = await hostedZonesService.get(zoneId);
      setZone(data);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to load hosted zone";
      setError(msg);
      setZone(null);
    } finally {
      setIsLoadingZone(false);
    }
  }, [zoneId]);

  const fetchRecords = useCallback(async () => {
    setIsLoadingRecords(true);
    setError(null);
    try {
      const res = await dnsRecordsService.list(zoneId, params);
      setRecords(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to load DNS records";
      setError(msg);
    } finally {
      setIsLoadingRecords(false);
    }
  }, [zoneId, params]);

  useEffect(() => {
    fetchZone();
  }, [fetchZone]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const updateParams = useCallback((patch: Partial<DnsRecordQueryParams>) => {
    setParams((prev) => ({
      ...prev,
      ...patch,
      page: patch.page !== undefined ? patch.page : 1,
    }));
  }, []);

  const refreshAll = useCallback(async () => {
    await Promise.all([fetchZone(), fetchRecords()]);
  }, [fetchZone, fetchRecords]);

  const createRecord = useCallback(
    async (payload: DnsRecordCreatePayload): Promise<DnsRecord> => {
      const created = await dnsRecordsService.create(zoneId, payload);
      await refreshAll();
      return created;
    },
    [zoneId, refreshAll]
  );

  const updateRecord = useCallback(
    async (recordId: string, payload: DnsRecordUpdatePayload): Promise<DnsRecord> => {
      const updated = await dnsRecordsService.update(zoneId, recordId, payload);
      await refreshAll();
      return updated;
    },
    [zoneId, refreshAll]
  );

  const deleteRecord = useCallback(
    async (recordId: string): Promise<void> => {
      await dnsRecordsService.remove(zoneId, recordId);
      const nextPage = records.length === 1 && (params.page || 1) > 1 ? (params.page || 1) - 1 : params.page;
      if (nextPage !== params.page) {
        setParams((prev) => ({ ...prev, page: nextPage }));
        await fetchZone();
      } else {
        await refreshAll();
      }
    },
    [zoneId, records.length, params.page, fetchZone, refreshAll]
  );

  const updateRecordProtection = useCallback(
    async (recordId: string, isProtected: boolean): Promise<DnsRecord> => {
      const updated = await dnsRecordsService.updateProtection(zoneId, recordId, isProtected);
      await fetchRecords();
      return updated;
    },
    [zoneId, fetchRecords]
  );

  return {
    zone,
    records,
    total,
    totalPages,
    params,
    isLoadingZone,
    isLoadingRecords,
    error,
    updateParams,
    refreshAll,
    createRecord,
    updateRecord,
    updateRecordProtection,
    deleteRecord,
  };
}
