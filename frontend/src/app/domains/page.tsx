"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Info, Search } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Button } from "@/components/common/Button";

export default function DomainsPage() {
  const [filterText, setFilterText] = useState("");

  return (
    <AppLayout>
      <Breadcrumbs
        items={[
          { label: "Route 53", href: "/dashboard" },
          { label: "Registered domains" },
        ]}
      />

      <div className="space-y-4">
        <div className="p-4 bg-[#f2f8fd] dark:bg-[#132436] border border-[#0972d3]/40 rounded-[6px] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5">
            <Info className="h-4 w-4 text-[#0972d3] dark:text-[#539fe5] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-[#16191f] dark:text-white">
                Domain registration is simulated in this environment
              </p>
              <p className="text-[#545b64] dark:text-[#aab7b8] mt-0.5">
                Real ICANN domain purchasing and billing are mocked per the assignment specification. Manage your simulated domains directly inside Hosted zones.
              </p>
            </div>
          </div>
          <Link href="/hosted-zones/create">
            <Button variant="secondary" size="sm">
              Create hosted zone
            </Button>
          </Link>
        </div>

        <div className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-[#d5dbdb] dark:border-[#2a3644] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-baseline gap-2">
              <h1 className="text-lg font-bold">Registered domains</h1>
              <span className="text-xs font-semibold text-[#0972d3] dark:text-[#539fe5]">
                Simulated
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link href="/hosted-zones">
                <Button variant="secondary" size="md">
                  View hosted zones
                </Button>
              </Link>
              <Link href="/hosted-zones/create">
                <Button variant="primary" size="md">
                  Create hosted zone
                </Button>
              </Link>
            </div>
          </div>

          <div className="px-4 sm:px-5 py-3 border-b border-[#eaeded] dark:border-[#2a3644]">
            <div className="relative max-w-md">
              <Search className="h-3.5 w-3.5 text-[#687078] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter domains by name"
                aria-label="Filter domains by name"
                className="w-full h-8 pl-8 pr-3 text-[13px] bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px] focus:outline-none focus:border-[#0972d3]"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[#fafafa] dark:bg-[#1c2632] border-b border-[#d5dbdb] dark:border-[#2a3644] text-xs">
                  <th className="px-4 py-2.5 font-bold">Domain name</th>
                  <th className="px-4 py-2.5 font-bold">Expiration date</th>
                  <th className="px-4 py-2.5 font-bold">Auto-renew</th>
                  <th className="px-4 py-2.5 font-bold">Transfer lock</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-xs text-[#545b64] dark:text-[#aab7b8]">
                    {filterText
                      ? `No simulated domain registrations match "${filterText}".`
                      : "No domains to display. Domain registration is simulated; create a Hosted Zone to manage DNS records."}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
