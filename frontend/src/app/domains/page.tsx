"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronDown,
  Download,
  Edit3,
  Eye,
  ExternalLink,
  Info,
  Lock,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
  X,
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Button } from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { Modal } from "@/components/common/Modal";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Pagination } from "@/components/common/Pagination";
import { EmptyState } from "@/components/common/EmptyState";
import { SkeletonTable } from "@/components/common/Loading";
import { useToast } from "@/context/ToastContext";
import { recordConsoleAction } from "@/lib/console-recorder";
import { formatUtcTimestamp } from "@/lib/utils";
import { isValidDomainName } from "@/lib/validations";
import { ApiError } from "@/services/api";
import { domainsService } from "@/services/domains.service";
import { DomainQueryParams, RegisteredDomain } from "@/types/domain";

export default function RegisteredDomainsPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<RegisteredDomain[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [params, setParams] = useState<DomainQueryParams>({
    search: "",
    sort_by: "created_at",
    sort_order: "desc",
    page: 1,
    page_size: 10,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showInfo, setShowInfo] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  // Selection
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedDomain = items.find((d) => d.domain_id === selectedId) || null;

  // Create modal
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [newDomainName, setNewDomainName] = useState("");
  const [regYears, setRegYears] = useState(1);
  const [regAutoRenew, setRegAutoRenew] = useState(true);
  const [regTransferLock, setRegTransferLock] = useState(true);
  const [regPrivacy, setRegPrivacy] = useState(true);
  const [regEmail, setRegEmail] = useState("");
  const [regCreateZone, setRegCreateZone] = useState(true);
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // View / Edit / Delete modals
  const [viewingDomain, setViewingDomain] = useState<RegisteredDomain | null>(null);
  const [editingDomain, setEditingDomain] = useState<RegisteredDomain | null>(null);
  const [editAutoRenew, setEditAutoRenew] = useState(true);
  const [editTransferLock, setEditTransferLock] = useState(true);
  const [editPrivacy, setEditPrivacy] = useState(true);
  const [editEmail, setEditEmail] = useState("");
  const [editExtendYears, setEditExtendYears] = useState(0);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const [deletingDomain, setDeletingDomain] = useState<RegisteredDomain | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Restore & Transfer-in modals
  const [transferMenuOpen, setTransferMenuOpen] = useState(false);
  const [isRestoreOpen, setIsRestoreOpen] = useState(false);
  const [restoreTargetId, setRestoreTargetId] = useState("");
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [transferDomainName, setTransferDomainName] = useState("");
  const [transferAuthCode, setTransferAuthCode] = useState("");
  const [transferCreateZone, setTransferCreateZone] = useState(true);
  const [transferError, setTransferError] = useState<string | null>(null);
  const [isTransferring, setIsTransferring] = useState(false);

  const fetchDomains = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await domainsService.list(params);
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to load registered domains";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [params]);

  useEffect(() => {
    fetchDomains();
  }, [fetchDomains]);

  useEffect(() => {
    if (selectedId && !items.some((d) => d.domain_id === selectedId)) {
      setSelectedId(null);
    }
  }, [items, selectedId]);

  const openEditModal = (dom: RegisteredDomain) => {
    setEditingDomain(dom);
    setEditAutoRenew(dom.auto_renew);
    setEditTransferLock(dom.transfer_lock);
    setEditPrivacy(dom.privacy_protection);
    setEditEmail(dom.contact_email);
    setEditExtendYears(0);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newDomainName.trim().toLowerCase().replace(/\.+$/, "");
    if (!cleaned || !isValidDomainName(cleaned)) {
      setCreateError("Enter a valid domain name (e.g., mycompany.com)");
      return;
    }
    setCreateError(null);
    setIsCreating(true);
    try {
      const created = await domainsService.create({
        domain_name: cleaned,
        registration_years: regYears,
        auto_renew: regAutoRenew,
        transfer_lock: regTransferLock,
        privacy_protection: regPrivacy,
        contact_email: regEmail.trim(),
        create_hosted_zone: regCreateZone,
      });
      recordConsoleAction({
        operation: "RegisterDomain",
        type: "Write",
        region: "us-east-1",
        target: created.domain_name,
        cliCommand: `aws route53domains register-domain --domain-name ${created.domain_name} --duration-in-years ${regYears}`,
        sdkSnippet: `await domainsClient.send(new RegisterDomainCommand({ DomainName: "${created.domain_name}", DurationInYears: ${regYears} }));`,
        cfnSnippet: `  RegisteredDomain${created.domain_id.replace(/[^a-zA-Z0-9]/g, "")}:\n    Type: AWS::Route53::HostedZone\n    Properties:\n      Name: "${created.domain_name}."`,
      });
      setIsRegisterOpen(false);
      setNewDomainName("");
      await fetchDomains();
      showToast({
        title: "Domain registered",
        message: `${created.domain_name} registered${created.hosted_zone_id ? ` with Hosted Zone ${created.hosted_zone_id}` : ""}`,
        variant: "success",
      });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Could not register domain";
      setCreateError(msg);
      showToast({ title: "Registration failed", message: msg, variant: "error" });
    } finally {
      setIsCreating(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDomain) return;
    setIsSavingEdit(true);
    try {
      const updated = await domainsService.update(editingDomain.domain_id, {
        auto_renew: editAutoRenew,
        transfer_lock: editTransferLock,
        privacy_protection: editPrivacy,
        contact_email: editEmail.trim(),
        extend_years: editExtendYears,
      });
      setEditingDomain(null);
      await fetchDomains();
      showToast({
        title: "Domain updated",
        message: `${updated.domain_name} settings saved`,
        variant: "success",
      });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Could not update domain";
      showToast({ title: "Update failed", message: msg, variant: "error" });
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteDomain = async () => {
    if (!deletingDomain) return;
    setIsDeleting(true);
    try {
      await domainsService.remove(deletingDomain.domain_id);
      recordConsoleAction({
        operation: "DeleteDomain",
        type: "Write",
        region: "us-east-1",
        target: deletingDomain.domain_name,
        cliCommand: `aws route53domains delete-domain --domain-name ${deletingDomain.domain_name}`,
        sdkSnippet: `await domainsClient.send(new DeleteDomainCommand({ DomainName: "${deletingDomain.domain_name}" }));`,
        cfnSnippet: `# Deleted domain ${deletingDomain.domain_name}`,
      });
      setDeletingDomain(null);
      setSelectedId(null);
      await fetchDomains();
      showToast({
        title: "Domain deleted",
        message: `${deletingDomain.domain_name} removed from registered domains`,
        variant: "success",
      });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Could not delete domain";
      showToast({ title: "Deletion failed", message: msg, variant: "error" });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDownloadBillingReport = () => {
    const headers = ["Domain ID", "Domain Name", "Status", "Years", "Auto Renew", "Transfer Lock", "Expires At"];
    const rows = items.map((d) => [
      d.domain_id,
      d.domain_name,
      d.status,
      String(d.registration_years),
      String(d.auto_renew),
      String(d.transfer_lock),
      d.expires_at,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "route53-domains-billing-report.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast({ title: "Billing report exported", message: "Downloaded CSV domain summary", variant: "success" });
  };

  return (
    <AppLayout>
      <Breadcrumbs
        items={[
          { label: "Route 53", href: "/dashboard" },
          { label: "Domains", href: "/domains" },
          { label: "Registered domains" },
        ]}
      />

      <div className="flex-1 flex flex-col space-y-4">
        {!bannerDismissed && (
          <div className="px-4 py-3 bg-[#f2f8fd] dark:bg-[#132436] border border-[#0972d3]/40 rounded-[6px] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-2.5 min-w-0 flex-1">
              <Info className="h-4 w-4 text-[#0972d3] dark:text-[#539fe5] shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-[#16191f] dark:text-white">
                  Premium domains now available in Amazon Route 53
                </p>
                <p className="text-[#545b64] dark:text-[#aab7b8] mt-0.5">
                  You can now register, transfer, and renew domains persisted in SQLite. Search for a domain to get started.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setCreateError(null);
                  setIsRegisterOpen(true);
                }}
              >
                Search for a premium domain
              </Button>
              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                aria-label="Dismiss notice"
                className="p-1 text-[#545b64] hover:text-[#16191f] dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 flex flex-col bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-[#d5dbdb] dark:border-[#2a3644] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold">
                Registered domains <span className="font-normal text-[#545b64] dark:text-[#aab7b8]">({total})</span>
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
              <Button
                variant="secondary"
                size="md"
                onClick={handleDownloadBillingReport}
                leftIcon={<Download className="h-3.5 w-3.5" />}
              >
                Download billing report
              </Button>
              <Button
                variant="secondary"
                size="md"
                onClick={() => {
                  setRestoreTargetId(selectedDomain?.domain_id || items[0]?.domain_id || "");
                  setIsRestoreOpen(true);
                }}
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              >
                Restore domain
              </Button>
              <div className="relative">
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => setTransferMenuOpen((prev) => !prev)}
                  className="!bg-[#16191f] !text-white !border-[#16191f] hover:!bg-[#232f3e] dark:!bg-[#232f3e] dark:!border-[#414d5c]"
                >
                  <span>Transfer in</span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </Button>
                {transferMenuOpen && (
                  <div className="absolute right-0 mt-1 w-48 bg-white dark:bg-[#161d26] border border-[#879596] dark:border-[#414d5c] rounded-[4px] shadow-lg z-30 py-1 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setTransferMenuOpen(false);
                        setTransferError(null);
                        setIsTransferOpen(true);
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-[#f2f8fd] dark:hover:bg-[#232f3e]"
                    >
                      Transfer single domain
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTransferMenuOpen(false);
                        setTransferError(null);
                        setIsTransferOpen(true);
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-[#f2f8fd] dark:hover:bg-[#232f3e]"
                    >
                      Transfer domain with auth code
                    </button>
                  </div>
                )}
              </div>
              <Button
                variant="secondary"
                size="md"
                onClick={fetchDomains}
                leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                aria-label="Refresh domains"
              >
                Refresh
              </Button>
              {selectedDomain && (
                <>
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={() => setViewingDomain(selectedDomain)}
                    leftIcon={<Eye className="h-3.5 w-3.5" />}
                  >
                    View details
                  </Button>
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={() => openEditModal(selectedDomain)}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="danger"
                    size="md"
                    onClick={() => setDeletingDomain(selectedDomain)}
                  >
                    Delete
                  </Button>
                </>
              )}
              <Button
                variant="primary"
                size="md"
                onClick={() => {
                  setCreateError(null);
                  setIsRegisterOpen(true);
                }}
                leftIcon={<Plus className="h-3.5 w-3.5" />}
                className="!bg-[#16191f] hover:!bg-[#232f3e] !text-white dark:!bg-[#0972d3] dark:hover:!bg-[#0353a4] border-0"
              >
                Register domains
              </Button>
            </div>
          </div>

          {showInfo && (
            <div className="px-4 sm:px-5 py-3 bg-[#f2f8fd] dark:bg-[#132436] border-b border-[#0972d3]/30 text-xs text-[#16191f] dark:text-[#d5dbdb]">
              Registered domains store registrar state in SQLite (`auto_renew`, `transfer_lock`, `privacy_protection`, `expires_at`). Transfer lock prevents accidental domain deletion until turned off.
            </div>
          )}

          <div className="px-4 sm:px-5 py-3 border-b border-[#eaeded] dark:border-[#2a3644] bg-[#fafafa] dark:bg-[#1c2632]">
            <div className="relative max-w-md">
              <Search className="h-3.5 w-3.5 text-[#687078] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={params.search || ""}
                onChange={(e) => setParams((prev) => ({ ...prev, search: e.target.value, page: 1 }))}
                placeholder="Filter domains by name"
                aria-label="Filter domains by name"
                className="w-full h-8 pl-8 pr-3 text-[13px] bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px] focus:outline-none focus:border-[#0972d3]"
              />
            </div>
          </div>

          {isLoading ? (
            <div className="flex-1">
              <SkeletonTable rows={4} />
            </div>
          ) : error ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
              <p className="text-sm font-semibold text-[#d91515] dark:text-[#ff6b6b]">{error}</p>
              <Button variant="secondary" size="sm" onClick={fetchDomains} className="mt-3">
                Retry
              </Button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <EmptyState
                title={params.search ? "No matching domains" : "No domains to display"}
                description={
                  params.search
                    ? `No registered domains match "${params.search}".`
                    : "Register your first domain name to configure auto-renew, transfer lock, and an automatic Hosted Zone."
                }
                action={
                  params.search ? (
                    <Button
                      variant="secondary"
                      onClick={() => setParams((prev) => ({ ...prev, search: "", page: 1 }))}
                    >
                      Clear search
                    </Button>
                  ) : (
                    <Button variant="primary" onClick={() => setIsRegisterOpen(true)}>
                      Register domains
                    </Button>
                  )
                }
              />
            </div>
          ) : (
            <div className="flex-1 overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="bg-[#fafafa] dark:bg-[#1c2632] border-b border-[#d5dbdb] dark:border-[#2a3644] text-xs">
                    <th className="px-4 py-2.5 w-10">
                      <span className="sr-only">Select</span>
                    </th>
                    <th className="px-4 py-2.5 font-bold whitespace-nowrap">Domain name</th>
                    <th className="px-4 py-2.5 font-bold whitespace-nowrap">Status</th>
                    <th className="px-4 py-2.5 font-bold whitespace-nowrap">Expiration date</th>
                    <th className="px-4 py-2.5 font-bold whitespace-nowrap">Auto-renew</th>
                    <th className="px-4 py-2.5 font-bold whitespace-nowrap">Transfer lock</th>
                    <th className="px-4 py-2.5 font-bold whitespace-nowrap">Hosted zone</th>
                    <th className="px-4 py-2.5 font-bold whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eaeded] dark:divide-[#2a3644]">
                  {items.map((dom) => (
                    <tr
                      key={dom.domain_id}
                      className="hover:bg-[#f2f8fd]/60 dark:hover:bg-[#1c2632] transition-colors"
                    >
                      <td className="px-4 py-2.5">
                        <input
                          type="radio"
                          name="selected-domain"
                          checked={selectedId === dom.domain_id}
                          onChange={() => setSelectedId(dom.domain_id)}
                          aria-label={`Select ${dom.domain_name}`}
                          className="h-3.5 w-3.5 accent-[#0972d3]"
                        />
                      </td>
                      <td className="px-4 py-2.5 font-semibold">
                        <button
                          type="button"
                          onClick={() => setViewingDomain(dom)}
                          className="text-[#0972d3] dark:text-[#539fe5] hover:underline"
                        >
                          {dom.domain_name}
                        </button>
                      </td>
                      <td className="px-4 py-2.5 text-xs">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-[#f2f8f3] dark:bg-[#112618] text-[#037f0c] dark:text-[#4ade80] border border-[#037f0c]/30 font-medium">
                          <CheckCircle2 className="h-3 w-3" />
                          {dom.status}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-[#545b64] dark:text-[#aab7b8] whitespace-nowrap">
                        {formatUtcTimestamp(dom.expires_at)}
                      </td>
                      <td className="px-4 py-2.5 text-xs">{dom.auto_renew ? "Enabled" : "Disabled"}</td>
                      <td className="px-4 py-2.5 text-xs">
                        <span className="inline-flex items-center gap-1">
                          {dom.transfer_lock ? (
                            <>
                              <Lock className="h-3 w-3 text-[#037f0c] dark:text-[#4ade80]" />
                              Locked
                            </>
                          ) : (
                            <>
                              <Unlock className="h-3 w-3 text-[#545b64]" />
                              Unlocked
                            </>
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-xs font-mono">
                        {dom.hosted_zone_id ? (
                          <Link
                            href={`/hosted-zones/${encodeURIComponent(dom.hosted_zone_id)}`}
                            className="inline-flex items-center gap-1 text-[#0972d3] dark:text-[#539fe5] hover:underline"
                          >
                            {dom.hosted_zone_id}
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => openEditModal(dom)}
                            aria-label={`Edit ${dom.domain_name}`}
                            title="Edit settings / renew"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDeletingDomain(dom)}
                            aria-label={`Delete ${dom.domain_name}`}
                            title={dom.transfer_lock ? "Transfer lock active" : "Delete domain"}
                            className="text-[#d91515] dark:text-[#ff6b6b]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <Pagination
            page={params.page || 1}
            totalPages={totalPages}
            total={total}
            pageSize={params.page_size || 10}
            onPageChange={(page) => setParams((prev) => ({ ...prev, page }))}
            onPageSizeChange={(page_size) => setParams((prev) => ({ ...prev, page_size, page: 1 }))}
          />
        </div>
      </div>

      {/* Register Domain Modal */}
      <Modal
        isOpen={isRegisterOpen}
        onClose={() => setIsRegisterOpen(false)}
        title="Register domain"
        subtitle="Create a Route 53 domain registration in SQLite"
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleRegisterSubmit} className="space-y-4">
          {createError && (
            <div className="p-3 bg-[#fdf3f1] dark:bg-[#2a1212] border border-[#d91515]/40 text-[#d91515] dark:text-[#ff6b6b] text-xs font-medium rounded-[4px]">
              {createError}
            </div>
          )}

          <Input
            label="Domain name"
            placeholder="mycompany.com"
            value={newDomainName}
            onChange={(e) => setNewDomainName(e.target.value)}
            helperText="Valid domain name (e.g., example.com). Stored only in local SQLite."
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="dom-years" className="block text-[13px] font-semibold mb-1">
                Duration
              </label>
              <select
                id="dom-years"
                value={regYears}
                onChange={(e) => setRegYears(Number(e.target.value))}
                className="w-full h-8 px-2.5 text-[13px] bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px]"
              >
                {[1, 2, 3, 5].map((y) => (
                  <option key={y} value={y}>
                    {y} {y === 1 ? "year" : "years"}
                  </option>
                ))}
              </select>
            </div>

            <Input
              label="Registrant contact email"
              type="email"
              placeholder="Defaults to account email"
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
            />
          </div>

          <div className="space-y-2 p-3 bg-[#fafafa] dark:bg-[#1c2632] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[4px] text-xs font-medium">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={regAutoRenew}
                onChange={(e) => setRegAutoRenew(e.target.checked)}
                className="h-4 w-4 accent-[#0972d3]"
              />
              <span>Enable automatic renewal</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={regTransferLock}
                onChange={(e) => setRegTransferLock(e.target.checked)}
                className="h-4 w-4 accent-[#0972d3]"
              />
              <span>Enable transfer lock (prevents unauthorized transfer or deletion)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={regPrivacy}
                onChange={(e) => setRegPrivacy(e.target.checked)}
                className="h-4 w-4 accent-[#0972d3]"
              />
              <span>Enable WHOIS privacy protection</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-[#0972d3] dark:text-[#539fe5]">
              <input
                type="checkbox"
                checked={regCreateZone}
                onChange={(e) => setRegCreateZone(e.target.checked)}
                className="h-4 w-4 accent-[#0972d3]"
              />
              <span>Automatically create a Public Hosted Zone (with default NS &amp; SOA records)</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#eaeded] dark:border-[#2a3644]">
            <Button variant="secondary" onClick={() => setIsRegisterOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isCreating}>
              Register domain
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Domain Modal */}
      <Modal
        isOpen={Boolean(editingDomain)}
        onClose={() => setEditingDomain(null)}
        title={`Edit domain: ${editingDomain?.domain_name || ""}`}
        subtitle={`Domain ID: ${editingDomain?.domain_id || ""}`}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <Input
            label="Registrant contact email"
            type="email"
            value={editEmail}
            onChange={(e) => setEditEmail(e.target.value)}
          />

          <div>
            <label htmlFor="dom-extend" className="block text-[13px] font-semibold mb-1">
              Extend / renew registration
            </label>
            <select
              id="dom-extend"
              value={editExtendYears}
              onChange={(e) => setEditExtendYears(Number(e.target.value))}
              className="w-full h-8 px-2.5 text-[13px] bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px]"
            >
              <option value={0}>Keep current expiration</option>
              <option value={1}>Renew +1 year</option>
              <option value={2}>Renew +2 years</option>
              <option value={3}>Renew +3 years</option>
            </select>
          </div>

          <div className="space-y-2 p-3 bg-[#fafafa] dark:bg-[#1c2632] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[4px] text-xs font-medium">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={editAutoRenew}
                onChange={(e) => setEditAutoRenew(e.target.checked)}
                className="h-4 w-4 accent-[#0972d3]"
              />
              <span>Auto-renew enabled</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={editTransferLock}
                onChange={(e) => setEditTransferLock(e.target.checked)}
                className="h-4 w-4 accent-[#0972d3]"
              />
              <span>Transfer lock enabled</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={editPrivacy}
                onChange={(e) => setEditPrivacy(e.target.checked)}
                className="h-4 w-4 accent-[#0972d3]"
              />
              <span>Privacy protection enabled</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#eaeded] dark:border-[#2a3644]">
            <Button variant="secondary" onClick={() => setEditingDomain(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSavingEdit}>
              Save settings
            </Button>
          </div>
        </form>
      </Modal>

      {/* View Domain Details Modal */}
      <Modal
        isOpen={Boolean(viewingDomain)}
        onClose={() => setViewingDomain(null)}
        title={`Domain details: ${viewingDomain?.domain_name || ""}`}
        subtitle={`Domain ID: ${viewingDomain?.domain_id || ""}`}
        maxWidthClass="max-w-lg"
      >
        {viewingDomain && (
          <div className="space-y-4 text-[13px]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-[#fafafa] dark:bg-[#1c2632] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[4px]">
              <div>
                <span className="text-xs text-[#545b64] dark:text-[#aab7b8] block">Domain name</span>
                <span className="font-semibold">{viewingDomain.domain_name}</span>
              </div>
              <div>
                <span className="text-xs text-[#545b64] dark:text-[#aab7b8] block">Status</span>
                <span className="inline-flex items-center gap-1 font-medium text-[#037f0c] dark:text-[#4ade80]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {viewingDomain.status}
                </span>
              </div>
              <div>
                <span className="text-xs text-[#545b64] dark:text-[#aab7b8] block">Auto-renew</span>
                <span>{viewingDomain.auto_renew ? "Enabled" : "Disabled"}</span>
              </div>
              <div>
                <span className="text-xs text-[#545b64] dark:text-[#aab7b8] block">Transfer lock</span>
                <span>{viewingDomain.transfer_lock ? "Locked" : "Unlocked"}</span>
              </div>
              <div>
                <span className="text-xs text-[#545b64] dark:text-[#aab7b8] block">Privacy protection</span>
                <span>{viewingDomain.privacy_protection ? "Enabled" : "Disabled"}</span>
              </div>
              <div>
                <span className="text-xs text-[#545b64] dark:text-[#aab7b8] block">Contact email</span>
                <span className="break-all">{viewingDomain.contact_email || "-"}</span>
              </div>
              <div>
                <span className="text-xs text-[#545b64] dark:text-[#aab7b8] block">Expiration date</span>
                <span>{formatUtcTimestamp(viewingDomain.expires_at)}</span>
              </div>
              <div>
                <span className="text-xs text-[#545b64] dark:text-[#aab7b8] block">Linked Hosted Zone</span>
                {viewingDomain.hosted_zone_id ? (
                  <Link
                    href={`/hosted-zones/${encodeURIComponent(viewingDomain.hosted_zone_id)}`}
                    className="font-mono text-xs text-[#0972d3] dark:text-[#539fe5] hover:underline"
                  >
                    {viewingDomain.hosted_zone_id}
                  </Link>
                ) : (
                  <span>-</span>
                )}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#eaeded] dark:border-[#2a3644]">
              <Button variant="secondary" onClick={() => setViewingDomain(null)}>
                Close
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  const target = viewingDomain;
                  setViewingDomain(null);
                  openEditModal(target);
                }}
              >
                Edit domain
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Restore Domain Modal */}
      <Modal
        isOpen={isRestoreOpen}
        onClose={() => setIsRestoreOpen(false)}
        title="Restore or renew domain"
        subtitle="Select an existing registered domain to extend its expiration term by 1 year"
        maxWidthClass="max-w-md"
      >
        {items.length === 0 ? (
          <div className="space-y-3 text-xs text-[#545b64] dark:text-[#aab7b8]">
            <p>You do not have any registered domains yet. Register or transfer a domain first.</p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setIsRestoreOpen(false)}>
                Close
              </Button>
              <Button
                onClick={() => {
                  setIsRestoreOpen(false);
                  setIsRegisterOpen(true);
                }}
              >
                Register domains
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label htmlFor="restore-dom-select" className="block text-xs font-semibold mb-1">
                Domain to restore / renew
              </label>
              <select
                id="restore-dom-select"
                value={restoreTargetId}
                onChange={(e) => setRestoreTargetId(e.target.value)}
                className="w-full h-8 px-2.5 text-xs bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px]"
              >
                {items.map((dom) => (
                  <option key={dom.domain_id} value={dom.domain_id}>
                    {dom.domain_name} (Expires {formatUtcTimestamp(dom.expires_at)})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setIsRestoreOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={async () => {
                  if (!restoreTargetId) return;
                  try {
                    const updated = await domainsService.update(restoreTargetId, {
                      auto_renew: true,
                      extend_years: 1,
                    });
                    setIsRestoreOpen(false);
                    await fetchDomains();
                    showToast({
                      title: "Domain restored",
                      message: `Extended ${updated.domain_name} expiration by 1 year`,
                      variant: "success",
                    });
                  } catch (err) {
                    const msg = err instanceof ApiError ? err.message : "Could not restore domain";
                    showToast({ title: "Restore failed", message: msg, variant: "error" });
                  }
                }}
              >
                Extend 1 year
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Transfer In Modal */}
      <Modal
        isOpen={isTransferOpen}
        onClose={() => setIsTransferOpen(false)}
        title="Transfer domain in"
        subtitle="Transfer an external domain name into your Route 53 Registered Domains"
        maxWidthClass="max-w-md"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const cleaned = transferDomainName.trim().toLowerCase().replace(/\.+$/, "");
            if (!cleaned || !isValidDomainName(cleaned)) {
              setTransferError("Enter a valid domain name to transfer in.");
              return;
            }
            if (!transferAuthCode.trim()) {
              setTransferError("Enter the authorization code from the current registrar.");
              return;
            }
            setTransferError(null);
            setIsTransferring(true);
            try {
              const created = await domainsService.create({
                domain_name: cleaned,
                registration_years: 1,
                auto_renew: true,
                transfer_lock: true,
                privacy_protection: true,
                contact_email: "",
                create_hosted_zone: transferCreateZone,
              });
              recordConsoleAction({
                operation: "TransferDomain",
                type: "Write",
                region: "us-east-1",
                target: created.domain_name,
                cliCommand: `aws route53domains transfer-domain --domain-name ${created.domain_name} --duration-in-years 1`,
                sdkSnippet: `await domainsClient.send(new TransferDomainCommand({ DomainName: "${created.domain_name}", DurationInYears: 1 }));`,
                cfnSnippet: `# Transferred domain ${created.domain_name}`,
              });
              setIsTransferOpen(false);
              setTransferDomainName("");
              setTransferAuthCode("");
              await fetchDomains();
              showToast({
                title: "Domain transfer completed",
                message: `${created.domain_name} added to Registered domains`,
                variant: "success",
              });
            } catch (err) {
              const msg = err instanceof ApiError ? err.message : "Domain transfer failed";
              setTransferError(msg);
            } finally {
              setIsTransferring(false);
            }
          }}
          className="space-y-4"
        >
          {transferError && (
            <div className="p-2.5 bg-[#fdf3f1] dark:bg-[#2a1212] border border-[#d91515]/40 text-xs text-[#d91515] dark:text-[#ff6b6b] rounded-[4px]">
              {transferError}
            </div>
          )}
          <Input
            label="Domain name"
            placeholder="transfer-example.com"
            value={transferDomainName}
            onChange={(e) => setTransferDomainName(e.target.value)}
          />
          <Input
            label="Authorization code (EPP)"
            placeholder="EPP-AUTH-CODE"
            value={transferAuthCode}
            onChange={(e) => setTransferAuthCode(e.target.value)}
          />
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={transferCreateZone}
              onChange={(e) => setTransferCreateZone(e.target.checked)}
              className="h-4 w-4 accent-[#0972d3]"
            />
            <span>Create Public Hosted Zone automatically</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setIsTransferOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isTransferring}>
              Transfer domain
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deletingDomain)}
        onClose={() => setDeletingDomain(null)}
        onConfirm={handleDeleteDomain}
        title="Delete registered domain"
        description={
          deletingDomain?.transfer_lock
            ? "Transfer lock is enabled for this domain. Unlock it under Edit before deleting, or confirming now will return a 409 Conflict warning."
            : "Remove this domain registration from your account? (Your Hosted Zone records will remain until deleted separately.)"
        }
        targetName={deletingDomain?.domain_name}
        confirmLabel="Delete domain"
        isLoading={isDeleting}
      />
    </AppLayout>
  );
}
