"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Database,
  ExternalLink,
  Globe,
  Info,
  Lock,
  Network,
  Plus,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/common/Button";
import { SkeletonCards, SkeletonTable } from "@/components/common/Loading";
import { EmptyState } from "@/components/common/EmptyState";
import { formatUtcTimestamp } from "@/lib/utils";
import { isValidDomainName } from "@/lib/validations";
import { ApiError } from "@/services/api";
import { authService } from "@/services/auth.service";
import { domainsService } from "@/services/domains.service";
import { DashboardStats } from "@/types/auth";
import { SUPPORTED_RECORD_TYPES } from "@/types/dns-record";
import { RegisteredDomain } from "@/types/domain";

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [domainsList, setDomainsList] = useState<RegisteredDomain[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showDashboardInfo, setShowDashboardInfo] = useState(false);
  const [domainCheckInput, setDomainCheckInput] = useState("");
  const [domainCheckResult, setDomainCheckResult] = useState<{
    domain: string;
    status: "invalid" | "exists" | "available";
    message: string;
  } | null>(null);
  const [notificationFilter, setNotificationFilter] = useState("");

  const loadStats = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [data, domRes] = await Promise.all([
        authService.getDashboardStats(),
        domainsService.list({ page_size: 50 }).catch(() => ({ items: [] as RegisteredDomain[], total: 0 })),
      ]);
      setStats(data);
      setDomainsList(domRes.items);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load Route 53 statistics");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const handleDomainCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = domainCheckInput.trim().toLowerCase().replace(/\.+$/, "");
    if (!cleaned || !isValidDomainName(cleaned)) {
      setDomainCheckResult({
        domain: cleaned || "(empty)",
        status: "invalid",
        message: "Enter a valid domain name (e.g., example.com). Labels may contain letters, numbers, and hyphens.",
      });
      return;
    }
    const existingZone = stats?.recent_zones.find((z) => z.domain_name.toLowerCase() === cleaned);
    const existingDom = domainsList.find((d) => d.domain_name.toLowerCase() === cleaned);
    if (existingZone || existingDom) {
      setDomainCheckResult({
        domain: cleaned,
        status: "exists",
        message: existingDom
          ? `${cleaned} is already registered (${existingDom.domain_id}) in your account.`
          : `${cleaned} is already configured as a Hosted Zone (${existingZone?.zone_id}) in your account.`,
      });
    } else {
      setDomainCheckResult({
        domain: cleaned,
        status: "available",
        message: `${cleaned} is available in this simulation. You can create a Hosted Zone for it right now.`,
      });
    }
  };

  const filteredActivity = (stats?.recent_activity || []).filter((act) => {
    const q = notificationFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      act.resource_name.toLowerCase().includes(q) ||
      act.action.toLowerCase().includes(q) ||
      act.detail.toLowerCase().includes(q)
    );
  });

  return (
    <AppLayout fullBleed>
      {/* Dark Amazon Route 53 Hero Banner */}
      <section className="bg-[#0f141a] text-white border-b border-[#232f3e]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-2.5 pt-1">
            <p className="text-xs font-medium text-[#aab7b8]">
              Network &amp; Content Delivery
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Amazon Route 53
            </h1>
            <p className="text-lg sm:text-2xl font-normal text-[#f2f3f3]">
              A reliable way to route users to internet applications
            </p>
            <p className="text-[13px] text-[#aab7b8] max-w-2xl pt-1 leading-relaxed">
              Manage Public &amp; Private Hosted Zones and route domain traffic across A, AAAA, CNAME, TXT, MX, NS, PTR, SRV, and CAA records in your local control plane.
            </p>
          </div>

          <div className="lg:col-span-4 space-y-3">
            <div className="bg-white dark:bg-[#161d26] text-[#16191f] dark:text-white rounded-[8px] border border-[#d5dbdb] dark:border-[#2a3644] p-5 shadow-sm">
              <h2 className="text-base font-bold">Get started with Route 53</h2>
              <p className="text-xs text-[#545b64] dark:text-[#aab7b8] mt-1 leading-relaxed">
                Create a hosted zone, import a BIND file, or manage existing DNS records.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Link href="/hosted-zones/create">
                  <Button variant="primary" leftIcon={<Plus className="h-3.5 w-3.5" />}>
                    Create hosted zone
                  </Button>
                </Link>
                <Link href="/hosted-zones">
                  <Button variant="secondary">View hosted zones</Button>
                </Link>
              </div>
            </div>

            <div className="bg-white dark:bg-[#161d26] text-[#16191f] dark:text-white rounded-[8px] border border-[#d5dbdb] dark:border-[#2a3644] px-5 py-3.5 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">Control Plane Summary</h3>
                <p className="text-xs text-[#545b64] dark:text-[#aab7b8]">
                  {stats
                    ? `${stats.total_hosted_zones} zones · ${stats.total_dns_records} DNS records`
                    : "Loading SQLite metrics..."}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={loadStats}
                aria-label="Refresh statistics"
                leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              >
                Refresh
              </Button>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
        {isLoading ? (
          <div className="space-y-6">
            <SkeletonCards count={4} />
            <div className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[8px]">
              <SkeletonTable rows={4} />
            </div>
          </div>
        ) : error ? (
          <div className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[8px] p-6 text-center">
            <p className="text-sm font-semibold text-[#d91515] dark:text-[#ff6b6b]">{error}</p>
            <Button variant="secondary" size="sm" onClick={loadStats} className="mt-3">
              Retry
            </Button>
          </div>
        ) : stats ? (
          <>
            {/* Official AWS Route 53 Dashboard 4-Column Summary Card */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-[#16191f] dark:text-white">
                  Route 53 Dashboard
                </h2>
                <button
                  type="button"
                  onClick={() => setShowDashboardInfo((prev) => !prev)}
                  aria-expanded={showDashboardInfo}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0972d3] dark:text-[#539fe5] hover:underline"
                >
                  <Info className="h-3.5 w-3.5" />
                  Info
                </button>
              </div>

              {showDashboardInfo && (
                <div className="p-3 bg-[#f2f8fd] dark:bg-[#132436] border border-[#0972d3]/30 rounded-[6px] text-xs text-[#16191f] dark:text-[#d5dbdb]">
                  This summary mirrors the AWS Route 53 Console Dashboard using real Hosted Zone and DNS record metrics queried from SQLite. Availability monitoring, Traffic management, and Domain registration link to simulated Route 53 sections.
                </div>
              )}

              <div className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[8px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#eaeded] dark:divide-[#2a3644]">
                <div className="p-5 flex flex-col justify-between gap-3">
                  <div className="text-center space-y-1">
                    <h3 className="text-sm font-bold">DNS management</h3>
                    <Link
                      href="/hosted-zones"
                      className="inline-block text-3xl font-bold text-[#16191f] dark:text-white underline decoration-[#879596] underline-offset-4 hover:text-[#0972d3] dark:hover:text-[#539fe5]"
                    >
                      {stats.total_hosted_zones}
                    </Link>
                    <p className="text-xs text-[#545b64] dark:text-[#aab7b8]">
                      Hosted {stats.total_hosted_zones === 1 ? "zone" : "zones"} ({stats.total_dns_records} records)
                    </p>
                  </div>
                  <div className="text-center">
                    <Link href="/hosted-zones/create">
                      <Button variant="secondary" size="sm">Create hosted zone</Button>
                    </Link>
                  </div>
                </div>

                <div className="p-5 flex flex-col justify-between gap-3">
                  <div className="text-center space-y-1">
                    <h3 className="text-sm font-bold">Availability monitoring</h3>
                    <p className="text-xs text-[#545b64] dark:text-[#aab7b8] leading-relaxed">
                      Health checks monitor endpoints and associate health check IDs with records.
                    </p>
                  </div>
                  <div className="text-center">
                    <Link href="/health-checks">
                      <Button variant="secondary" size="sm">Create health check</Button>
                    </Link>
                  </div>
                </div>

                <div className="p-5 flex flex-col justify-between gap-3">
                  <div className="text-center space-y-1">
                    <h3 className="text-sm font-bold">Traffic management</h3>
                    <p className="text-xs text-[#545b64] dark:text-[#aab7b8] leading-relaxed">
                      Configure Simple, Weighted, Latency, Failover, and Geolocation policies.
                    </p>
                  </div>
                  <div className="text-center">
                    <Link href="/traffic-policies">
                      <Button variant="secondary" size="sm">Create policy</Button>
                    </Link>
                  </div>
                </div>

                <div className="p-5 flex flex-col justify-between gap-3">
                  <div className="text-center space-y-1">
                    <h3 className="text-sm font-bold">Domain registration</h3>
                    <Link
                      href="/domains"
                      className="inline-block text-3xl font-bold text-[#16191f] dark:text-white underline decoration-[#879596] underline-offset-4 hover:text-[#0972d3] dark:hover:text-[#539fe5]"
                    >
                      {domainsList.length}
                    </Link>
                    <p className="text-xs text-[#545b64] dark:text-[#aab7b8]">
                      Registered {domainsList.length === 1 ? "domain" : "domains"}
                    </p>
                  </div>
                  <div className="text-center">
                    <Link href="/domains">
                      <Button variant="secondary" size="sm">Register domain</Button>
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive Register domain card matching AWS Dashboard */}
            <div className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[8px] p-5 space-y-3">
              <div>
                <h2 className="text-base font-bold">Register domain</h2>
                <p className="text-xs text-[#545b64] dark:text-[#aab7b8] mt-0.5">
                  Check domain availability in this simulation, or open{" "}
                  <Link href="/hosted-zones/create" className="text-[#0972d3] dark:text-[#539fe5] underline">
                    Create hosted zone
                  </Link>{" "}
                  directly.
                </p>
              </div>
              <form onSubmit={handleDomainCheck} className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 max-w-2xl">
                  <input
                    type="text"
                    value={domainCheckInput}
                    onChange={(e) => setDomainCheckInput(e.target.value)}
                    placeholder="Enter a domain name"
                    aria-label="Check domain name availability"
                    className="flex-1 min-w-[220px] h-9 px-3 text-[13px] bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px] focus:outline-none focus:border-[#0972d3]"
                  />
                  <Button type="submit" variant="secondary" size="md">
                    Check
                  </Button>
                </div>
                <p className="text-[11px] text-[#545b64] dark:text-[#aab7b8]">
                  Each label must be 1–63 characters, start/end with letters or digits, and use valid DNS domain syntax.
                </p>
              </form>
              {domainCheckResult && (
                <div
                  className={`p-3 rounded-[4px] border text-xs flex flex-wrap items-center justify-between gap-2 ${
                    domainCheckResult.status === "invalid"
                      ? "bg-[#fdf3f1] dark:bg-[#2a1212] border-[#d91515]/40 text-[#d91515] dark:text-[#ff6b6b]"
                      : domainCheckResult.status === "exists"
                        ? "bg-[#fffaf0] dark:bg-[#2a2110] border-[#8d6605]/40 text-[#8d6605] dark:text-[#ffbd4a]"
                        : "bg-[#f2f8f3] dark:bg-[#112618] border-[#037f0c]/40 text-[#037f0c] dark:text-[#4ade80]"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{domainCheckResult.message}</span>
                  </div>
                  {domainCheckResult.status === "available" && (
                    <Link href="/hosted-zones/create">
                      <Button variant="primary" size="sm">Create hosted zone</Button>
                    </Link>
                  )}
                </div>
              )}
            </div>

            {/* Live Account Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[8px] p-4">
                <div className="flex items-center justify-between text-xs text-[#545b64] dark:text-[#aab7b8] mb-1">
                  <span>Hosted zones</span>
                  <Globe className="h-4 w-4 text-[#0972d3] dark:text-[#539fe5]" />
                </div>
                <p className="text-2xl font-bold">{stats.total_hosted_zones}</p>
                <Link
                  href="/hosted-zones"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0972d3] dark:text-[#539fe5] hover:underline mt-2"
                >
                  Manage hosted zones <ArrowRight className="h-3 w-3" />
                </Link>
              </div>

              <div className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[8px] p-4">
                <div className="flex items-center justify-between text-xs text-[#545b64] dark:text-[#aab7b8] mb-1">
                  <span>Public hosted zones</span>
                  <Server className="h-4 w-4 text-[#037f0c]" />
                </div>
                <p className="text-2xl font-bold">{stats.public_hosted_zones}</p>
                <p className="text-[11px] text-[#545b64] dark:text-[#aab7b8] mt-2">
                  Internet-facing DNS routing
                </p>
              </div>

              <div className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[8px] p-4">
                <div className="flex items-center justify-between text-xs text-[#545b64] dark:text-[#aab7b8] mb-1">
                  <span>Private hosted zones</span>
                  <Lock className="h-4 w-4 text-[#545b64] dark:text-[#aab7b8]" />
                </div>
                <p className="text-2xl font-bold">{stats.private_hosted_zones}</p>
                <p className="text-[11px] text-[#545b64] dark:text-[#aab7b8] mt-2">
                  Simulated VPC internal DNS
                </p>
              </div>

              <div className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[8px] p-4">
                <div className="flex items-center justify-between text-xs text-[#545b64] dark:text-[#aab7b8] mb-1">
                  <span>Total DNS records</span>
                  <Database className="h-4 w-4 text-[#ec7211]" />
                </div>
                <p className="text-2xl font-bold">{stats.total_dns_records}</p>
                <Link
                  href="/dns-records"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0972d3] dark:text-[#539fe5] hover:underline mt-2"
                >
                  Browse DNS records <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left 8 cols */}
              <div className="lg:col-span-8 space-y-6">
                {/* Recent Hosted Zones */}
                <div className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[8px] overflow-hidden">
                  <div className="px-5 py-3.5 bg-[#fafafa] dark:bg-[#1c2632] border-b border-[#d5dbdb] dark:border-[#2a3644] flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-bold">Recent hosted zones</h2>
                      <p className="text-xs text-[#545b64] dark:text-[#aab7b8]">
                        Latest domains configured in your account
                      </p>
                    </div>
                    <Link
                      href="/hosted-zones"
                      className="text-xs font-semibold text-[#0972d3] dark:text-[#539fe5] hover:underline"
                    >
                      View all
                    </Link>
                  </div>

                  {stats.recent_zones.length === 0 ? (
                    <EmptyState
                      title="No hosted zones yet"
                      description="Create your first hosted zone to start managing DNS records."
                      action={
                        <Link href="/hosted-zones/create">
                          <Button variant="primary" size="sm">
                            Create hosted zone
                          </Button>
                        </Link>
                      }
                    />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-[13px] border-collapse">
                        <thead>
                          <tr className="bg-[#fafafa] dark:bg-[#1c2632] border-b border-[#d5dbdb] dark:border-[#2a3644] text-xs text-[#545b64] dark:text-[#aab7b8]">
                            <th className="px-4 py-2 font-bold">Domain name</th>
                            <th className="px-4 py-2 font-bold">Zone ID</th>
                            <th className="px-4 py-2 font-bold">Type</th>
                            <th className="px-4 py-2 font-bold">Records</th>
                            <th className="px-4 py-2 font-bold">Created</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#eaeded] dark:divide-[#2a3644]">
                          {stats.recent_zones.map((zone) => (
                            <tr
                              key={zone.zone_id}
                              className="hover:bg-[#f2f8fd]/60 dark:hover:bg-[#1c2632]"
                            >
                              <td className="px-4 py-2.5">
                                <Link
                                  href={`/hosted-zones/${encodeURIComponent(zone.zone_id)}`}
                                  className="font-semibold text-[#0972d3] dark:text-[#539fe5] hover:underline"
                                >
                                  {zone.domain_name}
                                </Link>
                              </td>
                              <td className="px-4 py-2.5 font-mono text-xs text-[#545b64] dark:text-[#aab7b8]">
                                {zone.zone_id}
                              </td>
                              <td className="px-4 py-2.5 text-xs">{zone.zone_type}</td>
                              <td className="px-4 py-2.5 font-medium">{zone.record_count}</td>
                              <td className="px-4 py-2.5 text-xs text-[#545b64] dark:text-[#aab7b8] whitespace-nowrap">
                                {formatUtcTimestamp(zone.created_at)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* How it works */}
                <div className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[8px] overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-[#eaeded] dark:border-[#2a3644]">
                    <h2 className="text-base font-bold">How it works</h2>
                    <p className="text-xs text-[#545b64] dark:text-[#aab7b8]">
                      Route 53 domain &amp; DNS record workflow simulated in SQLite
                    </p>
                  </div>
                  <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div className="p-4 bg-[#fafafa] dark:bg-[#0f141a] border border-[#eaeded] dark:border-[#2a3644] rounded-[6px] space-y-1.5">
                      <div className="flex items-center gap-2 font-bold">
                        <Globe className="h-4 w-4 text-[#0972d3] dark:text-[#539fe5]" />
                        <span>1. Hosted Zone</span>
                      </div>
                      <p className="text-[#545b64] dark:text-[#aab7b8] leading-relaxed">
                        Create a Public or Private hosted zone container with a unique Zone ID.
                      </p>
                    </div>
                    <div className="p-4 bg-[#fafafa] dark:bg-[#0f141a] border border-[#eaeded] dark:border-[#2a3644] rounded-[6px] space-y-1.5">
                      <div className="flex items-center gap-2 font-bold">
                        <Network className="h-4 w-4 text-[#ec7211]" />
                        <span>2. DNS Records</span>
                      </div>
                      <p className="text-[#545b64] dark:text-[#aab7b8] leading-relaxed">
                        Add or BIND-import A, AAAA, CNAME, TXT, MX, NS, PTR, SRV, and CAA records.
                      </p>
                    </div>
                    <div className="p-4 bg-[#fafafa] dark:bg-[#0f141a] border border-[#eaeded] dark:border-[#2a3644] rounded-[6px] space-y-1.5">
                      <div className="flex items-center gap-2 font-bold">
                        <ShieldCheck className="h-4 w-4 text-[#037f0c]" />
                        <span>3. Export &amp; Audit</span>
                      </div>
                      <p className="text-[#545b64] dark:text-[#aab7b8] leading-relaxed">
                        Perform bulk TTL updates, export JSON or BIND files, and inspect activity.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Horizontal More resources strip balancing left & right column heights */}
                <div className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[8px] overflow-hidden">
                  <div className="px-5 py-3 border-b border-[#eaeded] dark:border-[#2a3644]">
                    <h2 className="text-sm font-bold">More resources</h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#eaeded] dark:divide-[#2a3644] text-xs">
                    <Link
                      href="/domains"
                      className="flex items-center justify-between px-4 py-3 text-[#0972d3] dark:text-[#539fe5] hover:bg-[#f2f8fd] dark:hover:bg-[#1c2632]"
                    >
                      <span>Registered domains console</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                    </Link>
                    <a
                      href={`${process.env.NEXT_PUBLIC_API_URL || ""}/docs`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between px-4 py-3 text-[#0972d3] dark:text-[#539fe5] hover:bg-[#f2f8fd] dark:hover:bg-[#1c2632]"
                    >
                      <span>FastAPI Swagger Docs (/docs)</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    </a>
                    <a
                      href="https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/Welcome.html"
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between px-4 py-3 text-[#0972d3] dark:text-[#539fe5] hover:bg-[#f2f8fd] dark:hover:bg-[#1c2632]"
                    >
                      <span>AWS Route 53 Guide</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  </div>
                </div>
              </div>

              {/* Right 4 cols: Record Breakdown + Compact Notifications */}
              <div className="lg:col-span-4 space-y-6">
                <div className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[8px] overflow-hidden">
                  <div className="px-5 py-3.5 bg-[#fafafa] dark:bg-[#1c2632] border-b border-[#d5dbdb] dark:border-[#2a3644]">
                    <h2 className="text-sm font-bold">DNS records by type</h2>
                    <p className="text-xs text-[#545b64] dark:text-[#aab7b8]">
                      Supported record breakdown
                    </p>
                  </div>
                  <div className="p-4 grid grid-cols-3 gap-2">
                    {SUPPORTED_RECORD_TYPES.map((type) => (
                      <div
                        key={type}
                        className="p-2.5 bg-[#fafafa] dark:bg-[#0f141a] border border-[#eaeded] dark:border-[#2a3644] rounded-[4px] flex items-center justify-between"
                      >
                        <span className="font-mono text-xs font-bold">{type}</span>
                        <span className="text-sm font-bold text-[#0972d3] dark:text-[#539fe5]">
                          {stats.record_type_counts[type] ?? 0}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Filterable Notifications & Recent Activity */}
                <div className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[8px] overflow-hidden">
                  <div className="px-5 py-3.5 bg-[#fafafa] dark:bg-[#1c2632] border-b border-[#d5dbdb] dark:border-[#2a3644] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Activity className="h-4 w-4 text-[#ec7211]" />
                      <h2 className="text-sm font-bold">Notifications &amp; recent activity</h2>
                    </div>
                  </div>
                  <div className="px-4 py-2.5 border-b border-[#eaeded] dark:border-[#2a3644]">
                    <div className="relative">
                      <Search className="h-3.5 w-3.5 text-[#687078] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={notificationFilter}
                        onChange={(e) => setNotificationFilter(e.target.value)}
                        placeholder="Filter notifications"
                        aria-label="Filter notifications"
                        className="w-full h-8 pl-8 pr-2.5 text-xs bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px] focus:outline-none focus:border-[#0972d3]"
                      />
                    </div>
                  </div>
                  {filteredActivity.length === 0 ? (
                    <div className="p-4 text-xs text-[#545b64] dark:text-[#aab7b8]">
                      {notificationFilter
                        ? "No matching activity notifications."
                        : "No recent changes recorded yet. Create a hosted zone to see live activity."}
                    </div>
                  ) : (
                    <ul className="divide-y divide-[#eaeded] dark:divide-[#2a3644] text-xs">
                      {filteredActivity.slice(0, 4).map((act, idx) => (
                        <li key={`${act.zone_id}-${act.resource_name}-${idx}`} className="px-4 py-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <Link
                              href={`/hosted-zones/${encodeURIComponent(act.zone_id)}`}
                              className="font-semibold text-[#0972d3] dark:text-[#539fe5] hover:underline truncate"
                            >
                              {act.resource_name}
                            </Link>
                            <span className="text-[10px] px-1.5 py-0.5 rounded-[4px] bg-[#f2f3f3] dark:bg-[#0f141a] border border-[#d5dbdb] dark:border-[#414d5c] shrink-0">
                              {act.action}
                            </span>
                          </div>
                          <p className="text-[#545b64] dark:text-[#aab7b8] mt-0.5">
                            {act.resource_type} · {act.detail}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </AppLayout>
  );
}
