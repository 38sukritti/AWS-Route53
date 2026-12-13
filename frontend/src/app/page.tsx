"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Code2,
  ExternalLink,
  Globe,
  Menu,
  Minus,
  Moon,
  Plus,
  Sun,
  X,
} from "lucide-react";
import { AwsLogo } from "@/components/common/AwsLogo";
import {
  AccessShieldIcon,
  DnsRecordsIcon,
  DnsZoneIcon,
  TrafficRoutingIcon,
  ZoneTransferIcon,
} from "@/components/common/AwsServiceIcons";
import { Button } from "@/components/common/Button";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/context/ThemeContext";

interface AccordionItem {
  id: string;
  title: string;
  body: string;
  href?: string;
  linkLabel?: string;
}

const BENEFITS_ACCORDION: AccordionItem[] = [
  {
    id: "benefit-scale",
    title: "Route end users to your site reliably with globally-dispersed Domain Name System (DNS) servers and automatic scaling.",
    body: "Organize Public and Private Hosted Zones with unique Z0-prefixed identifiers and authoritative NS and SOA apex records created automatically for every new domain container.",
    href: "/hosted-zones",
    linkLabel: "Explore Hosted Zones",
  },
  {
    id: "benefit-setup",
    title: "Set up your DNS routing in minutes with domain management and structured record-set tooling.",
    body: "Create and edit A, AAAA, CNAME, TXT, MX, NS, PTR, SRV, CAA, and SOA records using type-specific form validation, TTL presets, Alias targets, Differentiators, and Record Protection.",
    href: "/signup",
    linkLabel: "Create Account",
  },
  {
    id: "benefit-bind",
    title: "Customize your DNS configurations with BIND zone file import previews and JSON/BIND export.",
    body: "Upload existing BIND master files to preview parsed lines and resolve conflicts before writing to SQLite, or export any hosted zone cleanly for portability.",
    href: "/login",
    linkLabel: "Open Route 53 Console",
  },
  {
    id: "benefit-isolation",
    title: "Isolate workloads safely with Argon2 password hashing and HTTP-only session controls.",
    body: "Every user account receives an isolated 12-digit AWS Account ID and strict per-user ownership checks enforced across all FastAPI endpoints.",
  },
];

const USE_CASES_ACCORDION: AccordionItem[] = [
  {
    id: "use-global",
    title: "Manage network traffic globally",
    body: "Model Simple, Weighted, Latency, Failover, and Geolocation routing policies across record sets, complete with Differentiator IDs and Health check associations.",
  },
  {
    id: "use-ha",
    title: "Build highly available applications",
    body: "Configure Alias records pointing to application endpoints and enable Evaluate target health and Record deletion protection on critical production apex records.",
  },
  {
    id: "use-private",
    title: "Run split-horizon private VPC DNS",
    body: "Create Private Hosted Zones associated with VPC IDs and AWS regions for internal microservices such as db.internal.corp.local.",
  },
  {
    id: "use-ops",
    title: "Automate bulk DNS maintenance",
    body: "Select multiple records to update TTL values in bulk, delete unprotected sets safely, or filter records across Automatic and Manual search modes.",
  },
];

const FAQ_ACCORDION: AccordionItem[] = [
  {
    id: "faq-real-dns",
    title: "Does this application publish real DNS records to the public internet?",
    body: "No. Hosted zones and DNS records in this workspace persist locally in a SQLite database via FastAPI without modifying public internet DNS.",
  },
  {
    id: "faq-record-types",
    title: "Which DNS record types are supported in the console?",
    body: "The console supports full CRUD, validation, and editing for all nine required Route 53 types (A, AAAA, CNAME, TXT, MX, NS, PTR, SRV, CAA) plus SOA records automatically generated for new hosted zones.",
  },
  {
    id: "faq-bind",
    title: "Can I import or export BIND zone files?",
    body: "Yes. Inside any Hosted Zone you can upload or paste a BIND master file using Import zone file to preview records and choose Skip or Overwrite on conflicts, or click Export BIND / Export JSON to download the zone.",
  },
  {
    id: "faq-pricing",
    title: "Is an AWS account or billing required?",
    body: "No AWS account or billing method is required. Pricing shown on this overview page is strictly informational reference data.",
  },
];

