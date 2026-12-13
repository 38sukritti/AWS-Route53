"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, ChevronLeft, ChevronRight, ExternalLink, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface SidebarProps {
  isOpen: boolean;
  onCollapse?: () => void;
  onCloseMobile: () => void;
}

interface NavItem {
  label: string;
  href: string;
  badge?: string;
  external?: boolean;
}

interface NavGroup {
  id: string;
  title: string;
  items: NavItem[];
}

const TOP_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Hosted zones", href: "/hosted-zones" },
  { label: "DNS records", href: "/dns-records" },
  { label: "Health checks", href: "/health-checks" },
  { label: "Profiles", href: "/profiles" },
];

const COLLAPSIBLE_GROUPS: NavGroup[] = [
  {
    id: "global-resolver",
    title: "Global Resolver",
    items: [
      { label: "Global resolvers", href: "/global-resolver/resolvers", badge: "New" },
      { label: "Shared DNS views", href: "/global-resolver/shared-views", badge: "New" },
    ],
  },
  {
    id: "vpc-resolver",
    title: "VPC Resolver",
    items: [
      { label: "VPCs", href: "/resolver/vpcs" },
      { label: "Inbound endpoints", href: "/resolver/inbound-endpoints" },
      { label: "Outbound endpoints", href: "/resolver/outbound-endpoints" },
      { label: "Rules", href: "/resolver/rules" },
      { label: "Query logging", href: "/resolver/query-logging" },
      { label: "Outposts", href: "/resolver/outposts" },
    ],
  },
  {
    id: "domains",
    title: "Domains",
    items: [
      { label: "Registered domains", href: "/domains" },
      { label: "Requests", href: "/domains/requests" },
    ],
  },
  {
    id: "ip-routing",
    title: "IP-based routing",
    items: [{ label: "CIDR collections", href: "/ip-routing/cidr-collections" }],
  },
  {
    id: "traffic",
    title: "Traffic flow",
    items: [
      { label: "Traffic policies", href: "/traffic-policies" },
      { label: "Policy records", href: "/traffic-policies/records" },
    ],
  },
];

const BOTTOM_ITEMS: NavItem[] = [
  { label: "DNS Firewall", href: "/dns-firewall", external: true },
  {
    label: "Application Recovery Controller",
    href: "/application-recovery-controller",
    external: true,
  },
];

export function Sidebar({ isOpen, onCollapse, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const toggleGroup = (groupId: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  if (!isOpen) return null;

  const isRouteActive = (href: string) => {
    if (href === "/domains") {
      return pathname === "/domains";
    }
    if (href === "/traffic-policies") {
      return pathname === "/traffic-policies";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const renderLink = (item: NavItem, indent = false) => {
    const active = isRouteActive(item.href);

    return (
      <li key={item.href}>
        <Link
          href={item.href}
          onClick={onCloseMobile}
          className={cn(
            "flex items-center justify-between py-1.5 pr-4 text-[13px] transition-colors",
            indent ? "pl-7" : "pl-4",
            active
              ? "text-[#0972d3] dark:text-[#539fe5] font-bold bg-[#f2f8fd]/60 dark:bg-[#1c2632]/70 border-r-2 border-[#0972d3] dark:border-[#539fe5]"
              : "text-[#16191f] dark:text-[#d5dbdb] hover:text-[#0972d3] dark:hover:text-[#539fe5] font-normal"
          )}
        >
          <span className="leading-snug">{item.label}</span>
          {item.badge && (
            <span className="text-[11px] font-medium text-[#0972d3] dark:text-[#539fe5] shrink-0">
              {item.badge}
            </span>
          )}
          {item.external && (
            <ExternalLink className="h-3.5 w-3.5 text-[#545b64] dark:text-[#aab7b8] shrink-0 ml-1" />
          )}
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

      <aside className="fixed lg:static top-[5.25rem] left-0 z-30 h-[calc(100vh-5.25rem)] lg:h-full w-56 shrink-0 bg-white dark:bg-[#161d26] border-r border-[#d5dbdb] dark:border-[#2a3644] flex flex-col justify-between overflow-y-auto">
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
            <button
              type="button"
              onClick={onCollapse}
              aria-label="Collapse navigation sidebar"
              title="Collapse navigation"
              className="hidden lg:inline-flex p-1 rounded-[4px] text-[#545b64] dark:text-[#aab7b8] hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e] hover:text-[#16191f] dark:hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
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
            <div className="pt-2 border-t border-[#eaeded] dark:border-[#2a3644]">
              <ul className="space-y-0.5">{BOTTOM_ITEMS.map((item) => renderLink(item))}</ul>
            </div>
          </nav>
        </div>
      </aside>
    </>
  );
}
