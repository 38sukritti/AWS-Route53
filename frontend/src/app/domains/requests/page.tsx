"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Button } from "@/components/common/Button";
import { SkeletonTable } from "@/components/common/Loading";
import { formatUtcTimestamp } from "@/lib/utils";
import { domainsService } from "@/services/domains.service";
import { RegisteredDomain } from "@/types/domain";

export default function DomainRequestsPage() {
  const [domains, setDomains] = useState<RegisteredDomain[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const load = async () => {
    setIsLoading(true);
    try {
      const res = await domainsService.list({ page_size: 25 });
      setDomains(res.items);
    } catch {
      setDomains([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <AppLayout>
      <Breadcrumbs
        items={[
          { label: "Route 53", href: "/dashboard" },
          { label: "Domains", href: "/domains" },
          { label: "Requests" },
        ]}
      />

      <div className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#d5dbdb] dark:border-[#2a3644] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold">Domain registration requests ({domains.length})</h1>
            <p className="text-xs text-[#545b64] dark:text-[#aab7b8] mt-0.5">
              Simulated domain registration and renewal operations tracked in your account.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={load} leftIcon={<RefreshCw className="h-3.5 w-3.5" />}>
              Refresh
            </Button>
            <Link href="/domains">
              <Button variant="primary" size="sm">Manage registered domains</Button>
            </Link>
          </div>
        </div>

        {isLoading ? (
          <SkeletonTable rows={4} />
        ) : domains.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#545b64] dark:text-[#aab7b8] space-y-3">
            <p>No domain registration requests yet.</p>
            <Link href="/domains">
              <Button variant="primary" size="sm">Register a domain</Button>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[#fafafa] dark:bg-[#1c2632] border-b border-[#d5dbdb] dark:border-[#2a3644] text-xs">
                  <th className="px-4 py-2.5 font-bold">Request ID</th>
                  <th className="px-4 py-2.5 font-bold">Domain name</th>
                  <th className="px-4 py-2.5 font-bold">Operation</th>
                  <th className="px-4 py-2.5 font-bold">Status</th>
                  <th className="px-4 py-2.5 font-bold">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eaeded] dark:divide-[#2a3644]">
                {domains.map((dom) => (
                  <tr key={dom.domain_id} className="hover:bg-[#f2f8fd]/60 dark:hover:bg-[#1c2632]">
                    <td className="px-4 py-2.5 font-mono text-xs">{dom.domain_id}</td>
                    <td className="px-4 py-2.5 font-semibold">{dom.domain_name}</td>
                    <td className="px-4 py-2.5 text-xs">
                      {dom.status === "Renewed" ? "Domain renewal" : "Domain registration"}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[#037f0c] dark:text-[#4ade80] font-medium">
                      Successful (Simulated)
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[#545b64] dark:text-[#aab7b8]">
                      {formatUtcTimestamp(dom.updated_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
