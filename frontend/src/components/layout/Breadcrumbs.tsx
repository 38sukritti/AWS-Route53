"use client";

import React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="flex items-center flex-wrap gap-1.5 text-xs text-[#545b64] dark:text-[#aab7b8] mb-3"
    >
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <React.Fragment key={`${item.label}-${idx}`}>
            {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-[#879596]" />}
            {item.href && !isLast ? (
              <Link
                href={item.href}
                className="text-[#0972d3] dark:text-[#539fe5] hover:underline font-medium"
              >
                {item.label}
              </Link>
            ) : (
              <span className={isLast ? "text-[#16191f] dark:text-white font-semibold" : ""}>
                {item.label}
              </span>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}
