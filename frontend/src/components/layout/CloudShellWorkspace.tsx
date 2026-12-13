"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ExternalLink,
  Play,
  Plus,
  Settings,
  Terminal,
  Trash2,
  X,
} from "lucide-react";
import { ApiError } from "@/services/api";
import { dnsRecordsService } from "@/services/dns-records.service";
import { domainsService } from "@/services/domains.service";
import { hostedZonesService } from "@/services/hosted-zones.service";
import { useToast } from "@/context/ToastContext";

export interface ShellEntry {
  id: number;
  command: string;
  output: string;
  isError?: boolean;
}

type FontSizeOption = "Smallest" | "Small" | "Medium" | "Large" | "Largest";

interface ShellPreferences {
  fontSize: FontSizeOption;
  theme: "dark" | "light";
  safePaste: boolean;
}

interface ShellTab {
  id: string;
  region: string;
  entries: ShellEntry[];
}

const FONT_SIZE_CLASS: Record<FontSizeOption, string> = {
  Smallest: "text-[11px] leading-4",
  Small: "text-xs leading-5",
  Medium: "text-[13px] leading-5",
  Large: "text-sm leading-6",
  Largest: "text-[15px] leading-6",
};

const DEFAULT_COMMAND = "aws route53 list-hosted-zones";

const HELP_TEXT = [
  "AWS CloudShell — Route 53 CLI",
  "Available commands:",
  "  aws route53 list-hosted-zones",
  "  aws route53 get-hosted-zone --id <ZONE_ID>",
  "  aws route53 list-resource-record-sets --hosted-zone-id <ZONE_ID>",
  "  aws route53domains list-domains",
  "  clear",
  "  help",
].join("\n");

const REGION_OPTIONS = ["us-east-1", "us-west-2", "eu-west-1", "eu-north-1", "ap-southeast-2"];

const PREFS_KEY = "route53_cloudshell_prefs";

interface CloudShellWorkspaceProps {
  mode: "drawer" | "page";
  onCloseDrawer?: () => void;
}

