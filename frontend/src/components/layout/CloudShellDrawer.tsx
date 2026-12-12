"use client";

import React, { useState } from "react";
import { Terminal, Trash2, X } from "lucide-react";
import { hostedZonesService } from "@/services/hosted-zones.service";
import { dnsRecordsService } from "@/services/dns-records.service";
import { ApiError } from "@/services/api";

interface CloudShellDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ShellEntry {
  id: number;
  command: string;
  output: string;
  isError?: boolean;
}

export function CloudShellDrawer({ isOpen, onClose }: CloudShellDrawerProps) {
  const [input, setInput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [entries, setEntries] = useState<ShellEntry[]>([
    {
      id: 0,
      command: "help",
      output:
        "AWS Route 53 Simulated CloudShell\nCommands:\n  aws route53 list-hosted-zones\n  aws route53 list-resource-record-sets --hosted-zone-id <ZONE_ID>\n  clear\n  help",
    },
  ]);

  if (!isOpen) return null;

  const runCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = input.trim();
    if (!raw) return;
    setInput("");

    if (raw === "clear") {
      setEntries([]);
      return;
    }

    if (raw === "help") {
      setEntries((prev) => [
        ...prev,
        {
          id: Date.now(),
          command: raw,
          output:
            "Available commands:\n  aws route53 list-hosted-zones\n  aws route53 list-resource-record-sets --hosted-zone-id <ZONE_ID>\n  clear\n  help",
        },
      ]);
      return;
    }

    setIsRunning(true);
    try {
      if (raw === "aws route53 list-hosted-zones") {
        const res = await hostedZonesService.list({ page: 1, page_size: 25 });
        const output = JSON.stringify(
          {
            HostedZones: res.items.map((z) => ({
              Id: `/hostedzone/${z.zone_id}`,
              Name: `${z.domain_name}.`,
              ResourceRecordSetCount: z.record_count,
              Config: { PrivateZone: z.zone_type === "PRIVATE", Comment: z.description },
            })),
          },
          null,
          2
        );
        setEntries((prev) => [...prev, { id: Date.now(), command: raw, output }]);
      } else if (raw.startsWith("aws route53 list-resource-record-sets")) {
        const match = raw.match(/--hosted-zone-id\s+(\S+)/);
        if (!match) {
          setEntries((prev) => [
            ...prev,
            {
              id: Date.now(),
              command: raw,
              output: "Error: Missing required flag --hosted-zone-id <ZONE_ID>",
              isError: true,
            },
          ]);
        } else {
          const zoneId = match[1].replace("/hostedzone/", "");
          const res = await dnsRecordsService.list(zoneId, { page: 1, page_size: 50 });
          const output = JSON.stringify(
            {
              ResourceRecordSets: res.items.map((r) => ({
                Name: `${r.record_name}.`,
                Type: r.record_type,
                TTL: r.ttl,
                ResourceRecords: r.display_values.map((v) => ({ Value: v })),
              })),
            },
            null,
            2
          );
          setEntries((prev) => [...prev, { id: Date.now(), command: raw, output }]);
        }
      } else {
        setEntries((prev) => [
          ...prev,
          {
            id: Date.now(),
            command: raw,
            output: `Unknown command '${raw}'. Type 'help' for supported simulated Route 53 CLI commands.`,
            isError: true,
          },
        ]);
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Command failed";
      setEntries((prev) => [...prev, { id: Date.now(), command: raw, output: msg, isError: true }]);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-50 bg-[#0f141a] text-[#f2f3f3] border-t-2 border-[#ec7211] shadow-2xl"
      role="region"
      aria-label="Simulated AWS CloudShell"
    >
      <div className="flex items-center justify-between px-4 py-2 bg-[#161e2d] border-b border-[#2a3644] text-xs">
        <div className="flex items-center gap-2 font-semibold">
          <Terminal className="h-3.5 w-3.5 text-[#ff9900]" />
          <span>AWS CloudShell (Simulated Route 53 CLI)</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEntries([])}
            aria-label="Clear terminal"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-[4px] hover:bg-[#232f3e] text-[#aab7b8] hover:text-white"
          >
            <Trash2 className="h-3 w-3" />
            Clear
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close CloudShell"
            className="p-1 rounded-[4px] hover:bg-[#232f3e] text-[#aab7b8] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="h-56 overflow-y-auto p-3 font-mono text-xs space-y-3">
        {entries.map((entry) => (
          <div key={entry.id} className="space-y-1">
            <div className="text-[#ff9900]">$ {entry.command}</div>
            <pre
              className={`whitespace-pre-wrap break-words leading-relaxed ${
                entry.isError ? "text-[#ff6b6b]" : "text-[#d5dbdb]"
              }`}
            >
              {entry.output}
            </pre>
          </div>
        ))}
      </div>

      <form onSubmit={runCommand} className="flex items-center gap-2 px-3 py-2 bg-[#161d26] border-t border-[#2a3644]">
        <span className="font-mono text-xs text-[#ff9900]">$</span>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isRunning}
          placeholder="aws route53 list-hosted-zones"
          aria-label="CloudShell command input"
          className="flex-1 bg-transparent text-xs font-mono text-white placeholder:text-[#687078] focus:outline-none"
        />
        <button
          type="submit"
          disabled={isRunning}
          className="px-2.5 py-1 text-xs font-semibold bg-[#ec7211] hover:bg-[#dd6b10] text-white rounded-[4px] disabled:opacity-50"
        >
          {isRunning ? "Running..." : "Run"}
        </button>
      </form>
    </div>
  );
}
