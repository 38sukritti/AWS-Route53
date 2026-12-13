"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Clock,
  Edit3,
  Eye,
  FileUp,
  Info,
  Lock,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { SkeletonTable } from "@/components/common/Loading";
import { Pagination } from "@/components/common/Pagination";
import {
  DnsRecord,
  DnsRecordQueryParams,
  DnsRecordSortBy,
  ROUTING_POLICIES,
  RecordType,
  RoutingPolicy,
  SUPPORTED_RECORD_TYPES,
} from "@/types/dns-record";

interface DNSRecordTableProps {
  items: DnsRecord[];
  total: number;
  totalPages: number;
  params: DnsRecordQueryParams;
  isLoading: boolean;
  error: string | null;
  onUpdateParams: (patch: Partial<DnsRecordQueryParams>) => void;
  onRefresh: () => void;
  onView: (record: DnsRecord) => void;
  onEdit: (record: DnsRecord) => void;
  onManageProtection?: (record: DnsRecord) => void;
  onDelete: (record: DnsRecord) => void;
  onBulkDelete?: (recordIds: string[]) => void;
  onBulkUpdateTtl?: (recordIds: string[]) => void;
  onImportClick?: () => void;
  onCreateClick: () => void;
}

const columnHelper = createColumnHelper<DnsRecord>();

