"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Globe, Plus } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { LoadingState } from "@/components/common/Loading";
import { hostedZonesService } from "@/services/hosted-zones.service";
import { HostedZone } from "@/types/hosted-zone";

export default function DnsRecordsIndexPage() {
  const [zones, setZones] = useState<HostedZone[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadZones = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await hostedZonesService.list({ page: 1, page_size: 50 });
      setZones(res.items);
    } catch {
      setError("Could not load hosted zones");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadZones();
  }, [loadZones]);

  return (
    <AppLayout>
      <Breadcrumbs
        items={[
          { label: "Route 53", href: "/dashboard" },
          { label: "DNS records" },
        ]}
      />

      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <h1 className="text-xl font-bold">DNS records</h1>
          <p className="text-[13px] text-[#545b64] dark:text-[#aab7b8] mt-0.5">
            Select a hosted zone to inspect, create, edit, import, or bulk-manage its DNS records.
          </p>
        </div>
        <Link href="/hosted-zones/create">
          <Button variant="primary" leftIcon={<Plus className="h-3.5 w-3.5" />}>
            Create hosted zone
          </Button>
        </Link>
      </div>

      <div className="flex-1 flex flex-col bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] overflow-hidden">
        {isLoading ? (
          <LoadingState label="Loading your hosted zones..." />
        ) : error ? (
          <div className="p-6 text-center text-sm text-[#d91515]">{error}</div>
        ) : zones.length === 0 ? (
          <EmptyState
            title="No hosted zones yet"
            description="DNS records live inside a hosted zone. Create your first hosted zone to add A, AAAA, CNAME, TXT, MX, NS, PTR, SRV, and CAA records."
            action={
              <Link href="/hosted-zones/create">
                <Button variant="primary">Create hosted zone</Button>
              </Link>
            }
          />
        ) : (
          <div className="divide-y divide-[#eaeded] dark:divide-[#2a3644]">
            {zones.map((zone) => (
              <Link
                key={zone.zone_id}
                href={`/hosted-zones/${encodeURIComponent(zone.zone_id)}`}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-[#f2f8fd] dark:hover:bg-[#1c2632] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Globe className="h-4 w-4 text-[#0972d3] dark:text-[#539fe5] shrink-0" />
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-[#0972d3] dark:text-[#539fe5] truncate">
                      {zone.domain_name}
                    </p>
                    <p className="font-mono text-xs text-[#545b64] dark:text-[#aab7b8]">
                      {zone.zone_id} · {zone.zone_type} · {zone.record_count} record(s)
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0972d3] dark:text-[#539fe5]">
                  Manage records <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
