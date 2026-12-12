"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Code2,
  ExternalLink,
  HelpCircle,
  Menu,
  Moon,
  Server,
  Sun,
  X,
} from "lucide-react";
import { AwsLogo } from "@/components/common/AwsLogo";
import {
  AccessShieldIcon,
  DnsRecordsIcon,
  DnsZoneIcon,
  PersistentStoreIcon,
  ResolutionStepIcon,
  TrafficRoutingIcon,
  ZoneTransferIcon,
} from "@/components/common/AwsServiceIcons";
import { Button } from "@/components/common/Button";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/context/ThemeContext";

const NAV_LINKS = [
  { label: "Products", href: "#products" },
  { label: "Features", href: "#features" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "Pricing", href: "#pricing" },
  { label: "Documentation", href: "#documentation" },
  { label: "Support", href: "#support" },
];

const FEATURE_CARDS = [
  {
    icon: <DnsZoneIcon className="h-7 w-7 text-[#16191f] dark:text-[#f2f3f3]" />,
    title: "Public & Private Hosted Zones",
    desc: "Organize internet-facing domains and simulated internal VPC domains with unique Z0-prefixed Zone IDs and metadata.",
  },
  {
    icon: <DnsRecordsIcon className="h-7 w-7 text-[#16191f] dark:text-[#f2f3f3]" />,
    title: "All 9 DNS Record Types",
    desc: "Create, validate, and edit A, AAAA, CNAME, TXT, MX, NS, PTR, SRV, and CAA records with type-specific editors.",
  },
  {
    icon: <ZoneTransferIcon className="h-7 w-7 text-[#16191f] dark:text-[#f2f3f3]" />,
    title: "BIND Import, JSON & BIND Export",
    desc: "Preview BIND master zone files with line-level validation and conflict checks before committing, or export zones cleanly.",
  },
  {
    icon: <TrafficRoutingIcon className="h-7 w-7 text-[#16191f] dark:text-[#f2f3f3]" />,
    title: "Routing Policies Simulation",
    desc: "Model Simple, Weighted, Latency, Failover, and Geolocation routing metadata on every DNS record set.",
  },
  {
    icon: <AccessShieldIcon className="h-7 w-7 text-[#16191f] dark:text-[#f2f3f3]" />,
    title: "Isolated Per-User Control Plane",
    desc: "Argon2 password hashing, HttpOnly JWT sessions, server-side revocation, and strict ownership verification on every endpoint.",
  },
  {
    icon: <PersistentStoreIcon className="h-7 w-7 text-[#16191f] dark:text-[#f2f3f3]" />,
    title: "Transactional SQLite Persistence",
    desc: "Backed by FastAPI, SQLAlchemy ORM, and Alembic migrations so zones and records persist across restarts.",
  },
];

