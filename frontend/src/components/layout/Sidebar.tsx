"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface SidebarProps {
  isOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  label: string;
  href: string;
  matchPrefix: string;
}

interface NavGroup {
  id: string;
  title: string;
  items: NavItem[];
}

const TOP_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", matchPrefix: "/dashboard" },
  { label: "Hosted zones", href: "/hosted-zones", matchPrefix: "/hosted-zones" },
  { label: "DNS records", href: "/dns-records", matchPrefix: "/dns-records" },
  { label: "Health checks", href: "/health-checks", matchPrefix: "/health-checks" },
  { label: "Profiles", href: "/profiles", matchPrefix: "/profiles" },
];

const COLLAPSIBLE_GROUPS: NavGroup[] = [
  {
    id: "resolver",
    title: "VPC Resolver",
    items: [{ label: "Resolver", href: "/resolver", matchPrefix: "/resolver" }],
  },
  {
    id: "traffic",
    title: "Traffic flow",
    items: [{ label: "Traffic policies", href: "/traffic-policies", matchPrefix: "/traffic-policies" }],
  },
];

export function Sidebar({ isOpen, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const toggleGroup = (groupId: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  if (!isOpen) return null;

  const renderLink = (item: NavItem, indent = false) => {
    const isActive =
      pathname === item.matchPrefix || pathname.startsWith(`${item.matchPrefix}/`);
    return (
      <li key={item.href}>
        <Link
          href={item.href}
          onClick={onCloseMobile}
          className={cn(
            "block py-1.5 pr-4 text-[13px] transition-colors",
            indent ? "pl-7" : "pl-4",
            isActive
              ? "text-[#0972d3] dark:text-[#539fe5] font-bold"
              : "text-[#16191f] dark:text-[#d5dbdb] hover:text-[#0972d3] dark:hover:text-[#539fe5] font-normal"
          )}
        >
          {item.label}
        </Link>
      </li>
    );
  };

  return (
    <>
      <div
        className="fixed inset-0 top-[5.25rem] z-30 bg-black/40 lg:hidden"
        onClick={onCloseMobile}
      />

      <aside className="fixed lg:sticky top-[5.25rem] left-0 z-30 h-[calc(100vh-5.25rem)] w-56 shrink-0 bg-white dark:bg-[#161d26] border-r border-[#d5dbdb] dark:border-[#2a3644] flex flex-col justify-between overflow-y-auto">
        <div>
          <div className="flex items-center justify-between px-4 py-3.5">
            <h2 className="text-[15px] font-bold text-[#16191f] dark:text-white">Route 53</h2>
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close sidebar"
              className="lg:hidden p-1 text-[#545b64] dark:text-[#aab7b8] hover:text-[#16191f] dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <span className="hidden lg:inline-flex text-[#545b64] dark:text-[#aab7b8]">
              <ChevronLeft className="h-4 w-4" />
            </span>
          </div>

          <nav aria-label="Route 53 navigation" className="pb-4 space-y-2">
            <ul className="space-y-0.5">{TOP_ITEMS.map((item) => renderLink(item))}</ul>

            <div className="pt-1 space-y-1 border-t border-[#eaeded] dark:border-[#2a3644]">
              {COLLAPSIBLE_GROUPS.map((group) => {
                const isCollapsed = Boolean(collapsedGroups[group.id]);
                return (
                  <div key={group.id} className="pt-1">
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.id)}
                      aria-expanded={!isCollapsed}
                      className="w-full flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-bold text-[#16191f] dark:text-[#f2f3f3] hover:text-[#0972d3] dark:hover:text-[#539fe5]"
                    >
                      {isCollapsed ? (
                        <ChevronRight className="h-3.5 w-3.5 text-[#545b64]" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 text-[#545b64]" />
                      )}
                      <span>{group.title}</span>
                    </button>

                    {!isCollapsed && (
                      <ul className="space-y-0.5">
                        {group.items.map((item) => renderLink(item, true))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </nav>
        </div>

        <div className="p-3 m-3 bg-[#fafafa] dark:bg-[#0f141a] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[4px] text-[11px] text-[#545b64] dark:text-[#aab7b8] leading-snug">
          <p className="font-semibold text-[#16191f] dark:text-white">Simulated Environment</p>
          <p className="mt-0.5">
            Persists to local SQLite and does not modify public DNS.
          </p>
        </div>
      </aside>
    </>
  );
}
