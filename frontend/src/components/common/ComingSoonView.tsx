"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Button } from "@/components/common/Button";

interface ComingSoonViewProps {
  sectionTitle: string;
  description: string;
  plannedCapabilities: string[];
}

export function ComingSoonView({
  sectionTitle,
  description,
  plannedCapabilities,
}: ComingSoonViewProps) {
  return (
    <AppLayout>
      <Breadcrumbs
        items={[
          { label: "Route 53", href: "/dashboard" },
          { label: sectionTitle },
        ]}
      />

      <div className="flex-1 flex flex-col bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] overflow-hidden">
        <div className="px-5 sm:px-6 py-4 bg-[#fafafa] dark:bg-[#1c2632] border-b border-[#d5dbdb] dark:border-[#2a3644] flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold">{sectionTitle}</h1>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold bg-[#fffaf0] dark:bg-[#2a2110] text-[#8d6605] dark:text-[#ffbd4a] border border-[#8d6605]/30 rounded-[4px]">
                <Clock className="h-3 w-3" />
                Coming Soon
              </span>
            </div>
            <p className="text-[13px] text-[#545b64] dark:text-[#aab7b8] mt-1">{description}</p>
          </div>

          <Link href="/hosted-zones">
            <Button variant="primary">
              <span>Go to Hosted zones</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <div className="p-4 bg-[#f2f8fd] dark:bg-[#1c2632] border border-[#0972d3]/30 rounded-[4px] text-[13px]">
            <p className="font-semibold text-[#0972d3] dark:text-[#539fe5]">
              Route 53 Console Section
            </p>
            <p className="text-[#545b64] dark:text-[#aab7b8] mt-1">
              This section provides AWS Route 53 navigation parity. Full domain and DNS record management is available under <strong>Hosted zones</strong>, <strong>DNS records</strong>, and <strong>Registered domains</strong>.
            </p>
          </div>

          <div>
            <h2 className="text-sm font-bold mb-2">Planned Route 53 capabilities</h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[13px] text-[#545b64] dark:text-[#aab7b8]">
              {plannedCapabilities.map((item) => (
                <li
                  key={item}
                  className="p-3 bg-[#fafafa] dark:bg-[#0f141a] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[4px] flex items-center gap-2"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0972d3] dark:bg-[#539fe5] shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