export default function PublicLandingPage() {
  const { isAuthenticated, user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#f2f3f3] dark:bg-[#0b1016] text-[#16191f] dark:text-[#f2f3f3]">
      {/* Public Product Header */}
      <header className="sticky top-0 z-40 bg-white dark:bg-[#161d26] border-b border-[#d5dbdb] dark:border-[#2a3644]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 min-w-0">
            <Link href="/" className="flex items-center gap-2.5 shrink-0">
              <AwsLogo theme={theme === "dark" ? "light" : "dark"} className="h-7" />
              <span className="hidden sm:inline text-xs font-bold text-[#545b64] dark:text-[#aab7b8] border-l border-[#d5dbdb] dark:border-[#414d5c] pl-2.5">
                Route 53
              </span>
            </Link>

            <nav aria-label="Product navigation" className="hidden lg:flex items-center gap-5 text-[13px] font-medium">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="text-[#16191f] dark:text-[#d5dbdb] hover:text-[#0972d3] dark:hover:text-[#539fe5] transition-colors whitespace-nowrap"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="p-2 rounded-[4px] text-[#545b64] dark:text-[#aab7b8] hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e]"
            >
              {theme === "dark" ? <Sun className="h-4 w-4 text-[#ff9900]" /> : <Moon className="h-4 w-4" />}
            </button>

            {isAuthenticated ? (
              <Link href="/dashboard" className="hidden sm:inline-flex">
                <Button variant="primary" size="md">
                  <span>Open Console ({user?.username})</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/login" className="hidden sm:inline-flex">
                  <Button variant="secondary" size="md">
                    Sign In
                  </Button>
                </Link>
                <Link href="/signup" className="hidden sm:inline-flex">
                  <Button variant="primary" size="md">
                    Create Account
                  </Button>
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle product menu"
              className="lg:hidden p-2 rounded-[4px] text-[#16191f] dark:text-[#f2f3f3] hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e]"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#d5dbdb] dark:border-[#2a3644] bg-white dark:bg-[#161d26] px-4 py-3 space-y-2">
            <div className="grid grid-cols-2 gap-2 text-xs font-medium pb-2">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-2.5 py-2 rounded-[4px] hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e]"
                >
                  {item.label}
                </a>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 pt-2 border-t border-[#eaeded] dark:border-[#2a3644]">
              {isAuthenticated ? (
                <Link href="/dashboard" className="flex-1" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="primary" className="w-full">
                    Open Console
                  </Button>
                </Link>
              ) : (
                <>
                  <Link href="/login" className="flex-1" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="secondary" className="w-full">
                      Sign In
                    </Button>
                  </Link>
                  <Link href="/signup" className="flex-1" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="primary" className="w-full">
                      Create Account
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="bg-[#0f141a] text-white border-b border-[#232f3e]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#aab7b8]">
              Network &amp; Content Delivery · Educational Cloud DNS Simulation
            </p>

            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-tight">
              Amazon Route 53
            </h1>
            <p className="text-lg sm:text-2xl text-[#f2f3f3] font-normal">
              A reliable, developer-friendly way to route users to internet applications.
            </p>
            <p className="text-sm text-[#aab7b8] max-w-2xl leading-relaxed">
              Manage simulated Public and Private Hosted Zones, configure all nine standard DNS record types, import or export BIND master files, and explore AWS Cloudscape console workflows backed by FastAPI and SQLite.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {isAuthenticated ? (
                <Link href="/dashboard">
                  <Button variant="primary" size="lg">
                    <span>Go to Route 53 Console</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              ) : (
                <>
                  <Link href="/signup">
                    <Button variant="primary" size="lg">
                      <span>Create Simulation Account</span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex items-center justify-center h-9 px-4 text-sm font-semibold rounded-[4px] bg-[#1c2632] text-white border border-[#414d5c] hover:bg-[#232f3e] hover:border-[#687078] transition-colors whitespace-nowrap"
                  >
                    Sign In to Console
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-[#161d26] border border-[#2a3644] rounded-[8px] p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[#2a3644] pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#aab7b8]">
                  Simulated DNS Control Plane
                </span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-[4px] bg-[#0f141a] text-[#ff9900] border border-[#414d5c]">
                  Global
                </span>
              </div>
              <div className="space-y-2.5 font-mono text-xs">
                <div className="p-2.5 rounded-[4px] bg-[#0f141a] border border-[#2a3644] flex items-center justify-between gap-2">
                  <span className="text-[#539fe5] truncate">arcfront-cloud.com</span>
                  <span className="text-[#aab7b8] shrink-0">PUBLIC · Z0...</span>
                </div>
                <div className="p-2.5 rounded-[4px] bg-[#0f141a] border border-[#2a3644] flex items-center justify-between gap-2">
                  <span className="text-[#d5dbdb] truncate">A · 52.94.236.248</span>
                  <span className="text-[#4ade80] shrink-0">TTL 300s</span>
                </div>
                <div className="p-2.5 rounded-[4px] bg-[#0f141a] border border-[#2a3644] flex items-center justify-between gap-2">
                  <span className="text-[#d5dbdb] truncate">MX · 10 inbound-smtp...</span>
                  <span className="text-[#aab7b8] shrink-0">Simple</span>
                </div>
                <div className="p-2.5 rounded-[4px] bg-[#0f141a] border border-[#2a3644] flex items-center justify-between gap-2">
                  <span className="text-[#d5dbdb] truncate">SRV · _sip._tcp</span>
                  <span className="text-[#ff9900] shrink-0">Weighted</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DNS Resolution Explanation (#how-it-works) */}
      <section id="how-it-works" className="max-w-[1360px] mx-auto w-full px-4 sm:px-6 py-12">
        <div className="mb-6">
          <h2 className="text-2xl font-bold">How DNS resolution works with Route 53</h2>
          <p className="text-sm text-[#545b64] dark:text-[#aab7b8] mt-1">
            Understand how domain queries translate human-readable names into IP addresses and service targets.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              step: 1 as const,
              label: "01",
              title: "User requests domain",
              desc: "A browser or application looks up a hostname such as api.example.com through a recursive DNS resolver.",
            },
            {
              step: 2 as const,
              label: "02",
              title: "Route 53 authoritative lookup",
              desc: "The resolver queries the Hosted Zone's authoritative NS records to locate the matching zone container.",
            },
            {
              step: 3 as const,
              label: "03",
              title: "Record & routing evaluation",
              desc: "Route 53 selects the matching record set (A, AAAA, CNAME, MX, SRV, TXT, etc.) and routing policy.",
            },
            {
              step: 4 as const,
              label: "04",
              title: "Endpoint response returned",
              desc: "The resolved IP address or target hostname is returned with the configured TTL for client caching.",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <ResolutionStepIcon step={item.step} className="h-6 w-6 text-[#16191f] dark:text-[#f2f3f3]" />
                <span className="font-mono text-xs font-bold text-[#545b64] dark:text-[#aab7b8]">
                  {item.label}
                </span>
              </div>
              <h3 className="text-sm font-bold">{item.title}</h3>
              <p className="text-xs text-[#545b64] dark:text-[#aab7b8] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Feature Cards (#features) */}
      <section id="features" className="bg-white dark:bg-[#121820] border-y border-[#d5dbdb] dark:border-[#2a3644]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-12">
          <div className="mb-6">
            <h2 className="text-2xl font-bold">Core platform capabilities</h2>
            <p className="text-sm text-[#545b64] dark:text-[#aab7b8] mt-1">
              Full-stack architecture built with Next.js App Router, TypeScript, Tailwind CSS, FastAPI, and SQLite.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURE_CARDS.map((card) => (
              <div
                key={card.title}
                className="bg-[#fafafa] dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] p-5 space-y-3"
              >
                <div className="pb-1 border-b border-[#eaeded] dark:border-[#2a3644] flex items-center justify-between">
                  {card.icon}
                </div>
                <h3 className="text-sm font-bold">{card.title}</h3>
                <p className="text-xs text-[#545b64] dark:text-[#aab7b8] leading-relaxed">{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Public vs Private Hosted Zones & Routing Policies (#products) */}
      <section id="products" className="max-w-[1360px] mx-auto w-full px-4 sm:px-6 py-12 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] p-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <DnsZoneIcon className="h-6 w-6 text-[#16191f] dark:text-[#f2f3f3]" />
              <h3 className="text-lg font-bold">Public Hosted Zones</h3>
            </div>
            <p className="text-xs text-[#545b64] dark:text-[#aab7b8] leading-relaxed">
              A public hosted zone defines how traffic is routed on the internet for a domain (such as <code className="font-mono">example.com</code>) and its subdomains.
            </p>
            <ul className="space-y-1.5 text-xs text-[#545b64] dark:text-[#aab7b8] border-t border-[#eaeded] dark:border-[#2a3644] pt-3">
              <li>• Websites, public APIs, SPF/DKIM TXT, and MX mail routing</li>
              <li>• Delegated NS records and CAA certificate authority policies</li>
            </ul>
          </div>

          <div className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] p-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <AccessShieldIcon className="h-6 w-6 text-[#16191f] dark:text-[#f2f3f3]" />
              <h3 className="text-lg font-bold">Private Hosted Zones (Simulated VPC)</h3>
            </div>
            <p className="text-xs text-[#545b64] dark:text-[#aab7b8] leading-relaxed">
              A private hosted zone routes DNS traffic inside one or more Amazon Virtual Private Clouds (simulated via VPC ID and AWS Region metadata).
            </p>
            <ul className="space-y-1.5 text-xs text-[#545b64] dark:text-[#aab7b8] border-t border-[#eaeded] dark:border-[#2a3644] pt-3">
              <li>• Internal service discovery (e.g., <code className="font-mono">db.internal.corp.local</code>)</li>
              <li>• Split-horizon DNS without exposing internal hostnames publicly</li>
            </ul>
          </div>
        </div>

        {/* DNS Routing Explanation */}
        <div className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] p-6">
          <h3 className="text-lg font-bold mb-1">Supported DNS routing policy metadata</h3>
          <p className="text-xs text-[#545b64] dark:text-[#aab7b8] mb-4">
            Every record set can store a simulated routing policy reflecting real-world Route 53 traffic strategies:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
            {[
              { name: "Simple", desc: "Direct single or multi-value response for standard domains." },
              { name: "Weighted", desc: "Distribute traffic across endpoints by percentage weights." },
              { name: "Latency", desc: "Route users to the region providing lowest network latency." },
              { name: "Failover", desc: "Active-passive primary and secondary endpoint failover." },
              { name: "Geolocation", desc: "Serve region-specific responses based on user geography." },
            ].map((policy) => (
              <div
                key={policy.name}
                className="p-3.5 bg-[#fafafa] dark:bg-[#0f141a] border border-[#eaeded] dark:border-[#2a3644] rounded-[4px]"
              >
                <p className="font-bold text-[#0972d3] dark:text-[#539fe5]">{policy.name}</p>
                <p className="text-[#545b64] dark:text-[#aab7b8] mt-1 leading-relaxed">{policy.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Informational / Simulated Pricing (#pricing) */}
      <section id="pricing" className="bg-white dark:bg-[#121820] border-y border-[#d5dbdb] dark:border-[#2a3644]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-12">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold">Reference pricing overview (Informational Only)</h2>
              <p className="text-sm text-[#545b64] dark:text-[#aab7b8] mt-1">
                No billing, credit cards, or payment processing exist in this application. Values below are informational reference examples.
              </p>
            </div>
            <span className="px-2.5 py-1 text-xs font-semibold rounded-[4px] bg-[#fffaf0] dark:bg-[#2a2110] text-[#8d6605] dark:text-[#ffbd4a] border border-[#8d6605]/30">
              Simulated / Informational Pricing
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-5 bg-[#fafafa] dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] space-y-2">
              <p className="font-bold text-sm">Hosted Zones</p>
              <p className="text-2xl font-bold text-[#16191f] dark:text-white">$0.50 <span className="text-xs font-normal text-[#545b64] dark:text-[#aab7b8]">/ hosted zone / month (reference)</span></p>
              <p className="text-[#545b64] dark:text-[#aab7b8]">
                First 25 hosted zones in typical AWS pricing tiers; free to create and test in this local simulation.
              </p>
            </div>
            <div className="p-5 bg-[#fafafa] dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] space-y-2">
              <p className="font-bold text-sm">Standard DNS Queries</p>
              <p className="text-2xl font-bold text-[#16191f] dark:text-white">$0.40 <span className="text-xs font-normal text-[#545b64] dark:text-[#aab7b8]">/ 1M queries (reference)</span></p>
              <p className="text-[#545b64] dark:text-[#aab7b8]">
                Informational benchmark for standard A/AAAA/CNAME/TXT resolution; all queries here are local SQLite operations.
              </p>
            </div>
            <div className="p-5 bg-[#fafafa] dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] space-y-2">
              <p className="font-bold text-sm">Simulation Environment</p>
              <p className="text-2xl font-bold text-[#037f0c] dark:text-[#4ade80]">$0.00 <span className="text-xs font-normal text-[#545b64] dark:text-[#aab7b8]">/ always free locally</span></p>
              <p className="text-[#545b64] dark:text-[#aab7b8]">
                No AWS account, billing setup, or real DNS infrastructure is required to use this console.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Documentation & Support (#documentation / #support) */}
      <section id="documentation" className="max-w-[1360px] mx-auto w-full px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] p-6 space-y-3">
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-[#16191f] dark:text-[#f2f3f3]" />
              <h2 className="text-lg font-bold">Documentation &amp; API Reference</h2>
            </div>
            <p className="text-xs text-[#545b64] dark:text-[#aab7b8]">
              Explore the interactive FastAPI Swagger documentation or official Amazon Route 53 developer reference.
            </p>
            <div className="flex flex-wrap gap-3 pt-1 text-xs font-semibold">
              <a
                href={`${process.env.NEXT_PUBLIC_API_URL || ""}/docs`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-[#0972d3] dark:text-[#539fe5] hover:underline"
              >
                <Code2 className="h-3.5 w-3.5" />
                FastAPI Swagger Docs (/docs)
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/Welcome.html"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-[#0972d3] dark:text-[#539fe5] hover:underline"
              >
                AWS Route 53 Developer Guide
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          <div id="support" className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] p-6 space-y-3">
            <div className="flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-[#16191f] dark:text-[#f2f3f3]" />
              <h2 className="text-lg font-bold">Support &amp; Getting Started</h2>
            </div>
            <p className="text-xs text-[#545b64] dark:text-[#aab7b8]">
              Create a new isolated simulation account in seconds or sign in to an existing account to manage Hosted Zones and DNS records.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Link href="/signup">
                <Button variant="primary" size="sm">
                  Create Account
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="secondary" size="sm">
                  Sign In
                </Button>
              </Link>
              <Link href="/dashboard">
                <Button variant="ghost" size="sm">
                  <Server className="h-3.5 w-3.5" />
                  Console Dashboard
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-[#0f141a] text-[#aab7b8] border-t border-[#232f3e]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <AwsLogo theme="light" className="h-6" />
            <span>
              Independent educational simulation inspired by Amazon Route 53 — not an official AWS service.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/login" className="hover:text-white">
              Sign In
            </Link>
            <Link href="/signup" className="hover:text-white">
              Create Account
            </Link>
            <a
              href={`${process.env.NEXT_PUBLIC_API_URL || ""}/docs`}
              target="_blank"
              rel="noreferrer"
              className="hover:text-white"
            >
              API Docs
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