export function DNSRecordTable({
  items,
  total,
  totalPages,
  params,
  isLoading,
  error,
  onUpdateParams,
  onRefresh,
  onView,
  onEdit,
  onManageProtection,
  onDelete,
  onBulkDelete,
  onBulkUpdateTtl,
  onImportClick,
  onCreateClick,
}: DNSRecordTableProps) {
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});
  const [searchMode, setSearchMode] = useState<"automatic" | "manual">("automatic");
  const [searchDraft, setSearchDraft] = useState(params.search || "");
  const [showInfo, setShowInfo] = useState(false);

  const selectedIds = useMemo(
    () =>
      Object.keys(rowSelection).filter(
        (id) => rowSelection[id] && items.some((r) => r.record_id === id)
      ),
    [rowSelection, items]
  );

  useEffect(() => {
    setSearchDraft(params.search || "");
  }, [params.search]);

  const selectedRecords = useMemo(
    () => items.filter((r) => selectedIds.includes(r.record_id)),
    [items, selectedIds]
  );
  const singleSelected = selectedRecords.length === 1 ? selectedRecords[0] : null;

  const toggleSort = (field: DnsRecordSortBy) => {
    if (params.sort_by === field) {
      onUpdateParams({
        sort_order: params.sort_order === "asc" ? "desc" : "asc",
        page: 1,
      });
    } else {
      onUpdateParams({ sort_by: field, sort_order: "asc", page: 1 });
    }
  };

  const renderSortIcon = (field: DnsRecordSortBy) => {
    if (params.sort_by !== field) {
      return <ArrowUpDown className="h-3.5 w-3.5 text-[#879596]" />;
    }
    return params.sort_order === "asc" ? (
      <ArrowUp className="h-3.5 w-3.5 text-[#0972d3] dark:text-[#539fe5]" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-[#0972d3] dark:text-[#539fe5]" />
    );
  };

  const hasBulk = Boolean(onBulkDelete || onBulkUpdateTtl);
  const hasActiveFilters = Boolean(params.search || params.record_type || params.routing_policy);

  const columns = useMemo(
    () => [
      ...(hasBulk
        ? [
            columnHelper.display({
              id: "select",
              header: ({ table: tbl }) => (
                <input
                  type="checkbox"
                  checked={tbl.getIsAllRowsSelected()}
                  onChange={tbl.getToggleAllRowsSelectedHandler()}
                  aria-label="Select all DNS records"
                  className="h-3.5 w-3.5 accent-[#0972d3]"
                />
              ),
              cell: ({ row }) => {
                const rec = row.original;
                return (
                  <input
                    type="checkbox"
                    checked={row.getIsSelected()}
                    onChange={row.getToggleSelectedHandler()}
                    aria-label={`Select ${rec.record_name} (${rec.record_type})`}
                    className="h-3.5 w-3.5 accent-[#0972d3]"
                  />
                );
              },
            }),
          ]
        : []),
      columnHelper.accessor("record_name", {
        header: () => (
          <button
            type="button"
            onClick={() => toggleSort("record_name")}
            className="inline-flex items-center gap-1 font-bold hover:text-[#0972d3] dark:hover:text-[#539fe5]"
          >
            Record name {renderSortIcon("record_name")}
          </button>
        ),
        cell: (info) => {
          const rec = info.row.original;
          return (
            <div className="min-w-[140px]">
              <button
                type="button"
                onClick={() => onView(rec)}
                className="font-mono text-xs font-semibold text-[#0972d3] dark:text-[#539fe5] hover:underline text-left break-all"
              >
                {info.getValue()}
              </button>
              {rec.is_system && (
                <span className="ml-1.5 inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium bg-[#f2f8fd] dark:bg-[#132436] text-[#0972d3] dark:text-[#539fe5] border border-[#0972d3]/30 rounded-[3px]">
                  Default
                </span>
              )}
            </div>
          );
        },
      }),
      columnHelper.accessor("record_type", {
        header: () => (
          <button
            type="button"
            onClick={() => toggleSort("record_type")}
            className="inline-flex items-center gap-1 font-bold hover:text-[#0972d3] dark:hover:text-[#539fe5]"
          >
            Type {renderSortIcon("record_type")}
          </button>
        ),
        cell: (info) => (
          <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-mono font-bold bg-[#f2f3f3] dark:bg-[#0f141a] border border-[#d5dbdb] dark:border-[#414d5c] rounded-[4px]">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor("routing_policy", {
        header: () => (
          <button
            type="button"
            onClick={() => toggleSort("routing_policy")}
            className="inline-flex items-center gap-1 font-bold hover:text-[#0972d3] dark:hover:text-[#539fe5]"
          >
            Routing policy {renderSortIcon("routing_policy")}
          </button>
        ),
        cell: (info) => (
          <span className="text-xs text-[#545b64] dark:text-[#aab7b8] whitespace-nowrap">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor("differentiator", {
        header: () => (
          <button
            type="button"
            onClick={() => toggleSort("differentiator")}
            className="inline-flex items-center gap-1 font-bold hover:text-[#0972d3] dark:hover:text-[#539fe5]"
          >
            Differentiator {renderSortIcon("differentiator")}
          </button>
        ),
        cell: (info) => (
          <span className="font-mono text-xs text-[#545b64] dark:text-[#aab7b8]">
            {info.getValue() || "-"}
          </span>
        ),
      }),
      columnHelper.accessor("is_alias", {
        header: () => (
          <button
            type="button"
            onClick={() => toggleSort("is_alias")}
            className="inline-flex items-center gap-1 font-bold hover:text-[#0972d3] dark:hover:text-[#539fe5]"
          >
            Alias {renderSortIcon("is_alias")}
          </button>
        ),
        cell: (info) => (
          <span className="text-xs whitespace-nowrap">{info.getValue() ? "Yes" : "No"}</span>
        ),
      }),
      columnHelper.accessor("display_values", {
        header: () => <span className="font-bold">Value / Route traffic to</span>,
        cell: (info) => (
          <div className="font-mono text-xs space-y-0.5 min-w-[200px] max-w-md">
            {info.getValue().map((val, idx) => (
              <div key={idx} className="break-all">
                {val}
              </div>
            ))}
          </div>
        ),
      }),
      columnHelper.accessor("ttl", {
        header: () => (
          <button
            type="button"
            onClick={() => toggleSort("ttl")}
            className="inline-flex items-center gap-1 font-bold hover:text-[#0972d3] dark:hover:text-[#539fe5]"
          >
            TTL (seconds) {renderSortIcon("ttl")}
          </button>
        ),
        cell: (info) => (
          <span className="font-mono text-xs">
            {info.row.original.is_alias ? "-" : info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor("health_check_id", {
        header: () => (
          <button
            type="button"
            onClick={() => toggleSort("health_check_id")}
            className="inline-flex items-center gap-1 font-bold hover:text-[#0972d3] dark:hover:text-[#539fe5]"
          >
            Health check ID {renderSortIcon("health_check_id")}
          </button>
        ),
        cell: (info) => (
          <span className="font-mono text-xs text-[#545b64] dark:text-[#aab7b8] whitespace-nowrap">
            {info.getValue() || "-"}
          </span>
        ),
      }),
      columnHelper.accessor("evaluate_target_health", {
        header: () => (
          <button
            type="button"
            onClick={() => toggleSort("evaluate_target_health")}
            className="inline-flex items-center gap-1 font-bold hover:text-[#0972d3] dark:hover:text-[#539fe5]"
          >
            Evaluate target health {renderSortIcon("evaluate_target_health")}
          </button>
        ),
        cell: (info) => (
          <span className="text-xs whitespace-nowrap">{info.getValue() ? "Yes" : "No"}</span>
        ),
      }),
      columnHelper.accessor("record_id", {
        header: () => (
          <button
            type="button"
            onClick={() => toggleSort("record_id")}
            className="inline-flex items-center gap-1 font-bold hover:text-[#0972d3] dark:hover:text-[#539fe5]"
          >
            Record ID {renderSortIcon("record_id")}
          </button>
        ),
        cell: (info) => (
          <span className="font-mono text-xs text-[#545b64] dark:text-[#aab7b8] whitespace-nowrap">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor("is_protected", {
        header: () => (
          <button
            type="button"
            onClick={() => toggleSort("is_protected")}
            className="inline-flex items-center gap-1 font-bold hover:text-[#0972d3] dark:hover:text-[#539fe5]"
          >
            Record protection {renderSortIcon("is_protected")}
          </button>
        ),
        cell: (info) => {
          const rec = info.row.original;
          const protectedFlag = info.getValue();
          return (
            <button
              type="button"
              onClick={() => onManageProtection?.(rec)}
              title="Manage record protection"
              className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-[4px] border whitespace-nowrap transition-colors ${
                protectedFlag
                  ? "bg-[#f2f8f3] dark:bg-[#112618] border-[#037f0c]/30 text-[#037f0c] dark:text-[#4ade80] hover:bg-[#e3f3e6] dark:hover:bg-[#163320]"
                  : "bg-[#fafafa] dark:bg-[#0f141a] border-[#d5dbdb] dark:border-[#414d5c] text-[#545b64] dark:text-[#aab7b8] hover:border-[#0972d3]"
              }`}
            >
              {protectedFlag ? (
                <>
                  <ShieldCheck className="h-3 w-3" />
                  Protected
                </>
              ) : (
                <>
                  <ShieldAlert className="h-3 w-3" />
                  Unprotected
                </>
              )}
            </button>
          );
        },
      }),
      columnHelper.display({
        id: "actions",
        header: () => <span className="font-bold">Actions</span>,
        cell: (info) => {
          const rec = info.row.original;
          return (
            <div className="flex items-center gap-1 whitespace-nowrap">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onView(rec)}
                aria-label={`View ${rec.record_name} ${rec.record_type}`}
                title="View record details"
              >
                <Eye className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onEdit(rec)}
                aria-label={`Edit ${rec.record_name} ${rec.record_type}`}
                title="Edit record"
              >
                <Edit3 className="h-3.5 w-3.5" />
              </Button>
              {onManageProtection && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onManageProtection(rec)}
                  aria-label={`Manage protection for ${rec.record_name} ${rec.record_type}`}
                  title="Manage record protection"
                >
                  <Lock className="h-3.5 w-3.5" />
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onDelete(rec)}
                aria-label={`Delete ${rec.record_name} ${rec.record_type}`}
                title={rec.is_protected ? "Protected against deletion" : "Delete record"}
                className="text-[#d91515] dark:text-[#ff6b6b] hover:bg-[#fdf3f1] dark:hover:bg-[#2a1212]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          );
        },
      }),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [params.sort_by, params.sort_order, hasBulk]
  );

  const table = useReactTable({
    data: items,
    columns,
    getRowId: (row) => row.record_id,
    state: { rowSelection },
    onRowSelectionChange: setRowSelection,
    enableRowSelection: true,
    getCoreRowModel: getCoreRowModel(),
  });

  const handleSearchChange = (value: string) => {
    setSearchDraft(value);
    if (searchMode === "automatic") {
      onUpdateParams({ search: value });
    }
  };

  const handleManualSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateParams({ search: searchDraft });
  };

  return (
    <div className="flex-1 flex flex-col bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] overflow-hidden">
      {/* AWS Route 53 Header & Toolbar */}
      <div className="px-4 py-3 border-b border-[#d5dbdb] dark:border-[#2a3644] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold">Records ({total})</h2>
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
              onClick={onRefresh}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              aria-label="Refresh DNS records"
            >
              Refresh
            </Button>

            {singleSelected && (
              <>
                <Button variant="secondary" size="md" onClick={() => onView(singleSelected)}>
                  View details
                </Button>
                <Button variant="secondary" size="md" onClick={() => onEdit(singleSelected)}>
                  Edit
                </Button>
                {onManageProtection && (
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={() => onManageProtection(singleSelected)}
                  >
                    Manage record protection
                  </Button>
                )}
                <Button
                  variant="danger"
                  size="md"
                  onClick={() => onDelete(singleSelected)}
                >
                  Delete
                </Button>
              </>
            )}

            {selectedIds.length > 1 && onBulkUpdateTtl && (
              <Button
                variant="secondary"
                size="md"
                onClick={() => onBulkUpdateTtl(selectedIds)}
                leftIcon={<Clock className="h-3.5 w-3.5" />}
              >
                Set TTL ({selectedIds.length})
              </Button>
            )}
            {selectedIds.length > 1 && onBulkDelete && (
              <Button
                variant="danger"
                size="md"
                onClick={() => onBulkDelete(selectedIds)}
                leftIcon={<Trash2 className="h-3.5 w-3.5" />}
              >
                Delete ({selectedIds.length})
              </Button>
            )}

            {onImportClick && (
              <Button
                variant="secondary"
                size="md"
                onClick={onImportClick}
                leftIcon={<FileUp className="h-3.5 w-3.5" />}
              >
                Import zone file
              </Button>
            )}

            <Button
              variant="primary"
              size="md"
              onClick={onCreateClick}
              leftIcon={<Plus className="h-3.5 w-3.5" />}
            >
              Create record
            </Button>
          </div>
        </div>

        {showInfo && (
          <div className="p-3 bg-[#f2f8fd] dark:bg-[#132436] border border-[#0972d3]/30 rounded-[4px] text-xs text-[#16191f] dark:text-[#d1d5db] space-y-1">
            <p className="font-semibold text-[#0972d3] dark:text-[#539fe5]">
              About Hosted Zone DNS Records
            </p>
            <p>
              New hosted zones automatically receive default NS and SOA apex records marked with Record protection to prevent accidental deletion. Supported record types: A, AAAA, CNAME, TXT, MX, NS, PTR, SRV, CAA, and SOA.
            </p>
          </div>
        )}

        {/* Search mode bar + Filter controls */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#545b64] dark:text-[#aab7b8]">
            <span>
              {searchMode === "automatic"
                ? "Automatic mode is the current search behavior optimized for immediate filter results."
                : "Manual mode is active. Type a query and press Enter or click Search to apply."}
            </span>
            <button
              type="button"
              onClick={() =>
                setSearchMode((prev) => (prev === "automatic" ? "manual" : "automatic"))
              }
              className="text-xs font-semibold text-[#0972d3] dark:text-[#539fe5] hover:underline"
            >
              {searchMode === "automatic" ? "Switch to Manual mode" : "Switch to Automatic mode"}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <form onSubmit={handleManualSearchSubmit} className="flex items-center gap-2 flex-1 min-w-[240px] max-w-lg">
              <div className="relative flex-1">
                <Search className="h-3.5 w-3.5 text-[#687078] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchDraft}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Filter records by property or value"
                  aria-label="Search DNS records"
                  className="w-full h-9 sm:h-8 pl-8 pr-3 text-[13px] bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px] focus:outline-none focus:border-[#0972d3]"
                />
              </div>
              {searchMode === "manual" && (
                <Button type="submit" variant="secondary" size="sm">
                  Search
                </Button>
              )}
            </form>

            <select
              aria-label="Filter by record type"
              value={params.record_type || ""}
              onChange={(e) => onUpdateParams({ record_type: e.target.value as RecordType | "" })}
              className="h-9 sm:h-8 px-2.5 text-[13px] bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px] focus:outline-none focus:border-[#0972d3]"
            >
              <option value="">All record types</option>
              {SUPPORTED_RECORD_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by routing policy"
              value={params.routing_policy || ""}
              onChange={(e) =>
                onUpdateParams({ routing_policy: e.target.value as RoutingPolicy | "" })
              }
              className="h-9 sm:h-8 px-2.5 text-[13px] bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px] focus:outline-none focus:border-[#0972d3]"
            >
              <option value="">All routing policies</option>
              {ROUTING_POLICIES.map((policy) => (
                <option key={policy} value={policy}>
                  {policy}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex-1">
          <SkeletonTable rows={5} />
        </div>
      ) : error ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <p className="text-sm font-semibold text-[#d91515] dark:text-[#ff6b6b]">{error}</p>
          <Button variant="secondary" size="sm" onClick={onRefresh} className="mt-3">
            Retry
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <EmptyState
            title={hasActiveFilters ? "No matching records" : "No DNS records"}
            description={
              hasActiveFilters
                ? "Try clearing your record search, record type, or routing policy filter."
                : "Create DNS records (A, AAAA, CNAME, TXT, MX, NS, PTR, SRV, CAA, SOA) or import a BIND zone file."
            }
            action={
              hasActiveFilters ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearchDraft("");
                    onUpdateParams({ search: "", record_type: "", routing_policy: "", page: 1 });
                  }}
                >
                  Clear filters
                </Button>
              ) : (
                <Button variant="primary" onClick={onCreateClick}>
                  Create record
                </Button>
              )
            }
          />
        </div>
      ) : (
        <div className="flex-1 overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr
                  key={headerGroup.id}
                  className="bg-[#fafafa] dark:bg-[#1c2632] border-b border-[#d5dbdb] dark:border-[#2a3644] text-xs"
                >
                  {headerGroup.headers.map((header) => (
                    <th key={header.id} className="px-3.5 py-2.5 font-bold whitespace-nowrap">
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-[#eaeded] dark:divide-[#2a3644]">
              {table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className="hover:bg-[#f2f8fd]/60 dark:hover:bg-[#1c2632] transition-colors"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-3.5 py-2.5 align-top">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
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
        pageSize={params.page_size || 25}
        onPageChange={(page) => onUpdateParams({ page })}
        onPageSizeChange={(page_size) => onUpdateParams({ page_size, page: 1 })}
        pageSizeOptions={[10, 25, 50]}
      />
    </div>
  );
}
