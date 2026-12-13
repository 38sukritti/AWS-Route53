"use client";

import React, { useState } from "react";
import { Play, Terminal, Trash2 } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Button } from "@/components/common/Button";
import { ApiError } from "@/services/api";
import { dnsRecordsService } from "@/services/dns-records.service";
import { domainsService } from "@/services/domains.service";
import { hostedZonesService } from "@/services/hosted-zones.service";

interface ShellEntry {
  id: number;
  command: string;
  output: string;
  isError?: boolean;
}

const HELP_TEXT = [
  "AWS CloudShell — Route 53 CLI",
  "Supported commands:",
  "  aws route53 list-hosted-zones",
  "  aws route53 get-hosted-zone --id <ZONE_ID>",
  "  aws route53 list-resource-record-sets --hosted-zone-id <ZONE_ID>",
  "  aws route53domains list-domains",
  "  clear",
  "  help",
].join("\n");

export default function CloudShellPage() {
  const [input, setInput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [entries, setEntries] = useState<ShellEntry[]>([
    {
      id: 0,
      command: "help",
      output: HELP_TEXT,
    },
  ]);

  const executeCommand = async (rawInput: string) => {
    const raw = rawInput.trim();
    if (!raw) return;

    if (raw === "clear") {
      setEntries([]);
      return;
    }

    if (raw === "help") {
      setEntries((prev) => [...prev, { id: Date.now(), command: raw, output: HELP_TEXT }]);
      return;
    }

    setIsRunning(true);
    try {
      if (raw === "aws route53 list-hosted-zones") {
        const res = await hostedZonesService.list({ page: 1, page_size: 50 });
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
      } else if (raw.startsWith("aws route53 get-hosted-zone")) {
        const match = raw.match(/--id\s+(\S+)/);
        if (!match) {
          setEntries((prev) => [
            ...prev,
            {
              id: Date.now(),
              command: raw,
              output: "Error: Missing required flag --id <ZONE_ID>",
              isError: true,
            },
          ]);
        } else {
          const zoneId = match[1].replace("/hostedzone/", "");
          const z = await hostedZonesService.get(zoneId);
          setEntries((prev) => [
            ...prev,
            {
              id: Date.now(),
              command: raw,
              output: JSON.stringify(
                {
                  HostedZone: {
                    Id: `/hostedzone/${z.zone_id}`,
                    Name: `${z.domain_name}.`,
                    ResourceRecordSetCount: z.record_count,
                    Config: { PrivateZone: z.zone_type === "PRIVATE", Comment: z.description },
                  },
                },
                null,
                2
              ),
            },
          ]);
        }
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
          const res = await dnsRecordsService.list(zoneId, { page: 1, page_size: 100 });
          const output = JSON.stringify(
            {
              ResourceRecordSets: res.items.map((r) => ({
                Name: `${r.record_name}.`,
                Type: r.record_type,
                TTL: r.is_alias ? undefined : r.ttl,
                ResourceRecords: r.display_values.map((v) => ({ Value: v })),
              })),
            },
            null,
            2
          );
          setEntries((prev) => [...prev, { id: Date.now(), command: raw, output }]);
        }
      } else if (raw === "aws route53domains list-domains") {
        const res = await domainsService.list({ page: 1, page_size: 50 });
        const output = JSON.stringify(
          {
            Domains: res.items.map((d) => ({
              DomainName: d.domain_name,
              AutoRenew: d.auto_renew,
              TransferLock: d.transfer_lock,
              Expiry: d.expires_at,
            })),
          },
          null,
          2
        );
        setEntries((prev) => [...prev, { id: Date.now(), command: raw, output }]);
      } else {
        setEntries((prev) => [
          ...prev,
          {
            id: Date.now(),
            command: raw,
            output: `Unknown command '${raw}'. Type 'help' to see supported Route 53 CLI commands.`,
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = input;
    setInput("");
    executeCommand(cmd);
  };

  return (
    <AppLayout>
      <Breadcrumbs
        items={[
          { label: "Route 53", href: "/dashboard" },
          { label: "AWS CloudShell" },
        ]}
      />

      <div className="bg-[#0f141a] text-[#f2f3f3] border border-[#2a3644] rounded-[6px] overflow-hidden shadow-sm">
        <div className="px-4 py-3 bg-[#161e2d] border-b border-[#2a3644] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-[#ff9900]" />
            <h1 className="text-sm font-bold text-white">AWS CloudShell</h1>
            <span className="text-[11px] text-[#aab7b8] font-mono hidden sm:inline">
              us-east-1 · bash
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => executeCommand("aws route53 list-hosted-zones")}
              leftIcon={<Play className="h-3 w-3" />}
            >
              list-hosted-zones
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => executeCommand("aws route53domains list-domains")}
              leftIcon={<Play className="h-3 w-3" />}
            >
              list-domains
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setEntries([])}
              className="text-[#d5dbdb] hover:text-white"
              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
            >
              Clear
            </Button>
          </div>
        </div>

        <div className="h-[460px] overflow-y-auto p-4 font-mono text-xs space-y-4">
          {entries.map((entry) => (
            <div key={entry.id} className="space-y-1">
              <div className="text-[#ff9900]">
                [cloudshell-user@aws-route53 ~]$ {entry.command}
              </div>
              <pre
                className={`whitespace-pre-wrap break-all leading-relaxed ${
                  entry.isError ? "text-[#ff8a8a]" : "text-[#d5dbdb]"
                }`}
              >
                {entry.output}
              </pre>
            </div>
          ))}
          {isRunning && <div className="text-[#539fe5]">Executing Route 53 CLI query...</div>}
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 px-4 py-3 bg-[#161e2d] border-t border-[#2a3644]"
        >
          <span className="font-mono text-xs text-[#ff9900] font-bold shrink-0">
            [cloudshell-user ~]$
          </span>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="aws route53 list-hosted-zones"
            aria-label="AWS CloudShell command prompt"
            className="flex-1 bg-transparent text-xs font-mono text-white placeholder:text-[#687078] focus:outline-none"
          />
        </form>
      </div>
    </AppLayout>
  );
}
