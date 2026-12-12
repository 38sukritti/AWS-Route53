"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  pageSizeOptions?: number[];
}

export function Pagination({
  page,
  totalPages,
  total,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50],
}: PaginationProps) {
  const startItem = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-[#fafafa] dark:bg-[#1c2632] border-t border-[#d5dbdb] dark:border-[#2a3644] text-xs text-[#545b64] dark:text-[#aab7b8]">
      <div className="flex flex-wrap items-center gap-3">
        <span>
          Showing <strong className="text-[#16191f] dark:text-white">{startItem}</strong>-
          <strong className="text-[#16191f] dark:text-white">{endItem}</strong> of{" "}
          <strong className="text-[#16191f] dark:text-white">{total}</strong> items
        </span>
        <label className="inline-flex items-center gap-1.5">
          <span>Rows:</span>
          <select
            aria-label="Rows per page"
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="h-7 px-1.5 bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px] text-[#16191f] dark:text-[#f2f3f3] focus:outline-none focus:border-[#0972d3]"
          >
            {pageSizeOptions.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
          className="inline-flex items-center gap-1 h-8 sm:h-7 px-2.5 border border-[#d5dbdb] dark:border-[#414d5c] bg-white dark:bg-[#0f141a] rounded-[4px] text-[#16191f] dark:text-[#f2f3f3] hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Prev
        </button>
        <span className="px-2 font-medium text-[#16191f] dark:text-[#f2f3f3]">
          Page {page} of {Math.max(1, totalPages)}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Next page"
          className="inline-flex items-center gap-1 h-8 sm:h-7 px-2.5 border border-[#d5dbdb] dark:border-[#414d5c] bg-white dark:bg-[#0f141a] rounded-[4px] text-[#16191f] dark:text-[#f2f3f3] hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
