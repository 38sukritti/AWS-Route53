"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Info, RefreshCw, Search, X } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Button } from "@/components/common/Button";
import { Modal } from "@/components/common/Modal";

interface Route53ConsoleCollectionViewProps {
  breadcrumbParent: string;
  breadcrumbParentHref?: string;
  title: string;
  description: string;
  createLabel: string;
  columns: string[];
  emptyHeading?: string;
  emptyText?: string;
  searchPlaceholder?: string;
  showRegionBanner?: boolean;
  infoText: string;
}

export function Route53ConsoleCollectionView({
  breadcrumbParent,
  breadcrumbParentHref = "/dashboard",
  title,
  description,
  createLabel,
  columns,
  emptyHeading = "No resources",
  emptyText = "You don't have any resources.",
  searchPlaceholder = "Find resource",
  showRegionBanner = true,
  infoText,
}: Route53ConsoleCollectionViewProps) {
  const [bannerOpen, setBannerOpen] = useState(showRegionBanner);
  const [showInfo, setShowInfo] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  return (
    <AppLayout>
      <Breadcrumbs
        items={[
          { label: "Route 53", href: "/dashboard" },
          { label: breadcrumbParent, href: breadcrumbParentHref },
          { label: title },
        ]}
      />

      <div className="space-y-4">
        {bannerOpen && (
          <div className="px-4 py-3 bg-[#f2f8fd] dark:bg-[#132436] border border-[#0972d3]/40 rounded-[6px] flex items-start justify-between gap-3 text-xs">
            <div className="flex items-start gap-2.5">
              <Info className="h-4 w-4 text-[#0972d3] dark:text-[#539fe5] shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-[#16191f] dark:text-white">
                  You are signed in to the following Region: us-east-1 (N. Virginia) · Simulated Mode
                </p>
                <p className="text-[#545b64] dark:text-[#aab7b8] mt-0.5">
                  {description} To switch Regions, use the Region selector in the upper-right navbar.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setBannerOpen(false)}
              aria-label="Close notice"
              className="p-0.5 text-[#545b64] hover:text-[#16191f] dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-[#d5dbdb] dark:border-[#2a3644] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold">
                {title} <span className="font-normal text-[#545b64] dark:text-[#aab7b8]">(0)</span>
              </h1>
              <button
                type="button"
                onClick={() => setShowInfo((prev) => !prev)}
                aria-expanded={showInfo}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0972d3] dark:text-[#539fe5] hover:underline"
              >
                <Info className="h-3.5 w-3.5" />
                Info
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => setSearchValue("")} aria-label="Refresh">
                <RefreshCw className="h-3.5 w-3.5" />
              </Button>
              <Button variant="secondary" size="md" disabled>
                View details
              </Button>
              <Button variant="secondary" size="md" disabled>
                Edit
              </Button>
              <Button variant="secondary" size="md" disabled>
                Delete
              </Button>
              <Button variant="primary" size="md" onClick={() => setIsCreateModalOpen(true)}>
                {createLabel}
              </Button>
            </div>
          </div>

          {showInfo && (
            <div className="px-4 sm:px-5 py-3 bg-[#f2f8fd] dark:bg-[#132436] border-b border-[#0972d3]/30 text-xs text-[#16191f] dark:text-[#d5dbdb]">
              {infoText}
            </div>
          )}

          <div className="px-4 sm:px-5 py-3 border-b border-[#eaeded] dark:border-[#2a3644] flex flex-wrap items-center justify-between gap-3 bg-[#fafafa] dark:bg-[#1c2632]">
            <div className="relative flex-1 max-w-md min-w-[220px]">
              <Search className="h-3.5 w-3.5 text-[#687078] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="w-full h-8 pl-8 pr-3 text-[13px] bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px] focus:outline-none focus:border-[#0972d3]"
              />
            </div>

            <div className="flex items-center gap-2 text-xs text-[#545b64] dark:text-[#aab7b8]">
              <ChevronLeft className="h-3.5 w-3.5 opacity-40" />
              <span className="font-semibold text-[#16191f] dark:text-white">1</span>
              <ChevronRight className="h-3.5 w-3.5 opacity-40" />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[#fafafa] dark:bg-[#1c2632] border-b border-[#d5dbdb] dark:border-[#2a3644] text-xs">
                  {columns.map((col) => (
                    <th key={col} className="px-4 py-2.5 font-bold whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td colSpan={columns.length} className="px-4 py-12 text-center">
                    <div className="space-y-2">
                      <p className="text-sm font-bold text-[#16191f] dark:text-white">{emptyHeading}</p>
                      <p className="text-xs text-[#545b64] dark:text-[#aab7b8]">
                        {searchValue ? `No resources match "${searchValue}".` : emptyText}
                      </p>
                      <div className="pt-2">
                        <Button variant="secondary" size="sm" onClick={() => setIsCreateModalOpen(true)}>
                          {createLabel}
                        </Button>
                      </div>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title={createLabel}
        subtitle="Simulated AWS Route 53 Section"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4 text-xs">
          <p className="text-[#545b64] dark:text-[#aab7b8] leading-relaxed">
            This Route 53 section ({title}) is mocked per the assignment specification so real AWS VPC networking and endpoint provisioning are not required.
          </p>
          <p className="text-[#545b64] dark:text-[#aab7b8] leading-relaxed">
            Full persistent SQLite CRUD is live under <strong>Hosted zones</strong>, <strong>DNS records</strong>, and <strong>Registered domains</strong>.
          </p>
          <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-[#eaeded] dark:border-[#2a3644]">
            <Button variant="secondary" onClick={() => setIsCreateModalOpen(false)}>
              Close
            </Button>
            <Link href="/domains">
              <Button variant="secondary">Open Domains</Button>
            </Link>
            <Link href="/hosted-zones">
              <Button variant="primary">Open Hosted zones</Button>
            </Link>
          </div>
        </div>
      </Modal>
    </AppLayout>
  );
}
