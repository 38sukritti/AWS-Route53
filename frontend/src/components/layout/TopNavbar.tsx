"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  HelpCircle,
  Info,
  Keyboard,
  LayoutGrid,
  LogOut,
  Moon,
  PanelLeft,
  PanelRight,
  Search,
  Server,
  Settings,
  ShieldCheck,
  Sun,
  Terminal,
} from "lucide-react";
import { AwsLogo } from "@/components/common/AwsLogo";
import { useAuthContext } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";

interface TopNavbarProps {
  isSidebarOpen?: boolean;
  isConsoleToCodeOpen?: boolean;
  onToggleSidebar: () => void;
  onToggleCloudShell: () => void;
  onToggleConsoleToCode?: () => void;
  onOpenShortcuts: () => void;
}

const AWS_SERVICES_MENU = [
  { name: "Route 53 Dashboard", desc: "Console overview & metrics", href: "/dashboard", active: false },
  { name: "Hosted zones", desc: "Manage Public & Private DNS containers", href: "/hosted-zones", active: true },
  { name: "DNS records", desc: "Manage records across your hosted zones", href: "/dns-records", active: false },
  { name: "Traffic policies", desc: "Visual DNS routing policies (Coming Soon)", href: "/traffic-policies", active: false },
  { name: "Health checks", desc: "Endpoint availability monitoring (Coming Soon)", href: "/health-checks", active: false },
  { name: "Resolver", desc: "Hybrid VPC DNS resolution (Coming Soon)", href: "/resolver", active: false },
];

const MOCK_REGIONS = [
  { code: "global", label: "Global (Route 53 Control Plane)" },
  { code: "us-east-1", label: "US East (N. Virginia) us-east-1" },
  { code: "us-west-2", label: "US West (Oregon) us-west-2" },
  { code: "eu-west-1", label: "Europe (Ireland) eu-west-1" },
  { code: "ap-south-1", label: "Asia Pacific (Mumbai) ap-south-1" },
];

const BREADCRUMB_MAP: Record<string, string[]> = {
  "/hosted-zones": ["Hosted zones"],
  "/dns-records": ["DNS records"],
  "/health-checks": ["Health checks"],
  "/profiles": ["Profiles"],
  "/domains": ["Registered domains"],
  "/domains/requests": ["Domains", "Requests"],
  "/resolver": ["Resolver"],
  "/resolver/vpcs": ["Resolver", "VPCs"],
  "/resolver/inbound-endpoints": ["Resolver", "Inbound endpoints"],
  "/resolver/outbound-endpoints": ["Resolver", "Outbound endpoints"],
  "/resolver/rules": ["Resolver", "Rules"],
  "/resolver/query-logging": ["Resolver", "Query logging"],
  "/resolver/outposts": ["Resolver", "Outposts"],
  "/global-resolver/resolvers": ["Global Resolver", "Global resolvers"],
  "/global-resolver/shared-views": ["Global Resolver", "Shared DNS views"],
  "/ip-routing/cidr-collections": ["IP-based routing", "CIDR collections"],
  "/traffic-policies": ["Traffic policies"],
  "/traffic-policies/records": ["Traffic flow", "Policy records"],
  "/dns-firewall": ["DNS Firewall"],
  "/application-recovery-controller": ["Application Recovery Controller"],
  "/cloudshell": ["AWS CloudShell"],
};

