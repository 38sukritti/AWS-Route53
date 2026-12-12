"use client";

import React from "react";
import { Loader2 } from "lucide-react";

export function LoadingState({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-[#545b64] dark:text-[#aab7b8]">
      <Loader2 className="h-6 w-6 animate-spin text-[#0972d3] dark:text-[#539fe5] mb-2" />
      <p className="text-[13px] font-medium">{label}</p>
    </div>
  );
}

export function SkeletonTable({ rows = 5 }: { rows?: number }) {
  return (
    <div className="p-4 space-y-3 animate-pulse" aria-busy="true" aria-label="Loading table data">
      <div className="h-8 bg-[#eaeded] dark:bg-[#232f3e] rounded-[2px] w-full" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="grid grid-cols-12 gap-3 py-1">
          <div className="col-span-4 h-4 bg-[#f2f3f3] dark:bg-[#1c2632] rounded-[2px]" />
          <div className="col-span-2 h-4 bg-[#f2f3f3] dark:bg-[#1c2632] rounded-[2px]" />
          <div className="col-span-3 h-4 bg-[#f2f3f3] dark:bg-[#1c2632] rounded-[2px]" />
          <div className="col-span-3 h-4 bg-[#f2f3f3] dark:bg-[#1c2632] rounded-[2px]" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonCards({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[8px] p-4 space-y-3"
        >
          <div className="h-3 w-24 bg-[#eaeded] dark:bg-[#232f3e] rounded-[2px]" />
          <div className="h-7 w-14 bg-[#eaeded] dark:bg-[#232f3e] rounded-[2px]" />
          <div className="h-3 w-32 bg-[#f2f3f3] dark:bg-[#1c2632] rounded-[2px]" />
        </div>
      ))}
    </div>
  );
}
