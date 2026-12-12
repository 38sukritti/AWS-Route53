"use client";

import React, { useState } from "react";
import { Check, Copy, Download, Edit3, Globe, Lock, Trash2 } from "lucide-react";
import { Button } from "@/components/common/Button";
import { useToast } from "@/context/ToastContext";
import { formatUtcTimestamp } from "@/lib/utils";
import { hostedZonesService } from "@/services/hosted-zones.service";
import { HostedZone } from "@/types/hosted-zone";

interface HostedZoneDetailsProps {
  zone: HostedZone;
  onEdit: () => void;
  onDelete: () => void;
}

export function HostedZoneDetails({ zone, onEdit, onDelete }: HostedZoneDetailsProps) {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(zone.zone_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast({ title: "Copy failed", variant: "warning" });
    }
  };

  const handleExport = async (format: "json" | "bind") => {
    try {
      await hostedZonesService.downloadExport(zone.zone_id, zone.domain_name, format);
      showToast({
        title: `Exported ${format.toUpperCase()}`,
        message: `Downloaded ${zone.domain_name}.${format === "bind" ? "zone" : "json"}`,
        variant: "success",
      });
    } catch {
      showToast({
        title: "Export failed",
        message: "Could not export hosted zone records",
        variant: "error",
      });
    }
  };

  return (
    <div className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 bg-[#fafafa] dark:bg-[#1c2632] border-b border-[#d5dbdb] dark:border-[#2a3644] flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-lg font-bold break-all">{zone.domain_name}</h1>
            {zone.zone_type === "PUBLIC" ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold bg-[#f2f8fd] dark:bg-[#0f141a] text-[#0972d3] dark:text-[#539fe5] border border-[#0972d3]/30 rounded-[4px]">
                <Globe className="h-3 w-3" />
                Public hosted zone
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold bg-[#f2f3f3] dark:bg-[#0f141a] text-[#545b64] dark:text-[#aab7b8] border border-[#879596]/40 rounded-[4px]">
                <Lock className="h-3 w-3" />
                Private hosted zone
              </span>
            )}
          </div>
          {zone.description && (
            <p className="text-xs text-[#545b64] dark:text-[#aab7b8] mt-1">{zone.description}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Download className="h-3.5 w-3.5" />}
            onClick={() => handleExport("bind")}
          >
            Export BIND
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Download className="h-3.5 w-3.5" />}
            onClick={() => handleExport("json")}
          >
            Export JSON
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Edit3 className="h-3.5 w-3.5" />}
            onClick={onEdit}
          >
            Edit zone
          </Button>
          <Button
            variant="danger"
            size="sm"
            leftIcon={<Trash2 className="h-3.5 w-3.5" />}
            onClick={onDelete}
          >
            Delete zone
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 px-4 sm:px-5 py-3.5 text-xs">
        <div>
          <span className="text-[#545b64] dark:text-[#aab7b8] block mb-0.5">Hosted zone ID</span>
          <div className="flex items-center gap-1.5 font-mono font-semibold">
            <span>{zone.zone_id}</span>
            <button
              type="button"
              onClick={handleCopyId}
              aria-label="Copy hosted zone ID"
              className="text-[#0972d3] dark:text-[#539fe5] hover:opacity-80"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        <div>
          <span className="text-[#545b64] dark:text-[#aab7b8] block mb-0.5">Record count</span>
          <span className="font-semibold text-sm">{zone.record_count}</span>
        </div>

        <div>
          <span className="text-[#545b64] dark:text-[#aab7b8] block mb-0.5">
            {zone.zone_type === "PRIVATE" ? "Associated VPC (Simulated)" : "Routing scope"}
          </span>
          <span className="font-mono break-all">
            {zone.zone_type === "PRIVATE"
              ? `${zone.vpc_id || "vpc-0a1b2c3d4e5f67890"} (${zone.vpc_region || "us-east-1"})`
              : "Public Internet (Simulated)"}
          </span>
        </div>

        <div>
          <span className="text-[#545b64] dark:text-[#aab7b8] block mb-0.5">Created</span>
          <span>{formatUtcTimestamp(zone.created_at)}</span>
        </div>
      </div>
    </div>
  );
}