export function TopNavbar({
  isSidebarOpen = true,
  isConsoleToCodeOpen = false,
  onToggleSidebar,
  onToggleCloudShell,
  onToggleConsoleToCode,
  onOpenShortcuts,
}: TopNavbarProps) {
  const { user, logout } = useAuthContext();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const router = useRouter();
  const pathname = usePathname();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRegion, setSelectedRegion] = useState(MOCK_REGIONS[0]);
  const [openMenu, setOpenMenu] = useState<
    null | "services" | "region" | "help" | "notifications" | "settings" | "account"
  >(null);
  const [copiedId, setCopiedId] = useState(false);

  const navRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleShortcut = (event: KeyboardEvent) => {
      if (event.altKey && event.key.toLowerCase() === "s") {
        event.preventDefault();
        searchInputRef.current?.focus();
      } else if (event.altKey && event.key.toLowerCase() === "c") {
        event.preventDefault();
        onToggleCloudShell();
      } else if (event.altKey && event.key.toLowerCase() === "t") {
        event.preventDefault();
        toggleTheme();
      } else if (event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpenShortcuts();
      } else if (
        event.key === "?" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes((event.target as HTMLElement)?.tagName || "")
      ) {
        event.preventDefault();
        onOpenShortcuts();
      }
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleShortcut);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleShortcut);
    };
  }, [onOpenShortcuts, onToggleCloudShell, toggleTheme]);

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      router.push("/hosted-zones");
      return;
    }
    router.push(`/hosted-zones?search=${encodeURIComponent(trimmed)}`);
  };

  const handleCopyAccountId = async () => {
    if (!user?.aws_account_id) return;
    try {
      await navigator.clipboard.writeText(user.aws_account_id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      showToast({ title: "Copy failed", message: "Clipboard unavailable", variant: "warning" });
    }
  };

  const rawAccountId = user?.aws_account_id || "000000000000";
  const formattedAccountId = `${rawAccountId.slice(0, 4)}-${rawAccountId.slice(4, 8)}-${rawAccountId.slice(8, 12)}`;

  return (
    <div ref={navRef} className="sticky top-0 z-40 select-none">
      {/* Primary Modern AWS Console Bar */}
      <header className="h-12 bg-white dark:bg-[#161d26] text-[#16191f] dark:text-[#f2f3f3] border-b border-[#d5dbdb] dark:border-[#2a3644] flex items-center justify-between px-3 sm:px-4">
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 pr-1 py-1 rounded-[4px] hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e] shrink-0"
            title="Route 53 Console Home"
          >
            <AwsLogo theme={theme === "dark" ? "light" : "dark"} className="h-7" />
          </Link>

          {/* Services Grid */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === "services" ? null : "services")}
              aria-label="Services menu"
              className="inline-flex items-center gap-1.5 h-8 px-2 text-xs font-semibold hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e] rounded-[4px]"
            >
              <LayoutGrid className="h-4 w-4 text-[#414d5c] dark:text-[#aab7b8]" />
              <span className="hidden lg:inline">Services</span>
            </button>

            {openMenu === "services" && (
              <div className="absolute left-0 mt-1.5 w-72 sm:w-80 bg-white dark:bg-[#161d26] text-[#16191f] dark:text-[#f2f3f3] border border-[#879596] dark:border-[#414d5c] rounded-[4px] shadow-lg py-2 z-50">
                <div className="px-3 pb-1.5 mb-1 border-b border-[#eaeded] dark:border-[#2a3644] text-[11px] font-bold uppercase tracking-wider text-[#545b64] dark:text-[#aab7b8]">
                  Network &amp; Content Delivery
                </div>
                {AWS_SERVICES_MENU.map((svc) => (
                  <Link
                    key={svc.name}
                    href={svc.href}
                    onClick={() => setOpenMenu(null)}
                    className={`flex items-start gap-2.5 px-3 py-2 hover:bg-[#f2f8fd] dark:hover:bg-[#1c2632] ${
                      svc.active ? "bg-[#f2f8fd] dark:bg-[#1c2632]" : ""
                    }`}
                  >
                    <Server className="h-4 w-4 text-[#0972d3] dark:text-[#539fe5] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[13px] font-semibold text-[#0972d3] dark:text-[#539fe5]">
                        {svc.name}
                      </p>
                      <p className="text-[11px] text-[#545b64] dark:text-[#aab7b8]">{svc.desc}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Search [Alt+S] */}
          <form onSubmit={handleGlobalSearch} className="hidden sm:flex items-center flex-1 max-w-md">
            <div className="relative w-full">
              <Search className="h-3.5 w-3.5 text-[#545b64] dark:text-[#aab7b8] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search hosted zones..."
                aria-label="Global hosted zone search"
                className="w-full h-8 pl-8 pr-14 text-[13px] bg-white dark:bg-[#0f141a] text-[#16191f] dark:text-[#f2f3f3] placeholder:text-[#687078] border border-[#879596] dark:border-[#414d5c] rounded-[6px] focus:outline-none focus:border-[#0972d3] dark:focus:border-[#539fe5] focus:ring-1 focus:ring-[#0972d3]"
              />
              <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-[#687078] pointer-events-none">
                [Alt+S]
              </span>
            </div>
          </form>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          {/* CloudShell */}
          <Link
            href="/cloudshell"
            aria-label="Open AWS CloudShell"
            title="AWS CloudShell (Alt+C)"
            className="p-2 text-[#414d5c] dark:text-[#aab7b8] hover:text-[#16191f] dark:hover:text-white hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e] rounded-[4px]"
          >
            <Terminal className="h-4 w-4" />
          </Link>

          {/* Theme quick toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title="Toggle Dark Mode (Alt+T)"
            className="p-2 text-[#414d5c] dark:text-[#aab7b8] hover:text-[#16191f] dark:hover:text-white hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e] rounded-[4px]"
          >
            {theme === "dark" ? <Sun className="h-4 w-4 text-[#539fe5]" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Notifications */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === "notifications" ? null : "notifications")}
              aria-label="Console notifications"
              className="p-2 text-[#414d5c] dark:text-[#aab7b8] hover:text-[#16191f] dark:hover:text-white hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e] rounded-[4px]"
            >
              <Bell className="h-4 w-4" />
            </button>
            {openMenu === "notifications" && (
              <div className="absolute right-0 mt-1.5 w-72 bg-white dark:bg-[#161d26] border border-[#879596] dark:border-[#414d5c] rounded-[4px] shadow-lg p-3 z-50 text-xs">
                <p className="font-bold pb-1.5 border-b border-[#eaeded] dark:border-[#2a3644]">
                  Service Health &amp; Events
                </p>
                <div className="py-2.5 flex items-start gap-2 text-[#545b64] dark:text-[#aab7b8]">
                  <ShieldCheck className="h-4 w-4 text-[#037f0c] dark:text-[#4ade80] shrink-0 mt-0.5" />
                  <span>All Route 53 control plane endpoints are operating normally.</span>
                </div>
              </div>
            )}
          </div>

          {/* Help */}
          <div className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === "help" ? null : "help")}
              aria-label="Help and documentation"
              className="p-2 text-[#414d5c] dark:text-[#aab7b8] hover:text-[#16191f] dark:hover:text-white hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e] rounded-[4px]"
            >
              <HelpCircle className="h-4 w-4" />
            </button>
            {openMenu === "help" && (
              <div className="absolute right-0 mt-1.5 w-72 bg-white dark:bg-[#161d26] border border-[#879596] dark:border-[#414d5c] rounded-[4px] shadow-lg p-3 z-50 text-xs space-y-2">
                <p className="font-bold">Amazon Route 53 Console Clone</p>
                <p className="text-[#545b64] dark:text-[#aab7b8] leading-relaxed">
                  Amazon Route 53 DNS Management Console backed by FastAPI and SQLite.
                </p>
                <div className="pt-2 border-t border-[#eaeded] dark:border-[#2a3644] flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onOpenShortcuts();
                    }}
                    className="text-left inline-flex items-center gap-1.5 text-[#0972d3] dark:text-[#539fe5] hover:underline font-medium"
                  >
                    <Keyboard className="h-3.5 w-3.5" />
                    Keyboard shortcuts (?)
                  </button>
                  <a
                    href={`${process.env.NEXT_PUBLIC_API_URL || ""}/docs`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#0972d3] dark:text-[#539fe5] hover:underline font-medium"
                  >
                    Backend Swagger API Docs (/docs)
                  </a>
                  <Link
                    href="/"
                    onClick={() => setOpenMenu(null)}
                    className="text-[#0972d3] dark:text-[#539fe5] hover:underline font-medium"
                  >
                    Public Product Overview
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Settings */}
          <div className="relative hidden md:block">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === "settings" ? null : "settings")}
              aria-label="Console settings"
              className="p-2 text-[#414d5c] dark:text-[#aab7b8] hover:text-[#16191f] dark:hover:text-white hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e] rounded-[4px]"
            >
              <Settings className="h-4 w-4" />
            </button>
            {openMenu === "settings" && (
              <div className="absolute right-0 mt-1.5 w-64 bg-white dark:bg-[#161d26] border border-[#879596] dark:border-[#414d5c] rounded-[4px] shadow-lg p-3 z-50 text-xs space-y-2.5">
                <p className="font-bold">Console Preferences</p>
                <div className="flex items-center justify-between pt-1 border-t border-[#eaeded] dark:border-[#2a3644]">
                  <span>Visual theme</span>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-[4px] bg-[#f2f3f3] dark:bg-[#0f141a] border border-[#d5dbdb] dark:border-[#414d5c] font-semibold"
                  >
                    {theme === "dark" ? (
                      <>
                        <Moon className="h-3 w-3 text-[#539fe5]" /> Dark
                      </>
                    ) : (
                      <>
                        <Sun className="h-3 w-3 text-[#0972d3]" /> Light
                      </>
                    )}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenShortcuts();
                  }}
                  className="w-full text-left text-[#0972d3] dark:text-[#539fe5] hover:underline font-medium"
                >
                  View keyboard shortcuts
                </button>
              </div>
            )}
          </div>

          {/* Region Selector */}
          <div className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === "region" ? null : "region")}
              className="inline-flex items-center gap-1 h-8 px-2 text-xs font-semibold hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e] rounded-[4px]"
            >
              <span>{selectedRegion.code === "global" ? "Global" : selectedRegion.code}</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#545b64] dark:text-[#aab7b8]" />
            </button>

            {openMenu === "region" && (
              <div className="absolute right-0 mt-1.5 w-72 bg-white dark:bg-[#161d26] border border-[#879596] dark:border-[#414d5c] rounded-[4px] shadow-lg py-1.5 z-50">
                <div className="px-3 py-1.5 border-b border-[#eaeded] dark:border-[#2a3644] text-[11px] font-semibold text-[#545b64] dark:text-[#aab7b8]">
                  Route 53 does not require region selection
                </div>
                {MOCK_REGIONS.map((region) => (
                  <button
                    key={region.code}
                    type="button"
                    onClick={() => {
                      setSelectedRegion(region);
                      setOpenMenu(null);
                      showToast({
                        title: "Console context updated",
                        message: `Selected ${region.label}`,
                        variant: "info",
                      });
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs hover:bg-[#f2f8fd] dark:hover:bg-[#1c2632] flex items-center justify-between"
                  >
                    <span
                      className={
                        selectedRegion.code === region.code
                          ? "font-bold text-[#0972d3] dark:text-[#539fe5]"
                          : ""
                      }
                    >
                      {region.label}
                    </span>
                    {selectedRegion.code === region.code && (
                      <Check className="h-3.5 w-3.5 text-[#0972d3] dark:text-[#539fe5]" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Account Menu */}
          <div className="relative ml-1 pl-1 border-l border-[#eaeded] dark:border-[#2a3644]">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === "account" ? null : "account")}
              className="inline-flex items-center gap-1.5 px-2 py-1 text-right hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e] rounded-[4px]"
            >
              <div className="leading-tight text-right">
                <div className="text-xs font-bold flex items-center gap-1">
                  <span className="max-w-[110px] sm:max-w-[160px] truncate">
                    {user?.username || "account"}
                  </span>
                  <span className="hidden xl:inline font-normal text-[#545b64] dark:text-[#aab7b8]">
                    ({rawAccountId})
                  </span>
                </div>
                <div className="text-[10px] text-[#545b64] dark:text-[#aab7b8] font-medium">
                  {user?.user_type === "iam" ? "IAM user" : "root"}
                </div>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-[#545b64] dark:text-[#aab7b8]" />
            </button>

            {openMenu === "account" && (
              <div className="absolute right-0 mt-1.5 w-72 bg-white dark:bg-[#161d26] border border-[#879596] dark:border-[#414d5c] rounded-[4px] shadow-lg z-50 text-xs">
                <div className="p-3 bg-[#fafafa] dark:bg-[#1c2632] border-b border-[#d5dbdb] dark:border-[#2a3644] space-y-1">
                  <p className="font-bold text-[13px]">{user?.username}</p>
                  <p className="text-[#545b64] dark:text-[#aab7b8] truncate">{user?.email}</p>
                  <p className="text-[11px] font-semibold text-[#0972d3] dark:text-[#539fe5]">
                    {user?.user_type === "iam" ? "IAM user" : "Root user"}
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[#545b64] dark:text-[#aab7b8]">
                      Account ID: {formattedAccountId}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyAccountId}
                      className="inline-flex items-center gap-1 text-[#0972d3] dark:text-[#539fe5] hover:underline"
                    >
                      {copiedId ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      {copiedId ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>
                <div className="p-1.5 space-y-0.5">
                  <Link
                    href="/hosted-zones"
                    onClick={() => setOpenMenu(null)}
                    className="block px-2.5 py-1.5 rounded-[4px] hover:bg-[#f2f8fd] dark:hover:bg-[#232f3e]"
                  >
                    My Hosted Zones
                  </Link>
                  <Link
                    href="/"
                    onClick={() => setOpenMenu(null)}
                    className="block px-2.5 py-1.5 rounded-[4px] hover:bg-[#f2f8fd] dark:hover:bg-[#232f3e]"
                  >
                    Public Product Page
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      logout();
                    }}
                    className="w-full text-left flex items-center gap-2 px-2.5 py-1.5 rounded-[4px] hover:bg-[#fdf3f1] dark:hover:bg-[#2a1212] text-[#d91515] dark:text-[#ff6b6b] font-semibold mt-0.5"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Secondary Console Sub-bar matching AWS Route 53 Breadcrumb Strip */}
      <div className="h-9 bg-white dark:bg-[#161d26] border-b border-[#d5dbdb] dark:border-[#2a3644] px-3 sm:px-4 flex items-center justify-between text-xs text-[#545b64] dark:text-[#aab7b8]">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="Toggle navigation sidebar"
            title={isSidebarOpen ? "Collapse navigation" : "Expand navigation"}
            className={`h-6 w-6 inline-flex items-center justify-center rounded-[4px] transition-colors ${
              isSidebarOpen
                ? "bg-[#0972d3] text-white hover:bg-[#0353a4]"
                : "text-[#414d5c] dark:text-[#aab7b8] hover:text-[#16191f] dark:hover:text-white hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e]"
            }`}
          >
            <PanelLeft className="h-3.5 w-3.5" />
          </button>
          <nav aria-label="Console breadcrumb" className="flex items-center gap-1.5 min-w-0 truncate">
            <Link href="/dashboard" className="text-[#0972d3] dark:text-[#539fe5] hover:underline font-medium">
              Route 53
            </Link>
            {pathname !== "/dashboard" && (
              <>
                {pathname.startsWith("/hosted-zones/") ? (
                  <>
                    <ChevronRight className="h-3.5 w-3.5 text-[#879596] shrink-0" />
                    <Link href="/hosted-zones" className="text-[#0972d3] dark:text-[#539fe5] hover:underline font-medium">
                      Hosted zones
                    </Link>
                    <ChevronRight className="h-3.5 w-3.5 text-[#879596] shrink-0" />
                    <span className="font-semibold text-[#16191f] dark:text-white truncate">
                      {pathname === "/hosted-zones/create"
                        ? "Create hosted zone"
                        : decodeURIComponent(pathname.replace("/hosted-zones/", ""))}
                    </span>
                  </>
                ) : (
                  (BREADCRUMB_MAP[pathname] || ["Console"]).map((segment, index, arr) => (
                    <React.Fragment key={segment}>
                      <ChevronRight className="h-3.5 w-3.5 text-[#879596] shrink-0" />
                      <span
                        className={
                          index === arr.length - 1
                            ? "font-semibold text-[#16191f] dark:text-white truncate"
                            : "text-[#545b64] dark:text-[#aab7b8] truncate"
                        }
                      >
                        {segment}
                      </span>
                    </React.Fragment>
                  ))
                )}
              </>
            )}
          </nav>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenShortcuts}
            aria-label="Console shortcuts and info"
            title="Keyboard shortcuts (?)"
            className="p-1.5 text-[#414d5c] dark:text-[#aab7b8] hover:text-[#16191f] dark:hover:text-white hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e] rounded-[4px]"
          >
            <Info className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onToggleConsoleToCode || onToggleCloudShell}
            aria-label="Toggle Console-to-Code drawer"
            title="Console-to-Code"
            className={`p-1.5 rounded-[4px] transition-colors ${
              isConsoleToCodeOpen
                ? "bg-[#0972d3] text-white hover:bg-[#0353a4]"
                : "text-[#414d5c] dark:text-[#aab7b8] hover:text-[#16191f] dark:hover:text-white hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e]"
            }`}
          >
            <PanelRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