export function CloudShellWorkspace({ mode, onCloseDrawer }: CloudShellWorkspaceProps) {
  const { showToast } = useToast();

  const [prefs, setPrefs] = useState<ShellPreferences>({
    fontSize: "Small",
    theme: "dark",
    safePaste: true,
  });
  const [draftPrefs, setDraftPrefs] = useState<ShellPreferences>(prefs);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [safePasteBuffer, setSafePasteBuffer] = useState<string | null>(null);

  const [tabs, setTabs] = useState<ShellTab[]>([
    {
      id: "tab-1",
      region: "us-east-1",
      entries: [{ id: 0, command: "help", output: HELP_TEXT }],
    },
  ]);
  const [activeTabId, setActiveTabId] = useState("tab-1");
  const [input, setInput] = useState("");
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(PREFS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<ShellPreferences>;
        setPrefs({
          fontSize: parsed.fontSize || "Small",
          theme: parsed.theme === "light" ? "light" : "dark",
          safePaste: parsed.safePaste !== false,
        });
      }
    } catch {
      // Ignore storage read errors
    }
  }, []);

  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];

  const appendEntry = (tabId: string, entry: ShellEntry) => {
    setTabs((prev) =>
      prev.map((tab) => (tab.id === tabId ? { ...tab, entries: [...tab.entries, entry] } : tab))
    );
  };

  const clearTab = (tabId: string) => {
    setTabs((prev) =>
      prev.map((tab) => (tab.id === tabId ? { ...tab, entries: [] } : tab))
    );
  };

  const executeCommand = async (rawInput: string) => {
    const raw = rawInput.trim() || DEFAULT_COMMAND;
    const targetTabId = activeTab.id;

    if (raw === "clear") {
      clearTab(targetTabId);
      return;
    }

    if (raw === "help") {
      appendEntry(targetTabId, { id: Date.now(), command: raw, output: HELP_TEXT });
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
        appendEntry(targetTabId, { id: Date.now(), command: raw, output });
      } else if (raw.startsWith("aws route53 get-hosted-zone")) {
        const match = raw.match(/--id\s+(\S+)/);
        if (!match) {
          appendEntry(targetTabId, {
            id: Date.now(),
            command: raw,
            output: "Error: Missing required flag --id <ZONE_ID>",
            isError: true,
          });
        } else {
          const zoneId = match[1].replace("/hostedzone/", "");
          const z = await hostedZonesService.get(zoneId);
          appendEntry(targetTabId, {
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
          });
        }
      } else if (raw.startsWith("aws route53 list-resource-record-sets")) {
        const match = raw.match(/--hosted-zone-id\s+(\S+)/);
        if (!match) {
          appendEntry(targetTabId, {
            id: Date.now(),
            command: raw,
            output: "Error: Missing required flag --hosted-zone-id <ZONE_ID>",
            isError: true,
          });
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
          appendEntry(targetTabId, { id: Date.now(), command: raw, output });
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
        appendEntry(targetTabId, { id: Date.now(), command: raw, output });
      } else {
        appendEntry(targetTabId, {
          id: Date.now(),
          command: raw,
          output: `Unknown command '${raw}'. Type 'help' to see supported Route 53 CLI commands.`,
          isError: true,
        });
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Command failed";
      appendEntry(targetTabId, { id: Date.now(), command: raw, output: msg, isError: true });
    } finally {
      setIsRunning(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = input;
    setInput("");
    void executeCommand(cmd);
  };

  const handleAddTab = () => {
    const nextRegion = REGION_OPTIONS[tabs.length % REGION_OPTIONS.length];
    const nextId = `tab-${Date.now()}`;
    setTabs((prev) => [
      ...prev,
      {
        id: nextId,
        region: nextRegion,
        entries: [{ id: Date.now(), command: "help", output: HELP_TEXT }],
      },
    ]);
    setActiveTabId(nextId);
  };

  const handleCloseTab = (tabId: string) => {
    if (tabs.length <= 1) return;
    const filtered = tabs.filter((t) => t.id !== tabId);
    setTabs(filtered);
    if (activeTabId === tabId) {
      setActiveTabId(filtered[0].id);
    }
  };

  const openPrefs = () => {
    setDraftPrefs(prefs);
    setPrefsOpen(true);
    setActionsOpen(false);
  };

  const savePrefs = () => {
    setPrefs(draftPrefs);
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(draftPrefs));
    } catch {
      // Ignore storage errors
    }
    setPrefsOpen(false);
    showToast({
      title: "CloudShell preferences saved",
      message: `Font size: ${draftPrefs.fontSize}, Theme: ${draftPrefs.theme}`,
      variant: "success",
    });
  };

  const isLightShell = prefs.theme === "light";

  return (
    <div
      className={`relative flex flex-col border border-[#2a3644] overflow-hidden ${
        mode === "drawer" ? "h-80 rounded-t-[6px] shadow-2xl" : "min-h-[480px] rounded-[6px] shadow-sm"
      } ${isLightShell ? "bg-white text-[#16191f]" : "bg-[#0f141a] text-[#f2f3f3]"}`}
    >
      {/* Top CloudShell header bar matching AWS CloudShell screenshot */}
      <div className="px-3.5 py-2 bg-[#161d26] text-white border-b border-[#2a3644] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Terminal className="h-4 w-4 text-[#ff9900] shrink-0" />
          <span className="text-sm font-bold tracking-tight">CloudShell</span>
          <span className="text-[11px] text-[#8d99a7] font-mono hidden sm:inline">
            Route 53 CLI
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Quick commands */}
          <button
            type="button"
            onClick={() => void executeCommand("aws route53 list-hosted-zones")}
            disabled={isRunning}
            className="hidden md:inline-flex items-center px-2.5 py-1 text-[11px] rounded-[4px] border border-[#414d5c] text-[#d5dbdb] hover:bg-[#232f3e] transition-colors"
          >
            list-hosted-zones
          </button>
          <button
            type="button"
            onClick={() => void executeCommand("aws route53domains list-domains")}
            disabled={isRunning}
            className="hidden md:inline-flex items-center px-2.5 py-1 text-[11px] rounded-[4px] border border-[#414d5c] text-[#d5dbdb] hover:bg-[#232f3e] transition-colors"
          >
            list-domains
          </button>

          {/* Actions dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setActionsOpen((o) => !o)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-[4px] border border-[#414d5c] bg-[#161d26] text-[#f2f3f3] hover:bg-[#232f3e]"
            >
              <span>Actions</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
            {actionsOpen && (
              <div className="absolute right-0 mt-1 w-44 bg-[#232f3e] border border-[#414d5c] rounded-[4px] shadow-lg py-1 z-30 text-xs text-[#f2f3f3]">
                <button
                  type="button"
                  onClick={() => {
                    handleAddTab();
                    setActionsOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-[#354659]"
                >
                  New tab
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearTab(activeTab.id);
                    setActionsOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-[#354659]"
                >
                  Clear terminal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTabs((prev) =>
                      prev.map((t) =>
                        t.id === activeTab.id
                          ? { ...t, entries: [{ id: Date.now(), command: "help", output: HELP_TEXT }] }
                          : t
                      )
                    );
                    setActionsOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-[#354659]"
                >
                  Restart session
                </button>
                <button
                  type="button"
                  onClick={openPrefs}
                  className="w-full text-left px-3 py-1.5 hover:bg-[#354659]"
                >
                  Preferences
                </button>
              </div>
            )}
          </div>

          {mode === "drawer" && (
            <Link
              href="/cloudshell"
              aria-label="Open dedicated CloudShell page"
              title="Open dedicated CloudShell page"
              className="p-1.5 rounded-[4px] text-[#aab7b8] hover:text-white hover:bg-[#232f3e]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}

          <button
            type="button"
            onClick={openPrefs}
            aria-label="CloudShell preferences"
            title="Preferences"
            className="p-1.5 rounded-[4px] border border-[#414d5c] text-[#aab7b8] hover:text-white hover:bg-[#232f3e]"
          >
            <Settings className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => clearTab(activeTab.id)}
            aria-label="Clear terminal"
            title="Clear output"
            className="p-1.5 rounded-[4px] text-[#aab7b8] hover:text-white hover:bg-[#232f3e]"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>

          {mode === "drawer" && onCloseDrawer && (
            <button
              type="button"
              onClick={onCloseDrawer}
              aria-label="Close CloudShell"
              className="p-1.5 rounded-[4px] text-[#aab7b8] hover:text-white hover:bg-[#232f3e]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Tab strip matching AWS CloudShell screenshot (us-east-1 +) */}
      <div className="px-3 bg-[#121820] border-b border-[#2a3644] flex items-center gap-1 overflow-x-auto">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab.id;
          return (
            <div
              key={tab.id}
              className={`flex items-center gap-2 px-3 py-1.5 text-xs font-medium cursor-pointer border-b-2 transition-colors ${
                isActive
                  ? "border-[#539fe5] text-[#539fe5] bg-[#0f141a]"
                  : "border-transparent text-[#aab7b8] hover:text-white"
              }`}
              onClick={() => setActiveTabId(tab.id)}
            >
              <span>{tab.region}</span>
              {tabs.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCloseTab(tab.id);
                  }}
                  aria-label={`Close ${tab.region} tab`}
                  className="hover:text-[#ff6b6b]"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          );
        })}
        <button
          type="button"
          onClick={handleAddTab}
          aria-label="Open new CloudShell tab"
          title="Open new shell tab"
          className="p-1.5 text-[#aab7b8] hover:text-white"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Output area */}
      <div
        className={`flex-1 overflow-y-auto p-3.5 font-mono space-y-3 ${FONT_SIZE_CLASS[prefs.fontSize]}`}
      >
        {activeTab.entries.length === 0 && (
          <p className={isLightShell ? "text-[#545b64]" : "text-[#8d99a7]"}>
            Ready in {activeTab.region}. Click <strong>Run</strong> to execute{" "}
            <code>{DEFAULT_COMMAND}</code> or type any command below.
          </p>
        )}
        {activeTab.entries.map((entry) => (
          <div key={entry.id} className="space-y-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[#ff9900]">[cloudshell-user@{activeTab.region} ~]$</span>
              <span className={isLightShell ? "text-[#16191f] font-semibold" : "text-white"}>
                {entry.command}
              </span>
            </div>
            <pre
              className={`whitespace-pre-wrap break-all pl-3 border-l-2 ${
                entry.isError
                  ? "text-[#ff7b72] border-[#d91515]/60"
                  : isLightShell
                  ? "text-[#232f3e] border-[#d5dbdb]"
                  : "text-[#c9d1d9] border-[#2a3644]"
              }`}
            >
              {entry.output}
            </pre>
          </div>
        ))}
      </div>

      {/* Safe paste banner if triggered */}
      {safePasteBuffer !== null && (
        <div className="px-3.5 py-2 bg-[#2a2110] border-t border-[#ff9900]/40 text-xs text-[#ffbd4a] flex items-center justify-between gap-3">
          <span className="truncate">
            Safe Paste detected multiline input. Run first line ({safePasteBuffer.split(/\r?\n/)[0]})?
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setInput(safePasteBuffer.split(/\r?\n/)[0]);
                setSafePasteBuffer(null);
              }}
              className="px-2 py-0.5 rounded bg-[#ff9900] text-[#16191f] font-semibold"
            >
              Paste line
            </button>
            <button
              type="button"
              onClick={() => setSafePasteBuffer(null)}
              className="px-2 py-0.5 rounded border border-[#545b64] text-[#d5dbdb]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Command input form — Run executes default command if input is blank */}
      <form
        onSubmit={handleSubmit}
        className={`flex items-center gap-2 px-3.5 py-2 border-t ${
          isLightShell ? "bg-[#f8f9fa] border-[#d5dbdb]" : "bg-[#161d26] border-[#2a3644]"
        }`}
      >
        <span className="font-mono text-xs text-[#ff9900] font-bold">$</span>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onPaste={(e) => {
            const text = e.clipboardData.getData("text");
            if (prefs.safePaste && text.includes("\n")) {
              e.preventDefault();
              setSafePasteBuffer(text.trim());
            }
          }}
          placeholder={DEFAULT_COMMAND}
          aria-label="CloudShell command input"
          className={`flex-1 bg-transparent font-mono text-xs focus:outline-none ${
            isLightShell
              ? "text-[#16191f] placeholder:text-[#687078]"
              : "text-white placeholder:text-[#687078]"
          }`}
        />
        <button
          type="submit"
          disabled={isRunning}
          className="inline-flex items-center gap-1 px-3 py-1 rounded-[4px] bg-[#ff9900] hover:bg-[#ec7211] text-[#16191f] text-xs font-bold disabled:opacity-60 transition-colors"
        >
          <Play className="h-3 w-3" />
          <span>{isRunning ? "Running..." : "Run"}</span>
        </button>
      </form>

      {/* Preferences Modal matching AWS CloudShell Preferences screenshot */}
      {prefsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="CloudShell Preferences"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="w-full max-w-[640px] bg-[#16191f] text-[#f2f3f3] border border-[#35404d] rounded-[6px] shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#2a3644] flex items-center justify-between">
              <h2 className="text-lg font-bold">Preferences</h2>
              <button
                type="button"
                onClick={() => setPrefsOpen(false)}
                aria-label="Close preferences"
                className="text-[#aab7b8] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Left: Display options */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-white">Display options</h3>
                <div>
                  <p className="text-xs font-semibold text-[#d5dbdb] mb-2">Font size</p>
                  <div className="space-y-1.5">
                    {(["Smallest", "Small", "Medium", "Large", "Largest"] as FontSizeOption[]).map(
                      (size) => (
                        <label
                          key={size}
                          className="flex items-center gap-2.5 text-xs cursor-pointer"
                        >
                          <input
                            type="radio"
                            name="cloudshell-font-size"
                            checked={draftPrefs.fontSize === size}
                            onChange={() => setDraftPrefs((p) => ({ ...p, fontSize: size }))}
                            className="accent-[#539fe5]"
                          />
                          <span>{size}</span>
                        </label>
                      )
                    )}
                  </div>
                </div>

                <div
                  className={`inline-block px-3 py-1.5 rounded-[4px] bg-[#232f3e] border border-[#414d5c] font-mono text-[#d5dbdb] ${
                    FONT_SIZE_CLASS[draftPrefs.fontSize]
                  }`}
                >
                  Example font size
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#d5dbdb] mb-2">AWS CloudShell theme</p>
                  <div className="flex items-center gap-4 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="cloudshell-theme"
                        checked={draftPrefs.theme === "dark"}
                        onChange={() => setDraftPrefs((p) => ({ ...p, theme: "dark" }))}
                        className="accent-[#539fe5]"
                      />
                      <span>Dark</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="cloudshell-theme"
                        checked={draftPrefs.theme === "light"}
                        onChange={() => setDraftPrefs((p) => ({ ...p, theme: "light" }))}
                        className="accent-[#539fe5]"
                      />
                      <span>Light</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Right: Terminal preferences */}
              <div className="sm:border-l sm:border-[#2a3644] sm:pl-6 space-y-4">
                <h3 className="text-sm font-bold text-white">Terminal preferences</h3>
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={draftPrefs.safePaste}
                    aria-label="Enable Safe Paste"
                    onClick={() =>
                      setDraftPrefs((p) => ({ ...p, safePaste: !p.safePaste }))
                    }
                    className={`mt-0.5 relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors ${
                      draftPrefs.safePaste ? "bg-[#539fe5]" : "bg-[#414d5c]"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                        draftPrefs.safePaste ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>
                  <div className="text-xs">
                    <p className="font-semibold text-white">Enable Safe Paste</p>
                    <p className="text-[#aab7b8] mt-0.5 leading-relaxed">
                      Verify multiline text that you&apos;ve copied before pasting.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-[#12161c] border-t border-[#2a3644] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setPrefsOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold text-[#d5dbdb] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={savePrefs}
                className="px-4 py-1.5 rounded-[4px] bg-[#f2f3f3] hover:bg-white text-[#16191f] text-xs font-bold"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