const RESOLUTION_STEPS = [
  {
    step: "01",
    title: "User queries hostname",
    desc: "A client requests api.example.com through a recursive DNS resolver.",
  },
  {
    step: "02",
    title: "Authoritative zone lookup",
    desc: "Route 53 locates the matching Hosted Zone via its delegated NS records.",
  },
  {
    step: "03",
    title: "Policy & record evaluation",
    desc: "Matching A, AAAA, CNAME, MX, SRV, TXT, or Alias record sets are evaluated.",
  },
  {
    step: "04",
    title: "Cached endpoint response",
    desc: "The target IP address or hostname and TTL are returned to the client.",
  },
];

export default function PublicLandingPage() {
  const { isAuthenticated, user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [featuresMenuOpen, setFeaturesMenuOpen] = useState(false);
  const [openBenefit, setOpenBenefit] = useState<string>("benefit-scale");
  const [openUseCase, setOpenUseCase] = useState<string>("use-global");
  const [openFaq, setOpenFaq] = useState<string>("faq-real-dns");
  const [activeStep, setActiveStep] = useState<number>(0);

  return (
    <div id="top" className="min-h-screen flex flex-col bg-white dark:bg-[#0b1016] text-[#16191f] dark:text-[#f2f3f3]">
      {/* Thin AWS Utility Strip matching aws.amazon.com/route53/ */}
      <div className="bg-[#16191f] text-[#d5dbdb] text-[12px] border-b border-[#2a3644]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-8 flex items-center justify-between gap-4">
          <span className="text-[11px] text-[#aab7b8] truncate">
            Amazon Web Services · Amazon Route 53 Cloud DNS Service
          </span>
          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1 text-[#d5dbdb]">
              <Globe className="h-3 w-3" />
              English
            </span>
            <a
              href={`${process.env.NEXT_PUBLIC_API_URL || ""}/docs`}
              target="_blank"
              rel="noreferrer"
              className="hover:text-white transition-colors hidden sm:inline"
            >
              API Docs
            </a>
            <a href="#support" className="hover:text-white transition-colors hidden sm:inline">
              Support
            </a>
            <Link href={isAuthenticated ? "/dashboard" : "/login"} className="hover:text-white transition-colors font-medium">
              {isAuthenticated ? `Console (${user?.username})` : "Sign in to console"}
            </Link>
          </div>
        </div>
      </div>

      {/* Main Public Product Header */}
      <header className="sticky top-0 z-40 bg-white dark:bg-[#161d26] border-b border-[#eaeded] dark:border-[#2a3644]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-7 min-w-0">
            <Link href="/" className="flex items-center gap-2 shrink-0">
              <AwsLogo theme={theme === "dark" ? "light" : "dark"} className="h-7" />
            </Link>

            <nav aria-label="Product navigation" className="hidden lg:flex items-center gap-6 text-[13px] font-medium">
              <a href="#overview" className="text-[#16191f] dark:text-[#d5dbdb] hover:text-[#0972d3] dark:hover:text-[#539fe5]">
                Overview
              </a>
              <a href="#benefits" className="text-[#16191f] dark:text-[#d5dbdb] hover:text-[#0972d3] dark:hover:text-[#539fe5]">
                Features
              </a>
              <a href="#how-it-works" className="text-[#16191f] dark:text-[#d5dbdb] hover:text-[#0972d3] dark:hover:text-[#539fe5]">
                How It Works
              </a>
              <a href="#pricing" className="text-[#16191f] dark:text-[#d5dbdb] hover:text-[#0972d3] dark:hover:text-[#539fe5]">
                Pricing
              </a>
              <a href="#documentation" className="text-[#16191f] dark:text-[#d5dbdb] hover:text-[#0972d3] dark:hover:text-[#539fe5]">
                Resources
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-3 shrink-0">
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
                <Link
                  href="/login"
                  className="hidden sm:inline-flex text-[13px] font-semibold text-[#16191f] dark:text-[#f2f3f3] hover:text-[#0972d3] dark:hover:text-[#539fe5] px-2 py-1.5"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-[13px] font-bold rounded-[6px] bg-[#16191f] dark:bg-[#ec7211] text-white hover:bg-[#232f3e] dark:hover:bg-[#dd6b10] transition-colors"
                >
                  Create Account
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
              {[
                { label: "Overview", href: "#overview" },
                { label: "Benefits", href: "#benefits" },
                { label: "How It Works", href: "#how-it-works" },
                { label: "Use Cases", href: "#use-cases" },
                { label: "Pricing", href: "#pricing" },
                { label: "FAQs", href: "#faqs" },
              ].map((item) => (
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

      {/* AWS Route 53 Floating Sub-Navigation + Warm Light Product Hero matching aws.amazon.com/route53/ */}
      <section
        id="overview"
        className="bg-gradient-to-b from-[#e9e8e4] via-[#f4f3f0] to-white dark:from-[#0f141a] dark:via-[#141c24] dark:to-[#0b1016] border-b border-[#eaeded] dark:border-[#2a3644]"
      >
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-5 pb-14">
          {/* Floating White Service Subnav Card */}
          <div className="relative bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[8px] shadow-sm px-5 h-12 flex items-center justify-between gap-4 mb-10">
            <div className="flex items-center gap-6 overflow-x-auto no-scrollbar">
              <span className="text-[13px] font-bold whitespace-nowrap text-[#16191f] dark:text-white">
                Amazon Route 53
              </span>
              <div className="flex items-center gap-5 text-[13px]">
                <a
                  href="#overview"
                  className="font-semibold text-[#16191f] dark:text-white border-b-2 border-[#16191f] dark:border-[#ff9900] py-3 whitespace-nowrap"
                >
                  Overview
                </a>
                <button
                  type="button"
                  onClick={() => setFeaturesMenuOpen((prev) => !prev)}
                  aria-expanded={featuresMenuOpen}
                  className="inline-flex items-center gap-1 text-[#545b64] dark:text-[#d5dbdb] hover:text-[#16191f] dark:hover:text-white py-3 whitespace-nowrap"
                >
                  <span>Features</span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                <a href="#pricing" className="text-[#545b64] dark:text-[#d5dbdb] hover:text-[#16191f] dark:hover:text-white py-3 whitespace-nowrap">
                  Pricing
                </a>
                <a href="#documentation" className="text-[#545b64] dark:text-[#d5dbdb] hover:text-[#16191f] dark:hover:text-white py-3 whitespace-nowrap">
                  Resources
                </a>
                <a href="#faqs" className="text-[#545b64] dark:text-[#d5dbdb] hover:text-[#16191f] dark:hover:text-white py-3 whitespace-nowrap">
                  FAQs
                </a>
              </div>
            </div>

            {featuresMenuOpen && (
              <div className="absolute left-4 top-14 z-30 w-80 bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] shadow-lg p-3 space-y-1.5 text-xs">
                <a
                  href="#benefits"
                  onClick={() => setFeaturesMenuOpen(false)}
                  className="block p-2 rounded-[4px] hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e]"
                >
                  <p className="font-bold">Hosted Zones (Public &amp; Private)</p>
                  <p className="text-[#545b64] dark:text-[#aab7b8]">Automatic NS &amp; SOA records with VPC metadata</p>
                </a>
                <a
                  href="#how-it-works"
                  onClick={() => setFeaturesMenuOpen(false)}
                  className="block p-2 rounded-[4px] hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e]"
                >
                  <p className="font-bold">DNS Records &amp; Routing Policies</p>
                  <p className="text-[#545b64] dark:text-[#aab7b8]">All 9 record types, SOA, Alias, and protection</p>
                </a>
                <a
                  href="#use-cases"
                  onClick={() => setFeaturesMenuOpen(false)}
                  className="block p-2 rounded-[4px] hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e]"
                >
                  <p className="font-bold">BIND Import &amp; JSON/BIND Export</p>
                  <p className="text-[#545b64] dark:text-[#aab7b8]">Line-by-line preview and bulk record actions</p>
                </a>
              </div>
            )}
          </div>

          {/* Breadcrumb matching aws.amazon.com/route53/ */}
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[#545b64] dark:text-[#aab7b8] mb-5">
            <a href="#overview" className="underline hover:text-[#16191f] dark:hover:text-white">
              Products
            </a>
            <ChevronRight className="h-3 w-3" />
            <a href="#products" className="underline hover:text-[#16191f] dark:hover:text-white">
              Networking and Content Delivery
            </a>
            <ChevronRight className="h-3 w-3" />
            <span className="font-semibold text-[#16191f] dark:text-white">Amazon Route 53</span>
          </nav>

          {/* Hero Content */}
          <div className="max-w-3xl space-y-5">
            <h1 className="text-3xl sm:text-[42px] font-bold tracking-tight text-[#16191f] dark:text-white leading-tight">
              Amazon Route 53 - DNS service
            </h1>
            <p className="text-base sm:text-lg text-[#3b414a] dark:text-[#d5dbdb] max-w-xl leading-relaxed">
              A reliable and cost-effective way to route end users to Internet applications
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href={isAuthenticated ? "/dashboard" : "/signup"}
                className="inline-flex items-center justify-center px-6 py-2.5 text-[13px] font-bold rounded-[6px] bg-[#16191f] dark:bg-[#ec7211] text-white hover:bg-[#232f3e] dark:hover:bg-[#dd6b10] transition-colors"
              >
                Get started with Route 53
              </Link>
              <Link
                href={isAuthenticated ? "/hosted-zones" : "/login"}
                className="inline-flex items-center justify-center px-6 py-2.5 text-[13px] font-bold rounded-[6px] bg-white dark:bg-[#161d26] text-[#16191f] dark:text-white border border-[#16191f] dark:border-[#414d5c] hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e] transition-colors"
              >
                {isAuthenticated ? "Open Hosted zones" : "Sign in to console"}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits of Route 53 — Interactive 2-Column Accordion */}
      <section id="benefits" className="max-w-[1200px] mx-auto w-full px-4 sm:px-6 py-14 border-b border-[#eaeded] dark:border-[#2a3644]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5">
            <h2 className="text-2xl sm:text-[28px] font-bold tracking-tight">Benefits of Route 53</h2>
            <p className="text-xs text-[#545b64] dark:text-[#aab7b8] mt-2">
              Expand each item below to review implemented console capabilities.
            </p>
          </div>

          <div className="lg:col-span-7 divide-y divide-[#d5dbdb] dark:divide-[#2a3644] border-t border-b border-[#d5dbdb] dark:border-[#2a3644]">
            {BENEFITS_ACCORDION.map((item) => {
              const isOpen = openBenefit === item.id;
              return (
                <div key={item.id} className="py-4">
                  <button
                    type="button"
                    onClick={() => setOpenBenefit(isOpen ? "" : item.id)}
                    aria-expanded={isOpen}
                    className="w-full flex items-start justify-between gap-4 text-left"
                  >
                    <span className="text-[15px] font-bold leading-snug text-[#16191f] dark:text-white">
                      {item.title}
                    </span>
                    <span className="mt-0.5 shrink-0 text-[#16191f] dark:text-[#d5dbdb]">
                      {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="mt-3 pr-8 text-[13px] text-[#545b64] dark:text-[#aab7b8] leading-relaxed space-y-2">
                      <p>{item.body}</p>
                      {item.href && item.linkLabel && (
                        <Link
                          href={item.href}
                          className="inline-flex items-center gap-1 font-semibold text-[#0972d3] dark:text-[#539fe5] hover:underline"
                        >
                          {item.linkLabel} <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works — 2-Column Narrative + Interactive Stepper matching aws.amazon.com/route53/ */}
      <section id="how-it-works" className="max-w-[1200px] mx-auto w-full px-4 sm:px-6 py-14 border-b border-[#eaeded] dark:border-[#2a3644] space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5">
            <h2 className="text-2xl sm:text-[28px] font-bold tracking-tight">How it works</h2>
          </div>
          <div className="lg:col-span-7 text-[13px] text-[#3b414a] dark:text-[#d5dbdb] leading-relaxed space-y-4">
            <p>
              Amazon Route 53 provides a highly available <a href="#products" className="underline text-[#0972d3] dark:text-[#539fe5]">Domain Name System (DNS)</a> control plane. Developers and administrators use Hosted Zones to translate readable names like <code className="font-mono">example.com</code> into IPv4/IPv6 addresses and service targets such as <code className="font-mono">192.0.2.1</code> across all nine standard record types and <code className="font-mono">SOA</code>.
            </p>
            <p>
              Every Hosted Zone, record set, routing policy, Alias target, Health check identifier, and deletion-protection setting persists transactionally in SQLite via a Python FastAPI backend with isolated per-user authorization.
            </p>
          </div>
        </div>

        {/* Official AWS Route 53 Explainer Video */}
        <div className="bg-[#fafafa] dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[8px] p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#16191f] dark:text-white">
                Video: What is Amazon Route 53?
              </h3>
              <p className="text-xs text-[#545b64] dark:text-[#aab7b8] mt-0.5">
                Official AWS overview of cloud DNS resolution, hosted zones, health checks, and routing policies.
              </p>
            </div>
            <a
              href="https://www.youtube.com/watch?v=R2pQhwkq6zs"
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-[#0972d3] dark:text-[#539fe5] hover:underline"
            >
              Watch on YouTube
            </a>
          </div>
          <div className="relative w-full aspect-video rounded-[6px] overflow-hidden border border-[#d5dbdb] dark:border-[#2a3644] bg-[#0f141a]">
            <iframe
              src="https://www.youtube-nocookie.com/embed/R2pQhwkq6zs"
              title="Amazon Route 53 Overview Video"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="absolute inset-0 w-full h-full border-0"
            />
          </div>
        </div>

        {/* Interactive 4-Step DNS Resolution Explorer */}
        <div className="bg-[#fafafa] dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[8px] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <span className="text-xs font-bold uppercase tracking-wider text-[#545b64] dark:text-[#aab7b8]">
              Interactive DNS Resolution Flow
            </span>
            <span className="text-xs text-[#545b64] dark:text-[#aab7b8]">
              Click any step to inspect how Route 53 evaluates queries
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {RESOLUTION_STEPS.map((s, idx) => {
              const selected = activeStep === idx;
              return (
                <button
                  key={s.step}
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  className={`text-left p-4 rounded-[6px] border transition-colors ${
                    selected
                      ? "bg-white dark:bg-[#0f141a] border-[#0972d3] dark:border-[#539fe5] shadow-sm"
                      : "bg-white/60 dark:bg-[#1c2632] border-[#d5dbdb] dark:border-[#2a3644] hover:border-[#879596]"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-mono text-xs font-bold text-[#0972d3] dark:text-[#539fe5]">
                      STEP {s.step}
                    </span>
                  </div>
                  <p className="text-sm font-bold">{s.title}</p>
                  <p className="text-xs text-[#545b64] dark:text-[#aab7b8] mt-1 leading-relaxed">
                    {s.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Use Cases — Interactive 2-Column Accordion */}
      <section id="use-cases" className="max-w-[1200px] mx-auto w-full px-4 sm:px-6 py-14 border-b border-[#eaeded] dark:border-[#2a3644]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5">
            <h2 className="text-2xl sm:text-[28px] font-bold tracking-tight">Use cases</h2>
          </div>

          <div className="lg:col-span-7 divide-y divide-[#d5dbdb] dark:divide-[#2a3644] border-t border-b border-[#d5dbdb] dark:border-[#2a3644]">
            {USE_CASES_ACCORDION.map((item) => {
              const isOpen = openUseCase === item.id;
              return (
                <div key={item.id} className="py-4">
                  <button
                    type="button"
                    onClick={() => setOpenUseCase(isOpen ? "" : item.id)}
                    aria-expanded={isOpen}
                    className="w-full flex items-start justify-between gap-4 text-left"
                  >
                    <span className="text-[15px] font-bold leading-snug text-[#16191f] dark:text-white">
                      {item.title}
                    </span>
                    <span className="mt-0.5 shrink-0 text-[#16191f] dark:text-[#d5dbdb]">
                      {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    </span>
                  </button>
                  {isOpen && (
                    <p className="mt-3 pr-8 text-[13px] text-[#545b64] dark:text-[#aab7b8] leading-relaxed">
                      {item.body}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Hosted Zone Architecture & Customer Reference Highlights */}
      <section id="products" className="max-w-[1200px] mx-auto w-full px-4 sm:px-6 py-14 space-y-10 border-b border-[#eaeded] dark:border-[#2a3644]">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: <DnsZoneIcon className="h-6 w-6" />,
              title: "Public Hosted Zones",
              desc: "Internet-facing domains with delegated NS & SOA records and public routing.",
            },
            {
              icon: <AccessShieldIcon className="h-6 w-6" />,
              title: "Private VPC Zones",
              desc: "Internal domain resolution scoped with VPC IDs and AWS regions.",
            },
            {
              icon: <DnsRecordsIcon className="h-6 w-6" />,
              title: "9 Record Types + SOA",
              desc: "Full validation for A, AAAA, CNAME, TXT, MX, NS, PTR, SRV, CAA, and SOA.",
            },
            {
              icon: <ZoneTransferIcon className="h-6 w-6" />,
              title: "BIND Import & Export",
              desc: "Preview BIND zone files before commit and export zones in BIND or JSON format.",
            },
          ].map((card) => (
            <div
              key={card.title}
              className="p-5 bg-[#fafafa] dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] space-y-2.5"
            >
              {card.icon}
              <h3 className="text-sm font-bold">{card.title}</h3>
              <p className="text-xs text-[#545b64] dark:text-[#aab7b8] leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </div>

        {/* Customers Reference Section matching aws.amazon.com/route53/ */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-bold tracking-tight">Customers</h2>
            <span className="text-xs text-[#545b64] dark:text-[#aab7b8]">
              Reference industry workloads modeled in Amazon Route 53
            </span>
          </div>
          <div className="rounded-[8px] overflow-hidden border border-[#d5dbdb] dark:border-[#2a3644] divide-y divide-[#2a3644]">
            <div className="bg-gradient-to-r from-[#1f2933] to-[#2c3a47] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <span className="text-xs font-bold uppercase tracking-wider text-[#ff9900]">
                  Financial Services Reference
                </span>
                <h3 className="text-lg sm:text-xl font-bold">
                  Capital One improves cloud resilience with Amazon Route 53
                </h3>
                <p className="text-xs text-[#d5dbdb] max-w-2xl">
                  Multi-region failover and health-checked DNS records enable predictable disaster recovery workflows.
                </p>
              </div>
              <TrafficRoutingIcon className="h-8 w-8 text-[#ff9900] shrink-0" />
            </div>
            <div className="bg-gradient-to-r from-[#141920] to-[#232b35] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <span className="text-xs font-bold uppercase tracking-wider text-[#539fe5]">
                  Streaming Infrastructure Reference
                </span>
                <h3 className="text-lg sm:text-xl font-bold">
                  Netflix improved application resiliency with Amazon Route 53
                </h3>
                <p className="text-xs text-[#d5dbdb] max-w-2xl">
                  Weighted and latency-based routing policies distribute global traffic cleanly across active endpoints.
                </p>
              </div>
              <TrafficRoutingIcon className="h-8 w-8 text-[#539fe5] shrink-0" />
            </div>
          </div>
        </div>
      </section>

      {/* Informational Pricing */}
      <section id="pricing" className="bg-[#fafafa] dark:bg-[#121820] border-b border-[#d5dbdb] dark:border-[#2a3644]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold">Reference pricing overview (Informational Only)</h2>
              <p className="text-sm text-[#545b64] dark:text-[#aab7b8] mt-1">
                No billing or payment processing exists in this application. Figures below are informational examples only.
              </p>
            </div>
            <span className="px-2.5 py-1 text-xs font-semibold rounded-[4px] bg-[#fffaf0] dark:bg-[#2a2110] text-[#8d6605] dark:text-[#ffbd4a] border border-[#8d6605]/30">
              Informational Reference Pricing
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-5 bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] space-y-2">
              <p className="font-bold text-sm">Hosted Zones</p>
              <p className="text-2xl font-bold">
                $0.50 <span className="text-xs font-normal text-[#545b64] dark:text-[#aab7b8]">/ zone / month (reference)</span>
              </p>
              <p className="text-[#545b64] dark:text-[#aab7b8]">
                Free to create and manage Public and Private Hosted Zones inside this workspace.
              </p>
            </div>
            <div className="p-5 bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] space-y-2">
              <p className="font-bold text-sm">Standard DNS Queries</p>
              <p className="text-2xl font-bold">
                $0.40 <span className="text-xs font-normal text-[#545b64] dark:text-[#aab7b8]">/ 1M queries (reference)</span>
              </p>
              <p className="text-[#545b64] dark:text-[#aab7b8]">
                Informational AWS benchmark; all operations here execute against your FastAPI + SQLite database.
              </p>
            </div>
            <div className="p-5 bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] space-y-2">
              <p className="font-bold text-sm">Console Workspace</p>
              <p className="text-2xl font-bold text-[#037f0c] dark:text-[#4ade80]">
                $0.00 <span className="text-xs font-normal text-[#545b64] dark:text-[#aab7b8]">/ always free</span>
              </p>
              <p className="text-[#545b64] dark:text-[#aab7b8]">
                Includes all 9 required DNS record types, SOA records, BIND import preview, and bulk actions.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQs + Resources */}
      <section id="faqs" className="max-w-[1200px] mx-auto w-full px-4 sm:px-6 py-14 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5">
            <h2 className="text-2xl font-bold tracking-tight">FAQs</h2>
          </div>
          <div className="lg:col-span-7 divide-y divide-[#d5dbdb] dark:divide-[#2a3644] border-t border-b border-[#d5dbdb] dark:border-[#2a3644]">
            {FAQ_ACCORDION.map((item) => {
              const isOpen = openFaq === item.id;
              return (
                <div key={item.id} className="py-4">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? "" : item.id)}
                    aria-expanded={isOpen}
                    className="w-full flex items-start justify-between gap-4 text-left"
                  >
                    <span className="text-sm font-bold leading-snug text-[#16191f] dark:text-white">
                      {item.title}
                    </span>
                    <span className="mt-0.5 shrink-0 text-[#16191f] dark:text-[#d5dbdb]">
                      {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    </span>
                  </button>
                  {isOpen && (
                    <p className="mt-2.5 pr-8 text-[13px] text-[#545b64] dark:text-[#aab7b8] leading-relaxed">
                      {item.body}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div id="documentation" className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-[#fafafa] dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] p-6 space-y-3">
            <h3 className="text-base font-bold">Documentation &amp; API Reference</h3>
            <p className="text-xs text-[#545b64] dark:text-[#aab7b8]">
              Inspect interactive FastAPI OpenAPI docs or review official Amazon Route 53 developer guides.
            </p>
            <div className="flex flex-wrap gap-4 pt-1 text-xs font-semibold">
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

          <div id="support" className="bg-[#fafafa] dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] p-6 space-y-3">
            <h3 className="text-base font-bold">Ready to launch your DNS console?</h3>
            <p className="text-xs text-[#545b64] dark:text-[#aab7b8]">
              Sign in with the demo account or create an isolated account in seconds.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Link href="/signup">
                <Button variant="primary" size="sm">Create Account</Button>
              </Link>
              <Link href="/login">
                <Button variant="secondary" size="sm">Sign In</Button>
              </Link>
              <Link href="/dashboard">
                <Button variant="ghost" size="sm">Open Console</Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column Dark AWS Product Footer matching aws.amazon.com/route53/ */}
      <footer className="mt-auto bg-[#16191f] text-[#d5dbdb] border-t border-[#2a3644]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#2a3644]">
            <Link
              href={isAuthenticated ? "/dashboard" : "/signup"}
              className="inline-flex items-center justify-center px-5 py-2 text-xs font-bold rounded-[6px] bg-white text-[#16191f] hover:bg-[#eaeded] transition-colors"
            >
              Create a Route 53 console account
            </Link>
            <a
              href="#top"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:underline"
            >
              Back to top <ArrowUp className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 text-xs">
            <div className="space-y-2">
              <p className="font-bold text-white">Learn</p>
              <ul className="space-y-1.5 text-[#aab7b8]">
                <li><a href="#overview" className="hover:text-white">Route 53 Overview</a></li>
                <li><a href="#benefits" className="hover:text-white">Benefits of Route 53</a></li>
                <li><a href="#how-it-works" className="hover:text-white">How DNS Works</a></li>
                <li><a href="#use-cases" className="hover:text-white">Use Cases</a></li>
              </ul>
            </div>
            <div className="space-y-2">
              <p className="font-bold text-white">Console Modules</p>
              <ul className="space-y-1.5 text-[#aab7b8]">
                <li><Link href="/dashboard" className="hover:text-white">Dashboard</Link></li>
                <li><Link href="/hosted-zones" className="hover:text-white">Hosted Zones</Link></li>
                <li><Link href="/dns-records" className="hover:text-white">DNS Records</Link></li>
                <li><Link href="/hosted-zones/create" className="hover:text-white">Create Hosted Zone</Link></li>
              </ul>
            </div>
            <div className="space-y-2">
              <p className="font-bold text-white">Developers</p>
              <ul className="space-y-1.5 text-[#aab7b8]">
                <li>
                  <a href={`${process.env.NEXT_PUBLIC_API_URL || ""}/docs`} target="_blank" rel="noreferrer" className="hover:text-white">
                    FastAPI Swagger UI
                  </a>
                </li>
                <li>
                  <a href="https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/Welcome.html" target="_blank" rel="noreferrer" className="hover:text-white">
                    Route 53 Developer Guide
                  </a>
                </li>
                <li><a href="#pricing" className="hover:text-white">Reference Pricing</a></li>
                <li><a href="#faqs" className="hover:text-white">FAQs</a></li>
              </ul>
            </div>
            <div className="space-y-2">
              <p className="font-bold text-white">Account &amp; Help</p>
              <ul className="space-y-1.5 text-[#aab7b8]">
                <li><Link href="/login" className="hover:text-white">Sign In</Link></li>
                <li><Link href="/signup" className="hover:text-white">Create Account</Link></li>
                <li><a href="#support" className="hover:text-white">Support Overview</a></li>
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-[#2a3644] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[11px] text-[#aab7b8]">
            <div className="flex items-center gap-3">
              <AwsLogo theme="light" className="h-5" />
              <span>
                Amazon Route 53 DNS Management Console — Next.js, FastAPI, and SQLite.
              </span>
            </div>
            <span>Next.js · FastAPI · SQLite</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
