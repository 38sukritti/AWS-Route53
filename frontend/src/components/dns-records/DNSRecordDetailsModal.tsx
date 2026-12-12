"use client";

import React from "react";
import { ShieldCheck } from "lucide-react";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/common/Button";
import { formatUtcTimestamp } from "@/lib/utils";
import { DnsRecord } from "@/types/dns-record";

interface DNSRecordDetailsModalProps {
  record: DnsRecord | null;
  onClose: () => void;
  onEdit: (record: DnsRecord) => void;
  onManageProtection?: (record: DnsRecord) => void;
}

export function DNSRecordDetailsModal({
  record,
  onClose,
  onEdit,
  onManageProtection,
}: DNSRecordDetailsModalProps) {
  if (!record) return null;

  return (
    <Modal
      isOpen={Boolean(record)}
      onClose={onClose}
      title={`Record details: ${record.record_name}`}
      subtitle={`Record ID: ${record.record_id}`}
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4 text-[13px]">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-[#fafafa] dark:bg-[#1c2632] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[4px]">
          <div>
            <span className="text-xs text-[#545b64] dark:text-[#aab7b8] block">Record name</span>
            <span className="font-mono font-semibold break-all">{record.record_name}</span>
          </div>
          <div>
            <span className="text-xs text-[#545b64] dark:text-[#aab7b8] block">Record type</span>
            <span className="inline-block font-mono text-xs font-bold px-2 py-0.5 bg-white dark:bg-[#0f141a] border border-[#d5dbdb] dark:border-[#414d5c] rounded-[4px]">
              {record.record_type}
            </span>
          </div>
          <div>
            <span className="text-xs text-[#545b64] dark:text-[#aab7b8] block">Routing policy</span>
            <span>{record.routing_policy}</span>
          </div>
          <div>
            <span className="text-xs text-[#545b64] dark:text-[#aab7b8] block">Differentiator</span>
            <span className="font-mono">{record.differentiator || "-"}</span>
          </div>
          <div>
            <span className="text-xs text-[#545b64] dark:text-[#aab7b8] block">Alias</span>
            <span>{record.is_alias ? "Yes" : "No"}</span>
          </div>
          <div>
            <span className="text-xs text-[#545b64] dark:text-[#aab7b8] block">TTL (seconds)</span>
            <span className="font-mono">{record.is_alias ? "-" : record.ttl}</span>
          </div>
          <div>
            <span className="text-xs text-[#545b64] dark:text-[#aab7b8] block">Health check ID</span>
            <span className="font-mono">{record.health_check_id || "-"}</span>
          </div>
          <div>
            <span className="text-xs text-[#545b64] dark:text-[#aab7b8] block">Evaluate target health</span>
            <span>{record.evaluate_target_health ? "Yes" : "No"}</span>
          </div>
          <div>
            <span className="text-xs text-[#545b64] dark:text-[#aab7b8] block">Record protection</span>
            <span className="inline-flex items-center gap-1 font-medium">
              {record.is_protected ? (
                <>
                  <ShieldCheck className="h-3.5 w-3.5 text-[#037f0c] dark:text-[#4ade80]" />
                  Protected
                </>
              ) : (
                "Unprotected"
              )}
            </span>
          </div>
          <div>
            <span className="text-xs text-[#545b64] dark:text-[#aab7b8] block">Record origin</span>
            <span>{record.is_system ? "System-generated default" : "User-created"}</span>
          </div>
        </div>

        <div>
          <span className="text-xs font-bold block mb-1.5">Value / Route traffic to</span>
          <div className="p-3 bg-white dark:bg-[#0f141a] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[4px] font-mono text-xs space-y-1">
            {record.display_values.map((val, idx) => (
              <div key={idx} className="break-all">
                {val}
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs text-[#545b64] dark:text-[#aab7b8] pt-2 border-t border-[#eaeded] dark:border-[#2a3644]">
          <div>
            <span className="block">Created</span>
            <span className="text-[#16191f] dark:text-[#f2f3f3]">
              {formatUtcTimestamp(record.created_at)}
            </span>
          </div>
          <div>
            <span className="block">Last modified</span>
            <span className="text-[#16191f] dark:text-[#f2f3f3]">
              {formatUtcTimestamp(record.updated_at)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#eaeded] dark:border-[#2a3644]">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          {onManageProtection && (
            <Button
              variant="secondary"
              onClick={() => {
                onClose();
                onManageProtection(record);
              }}
            >
              Manage record protection
            </Button>
          )}
          <Button
            variant="primary"
            onClick={() => {
              onClose();
              onEdit(record);
            }}
          >
            Edit record
          </Button>
        </div>
      </div>
    </Modal>
  );
}
