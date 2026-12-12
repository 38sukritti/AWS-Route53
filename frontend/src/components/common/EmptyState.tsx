"use client";

import React from "react";
import { Globe2 } from "lucide-react";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}

export function EmptyState({ title, description, action, icon }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6">
      <div className="h-12 w-12 rounded-[6px] bg-[#f2f8fd] dark:bg-[#1c2632] border border-[#d5dbdb] dark:border-[#414d5c] flex items-center justify-center text-[#0972d3] dark:text-[#539fe5] mb-3">
        {icon || <Globe2 className="h-6 w-6" />}
      </div>
      <h3 className="text-sm font-bold text-[#16191f] dark:text-white">{title}</h3>
      <p className="text-[13px] text-[#545b64] dark:text-[#aab7b8] max-w-md mt-1">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
