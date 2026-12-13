"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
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
  Copy,
  Edit3,
  Eye,
  Globe,
  Info,
  Lock,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { SkeletonTable } from "@/components/common/Loading";
import { Pagination } from "@/components/common/Pagination";
import { useToast } from "@/context/ToastContext";
import { formatUtcTimestamp } from "@/lib/utils";
import { HostedZone, HostedZoneQueryParams, ZoneType } from "@/types/hosted-zone";

interface HostedZoneTableProps {
  items: HostedZone[];
  total: number;
  totalPages: number;
  params: HostedZoneQueryParams;
  isLoading: boolean;
  error: string | null;
  onUpdateParams: (patch: Partial<HostedZoneQueryParams>) => void;
  onRefresh: () => void;
  onEdit: (zone: HostedZone) => void;
  onDelete: (zone: HostedZone) => void;
  onBulkDelete?: (zoneIds: string[]) => void;
  onCreateClick: () => void;
}

const columnHelper = createColumnHelper<HostedZone>();

export function HostedZoneTable({
  items,
  total,
  totalPages,
  params,
  isLoading,
  error,
  onUpdateParams,
  onRefresh,
  onEdit,
  onDelete,
  onBulkDelete,
  onCreateClick,
}: HostedZoneTableProps) {
  const { showToast } = useToast();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showInfo, setShowInfo] = useState(false);
  const [searchMode, setSearchMode] = useState<"automatic" | "manual">("automatic");
  const [searchDraft, setSearchDraft] = useState(params.search || "");

  useEffect(() => {
    setSelectedIds((prev) => prev.filter((id) => items.some((z) => z.zone_id === id)));
  }, [items]);

  useEffect(() => {
    setSearchDraft(params.search || "");
  }, [params.search]);

  const allSelected = items.length > 0 && selectedIds.length === items.length;

  const toggleAll = () => {
    setSelectedIds(allSelected ? [] : items.map((z) => z.zone_id));
  };

  const toggleOne = (zoneId: string) => {
    setSelectedIds((prev) =>
      prev.includes(zoneId) ? prev.filter((id) => id !== zoneId) : [...prev, zoneId]
    );
  };

  const toggleSort = (field: NonNullable<HostedZoneQueryParams["sort_by"]>) => {
    if (params.sort_by === field) {
      onUpdateParams({
        sort_order: params.sort_order === "asc" ? "desc" : "asc",
        page: 1,
      });
    } else {
      onUpdateParams({ sort_by: field, sort_order: "asc", page: 1 });
    }
  };

  const renderSortIcon = (field: NonNullable<HostedZoneQueryParams["sort_by"]>) => {
    if (params.sort_by !== field) {
      return <ArrowUpDown className="h-3.5 w-3.5 text-[#879596]" />;
    }
    return params.sort_order === "asc" ? (
      <ArrowUp className="h-3.5 w-3.5 text-[#0972d3] dark:text-[#539fe5]" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-[#0972d3] dark:text-[#539fe5]" />
    );
  };

  const copyZoneId = async (zoneId: string) => {
    try {
      await navigator.clipboard.writeText(zoneId);
      showToast({ title: "Copied Hosted Zone ID", message: zoneId, variant: "info" });
    } catch {
      showToast({ title: "Copy failed", variant: "warning" });
    }
  };

  const columns = useMemo(
    () => [
      ...(onBulkDelete
        ? [
            columnHelper.display({
              id: "select",
              header: () => (
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  aria-label="Select all hosted zones"
                  className="h-3.5 w-3.5 accent-[#0972d3]"
                />
              ),
              cell: (info) => {
                const zid = info.row.original.zone_id;
                return (
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(zid)}
                    onChange={() => toggleOne(zid)}
                    aria-label={`Select ${info.row.original.domain_name}`}
                    className="h-3.5 w-3.5 accent-[#0972d3]"
                  />
                );
              },
            }),
          ]
        : []),
      columnHelper.accessor("domain_name", {
        header: () => (
          <button
            type="button"
            onClick={() => toggleSort("domain_name")}
            className="inline-flex items-center gap-1 font-bold hover:text-[#0972d3] dark:hover:text-[#539fe5]"
          >
            Domain name {renderSortIcon("domain_name")}
          </button>
        ),
        cell: (info) => {
          const zone = info.row.original;
          return (
            <Link
              href={`/hosted-zones/${encodeURIComponent(zone.zone_id)}`}
              className="font-semibold text-[#0972d3] dark:text-[#539fe5] hover:underline"
            >
              {zone.domain_name}
            </Link>
          );
        },
      }),
      columnHelper.display({
        id: "tier",
        header: () => <span className="font-bold">Tier</span>,
        cell: () => (
          <span className="text-xs text-[#16191f] dark:text-[#d5dbdb] whitespace-nowrap">
            Standard
          </span>
        ),
      }),
      columnHelper.accessor("zone_type", {
        header: () => (
          <button
            type="button"
            onClick={() => toggleSort("zone_type")}
            className="inline-flex items-center gap-1 font-bold hover:text-[#0972d3] dark:hover:text-[#539fe5]"
          >
            Type {renderSortIcon("zone_type")}
          </button>
        ),
        cell: (info) => {
          const val = info.getValue();
          return val === "PUBLIC" ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold bg-[#f2f8fd] dark:bg-[#1c2632] text-[#0972d3] dark:text-[#539fe5] border border-[#0972d3]/30 rounded-[4px]">
              <Globe className="h-3 w-3" />
              Public
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold bg-[#f2f3f3] dark:bg-[#0f141a] text-[#545b64] dark:text-[#aab7b8] border border-[#879596]/40 rounded-[4px]">
              <Lock className="h-3 w-3" />
              Private
            </span>
          );
        },
      }),
      columnHelper.display({
        id: "created_by",
        header: () => <span className="font-bold">Created by</span>,
        cell: () => (
          <span className="text-xs text-[#545b64] dark:text-[#aab7b8] whitespace-nowrap">
            Route 53
          </span>
        ),
      }),
      columnHelper.accessor("record_count", {
        header: () => (
          <button
            type="button"
            onClick={() => toggleSort("record_count")}
            className="inline-flex items-center gap-1 font-bold hover:text-[#0972d3] dark:hover:text-[#539fe5]"
          >
            Record count {renderSortIcon("record_count")}
          </button>
        ),
        cell: (info) => <span className="font-medium">{info.getValue()}</span>,
      }),
      columnHelper.accessor("description", {
        header: () => <span className="font-bold">Description</span>,
        cell: (info) => (
          <span
            className="text-[#545b64] dark:text-[#aab7b8] line-clamp-1 max-w-[260px]"
            title={info.getValue()}
          >
            {info.getValue() || "-"}
          </span>
        ),
      }),
      columnHelper.accessor("zone_id", {
        header: () => (
          <button
            type="button"
            onClick={() => toggleSort("zone_id")}
            className="inline-flex items-center gap-1 font-bold hover:text-[#0972d3] dark:hover:text-[#539fe5]"
          >
            Hosted zone ID {renderSortIcon("zone_id")}
          </button>
        ),
        cell: (info) => {
          const id = info.getValue();
          return (
            <div className="inline-flex items-center gap-1.5 font-mono text-xs">
              <span>{id}</span>
              <button
                type="button"
                onClick={() => copyZoneId(id)}
                title="Copy Hosted Zone ID"
                aria-label={`Copy ${id}`}
                className="p-0.5 text-[#545b64] dark:text-[#aab7b8] hover:text-[#0972d3] dark:hover:text-[#539fe5]"
              >
                <Copy className="h-3 w-3" />
              </button>
            </div>
          );
        },
      }),
      columnHelper.accessor("created_at", {
        header: () => (
          <button
            type="button"
            onClick={() => toggleSort("created_at")}
            className="inline-flex items-center gap-1 font-bold hover:text-[#0972d3] dark:hover:text-[#539fe5]"
          >
            Created {renderSortIcon("created_at")}
          </button>
        ),
        cell: (info) => (
          <span className="text-xs text-[#545b64] dark:text-[#aab7b8] whitespace-nowrap">
            {formatUtcTimestamp(info.getValue())}
          </span>
        ),
      }),
      columnHelper.display({
        id: "actions",
        header: () => <span className="font-bold">Actions</span>,
        cell: (info) => {
          const zone = info.row.original;
          return (
            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onEdit(zone)}
                aria-label={`Edit ${zone.domain_name}`}
                title="Edit hosted zone"
              >
                <Edit3 className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onDelete(zone)}
                aria-label={`Delete ${zone.domain_name}`}
                title="Delete hosted zone"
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
    [params.sort_by, params.sort_order, selectedIds, allSelected, onBulkDelete]
  );

  const table = useReactTable({
    data: items,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  const singleSelectedZone =
    selectedIds.length === 1 ? items.find((z) => z.zone_id === selectedIds[0]) || null : null;

  return (
    <div className="flex-1 flex flex-col bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[8px] overflow-hidden">
      {/* AWS Cloudscape Collection Header matching real Route 53 Hosted Zones */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-[#eaeded] dark:border-[#2a3644] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-2">
          <h2 className="text-lg font-bold text-[#16191f] dark:text-white">
            Hosted zones <span className="font-normal text-[#545b64] dark:text-[#aab7b8]">({total})</span>
          </h2>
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
            aria-label="Refresh hosted zones"
            title="Refresh"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>

          {singleSelectedZone ? (
            <Link href={`/hosted-zones/${encodeURIComponent(singleSelectedZone.zone_id)}`}>
              <Button variant="secondary" size="md" leftIcon={<Eye className="h-3.5 w-3.5" />}>
                View details
              </Button>
            </Link>
          ) : (
            <Button variant="secondary" size="md" disabled leftIcon={<Eye className="h-3.5 w-3.5" />}>
              View details
            </Button>
          )}

          <Button
            variant="secondary"
            size="md"
            disabled={!singleSelectedZone}
            onClick={() => singleSelectedZone && onEdit(singleSelectedZone)}
          >
            Edit
          </Button>

          {selectedIds.length > 0 && onBulkDelete ? (
            <Button
              variant="danger"
              size="md"
              onClick={() => onBulkDelete(selectedIds)}
            >
              Delete selected ({selectedIds.length})
            </Button>
          ) : (
            <Button variant="secondary" size="md" disabled>
              Delete
            </Button>
          )}

          <Button variant="primary" size="md" onClick={onCreateClick}>
            Create hosted zone
          </Button>
        </div>
      </div>

      {showInfo && (
        <div className="px-4 sm:px-5 py-3 bg-[#f2f8fd] dark:bg-[#132436] border-b border-[#0972d3]/30 text-xs text-[#16191f] dark:text-[#d5dbdb]">
          A hosted zone is a container for records matching a domain. New zones automatically receive default NS and SOA apex records.
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="px-4 sm:px-5 py-2.5 bg-[#fafafa] dark:bg-[#1c2632] border-b border-[#d5dbdb] dark:border-[#2a3644] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#545b64] dark:text-[#aab7b8]">
          <span>
            {searchMode === "automatic"
              ? "Automatic mode is the current search behavior optimized for best filter results."
              : "Manual mode is active. Enter your filter query and press Enter or Search."}
          </span>
          <button
            type="button"
            onClick={() => setSearchMode((prev) => (prev === "automatic" ? "manual" : "automatic"))}
            className="text-xs font-semibold text-[#0972d3] dark:text-[#539fe5] hover:underline"
          >
            {searchMode === "automatic" ? "Switch to Manual mode" : "Switch to Automatic mode"}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onUpdateParams({ search: searchDraft });
            }}
            className="flex items-center gap-2 flex-1 max-w-md min-w-[200px]"
          >
            <div className="relative flex-1">
              <Search className="h-3.5 w-3.5 text-[#687078] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchDraft}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchDraft(val);
                  if (searchMode === "automatic") {
                    onUpdateParams({ search: val });
                  }
                }}
                placeholder="Filter hosted zones by property or value"
                aria-label="Search hosted zones"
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
            aria-label="Filter by zone type"
            value={params.zone_type || ""}
            onChange={(e) => onUpdateParams({ zone_type: e.target.value as ZoneType | "" })}
            className="h-9 sm:h-8 px-2.5 text-[13px] bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px] focus:outline-none focus:border-[#0972d3]"
          >
            <option value="">All types</option>
            <option value="PUBLIC">Public</option>
            <option value="PRIVATE">Private</option>
          </select>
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
            title={params.search || params.zone_type ? "No matching hosted zones" : "No hosted zones"}
            description={
              params.search || params.zone_type
                ? "Try adjusting your search filter or zone type filter."
                : "A hosted zone contains records that define how you want to route traffic for a domain."
            }
            action={
              params.search || params.zone_type ? (
                <Button
                  variant="secondary"
                  onClick={() => onUpdateParams({ search: "", zone_type: "", page: 1 })}
                >
                  Clear filters
                </Button>
              ) : (
                <Button variant="primary" onClick={onCreateClick}>
                  Create hosted zone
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
                    <th key={header.id} className="px-4 py-2.5 font-bold whitespace-nowrap">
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
                    <td key={cell.id} className="px-4 py-2.5 align-middle">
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
        pageSize={params.page_size || 10}
        onPageChange={(page) => onUpdateParams({ page })}
        onPageSizeChange={(page_size) => onUpdateParams({ page_size, page: 1 })}
      />
    </div>
  );
}
