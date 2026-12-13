"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Code2,
  Copy,
  Download,
  Lightbulb,
  Search,
  Video,
} from "lucide-react";
import {
  clearRecordedConsoleActions,
  ConsoleRecordedAction,
  getRecordedConsoleActions,
  recordConsoleAction,
  subscribeConsoleActions,
} from "@/lib/console-recorder";
import { hostedZonesService } from "@/services/hosted-zones.service";
import { useToast } from "@/context/ToastContext";

interface ConsoleToCodeDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

type CodeFormat = "cli" | "typescript" | "cloudformation";

function StepStartRecordingIcon() {
  return (
    <svg viewBox="0 0 36 30" className="w-8 h-7 shrink-0" fill="none" aria-hidden="true">
      <rect x="3" y="3" width="24" height="17" rx="1.5" stroke="#545b64" strokeWidth="1.6" />
      <line x1="15" y1="20" x2="15" y2="25" stroke="#545b64" strokeWidth="1.6" />
      <line x1="9" y1="25" x2="21" y2="25" stroke="#545b64" strokeWidth="1.6" />
      <polygon points="10,7 19,12 14,13 13,17" stroke="#545b64" strokeWidth="1.4" fill="white" />
      <circle cx="27" cy="21" r="5" fill="white" stroke="#2f6ee5" strokeWidth="1.6" />
      <circle cx="27" cy="21" r="2.2" fill="#2f6ee5" />
    </svg>
  );
}

function StepSelectActionsIcon() {
  return (
    <svg viewBox="0 0 36 30" className="w-8 h-7 shrink-0" fill="none" aria-hidden="true">
      <rect x="3" y="4" width="20" height="3.2" rx="1" stroke="#545b64" strokeWidth="1.4" />
      <rect x="3" y="9.5" width="20" height="3.2" rx="1" stroke="#545b64" strokeWidth="1.4" />
      <rect x="3" y="15" width="16" height="3.2" rx="1" stroke="#545b64" strokeWidth="1.4" />
      <rect x="3" y="20.5" width="13" height="3.2" rx="1" stroke="#545b64" strokeWidth="1.4" />
      <polygon points="18,14 29,19.5 23.5,21.5 21.5,27" fill="white" stroke="#2f6ee5" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

function StepExportCodeIcon() {
  return (
    <svg viewBox="0 0 36 30" className="w-8 h-7 shrink-0" fill="none" aria-hidden="true">
      <rect x="3" y="3" width="23" height="19" rx="1.5" stroke="#545b64" strokeWidth="1.5" />
      <line x1="3" y1="8" x2="26" y2="8" stroke="#545b64" strokeWidth="1.4" />
      <line x1="7" y1="12" x2="20" y2="12" stroke="#545b64" strokeWidth="1.4" />
      <line x1="7" y1="16" x2="15" y2="16" stroke="#545b64" strokeWidth="1.4" />
      <rect x="14" y="13" width="19" height="12" rx="1.5" fill="white" stroke="#2f6ee5" strokeWidth="1.6" />
      <path d="M21 17 L18 19 L21 21" stroke="#2f6ee5" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="23" y1="21.5" x2="28" y2="21.5" stroke="#2f6ee5" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function StepGenerateIacIcon() {
  return (
    <svg viewBox="0 0 36 30" className="w-8 h-7 shrink-0" fill="none" aria-hidden="true">
      <rect x="13" y="5" width="17" height="21" rx="1.5" fill="white" stroke="#2f6ee5" strokeWidth="1.6" />
      <line x1="17" y1="10" x2="26" y2="10" stroke="#2f6ee5" strokeWidth="1.4" />
      <line x1="17" y1="14" x2="26" y2="14" stroke="#2f6ee5" strokeWidth="1.4" />
      <line x1="17" y1="18" x2="26" y2="18" stroke="#2f6ee5" strokeWidth="1.4" />
      <line x1="17" y1="22" x2="23" y2="22" stroke="#2f6ee5" strokeWidth="1.4" />
      <rect x="3" y="3" width="15" height="9" rx="1.2" fill="white" stroke="#545b64" strokeWidth="1.5" />
      <path d="M9 6 L6.5 7.5 L9 9" stroke="#545b64" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="11" y1="9" x2="15" y2="9" stroke="#545b64" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M8 16 L9.5 20 L13.5 21.5 L9.5 23 L8 27 L6.5 23 L2.5 21.5 L6.5 20 Z" stroke="#2f6ee5" strokeWidth="1.4" fill="white" strokeLinejoin="round" />
    </svg>
  );
}

function NoActionsGraphic() {
  return (
    <svg viewBox="0 0 180 120" className="w-36 h-24 mx-auto" fill="none" aria-hidden="true">
      <circle cx="72" cy="52" r="34" fill="#e6f0fc" />
      <circle cx="118" cy="74" r="24" fill="#fbe8dc" />
      <rect x="36" y="18" width="96" height="62" rx="4" fill="white" stroke="#16191f" strokeWidth="1.8" />
      <rect x="42" y="24" width="84" height="6" rx="1" fill="#0972d3" opacity="0.2" />
      <rect x="52" y="38" width="60" height="22" rx="3" fill="white" stroke="#545b64" strokeWidth="1.4" />
      <rect x="66" y="54" width="68" height="34" rx="3" fill="white" stroke="#16191f" strokeWidth="1.6" />
      <rect x="74" y="61" width="52" height="5" rx="1" fill="#eaeded" />
      <rect x="74" y="70" width="38" height="5" rx="1" fill="#eaeded" />
      <rect x="104" y="79" width="12" height="5" rx="1" fill="#d5dbdb" stroke="#16191f" strokeWidth="1.2" />
      <rect x="119" y="79" width="12" height="5" rx="1" fill="#ec7211" stroke="#16191f" strokeWidth="1.2" />
      <polygon points="131,82 145,87 139,90 137,96" fill="#ec7211" stroke="#16191f" strokeWidth="1.4" />
    </svg>
  );
}

export function ConsoleToCodeDrawer({ isOpen, onClose }: ConsoleToCodeDrawerProps) {
  const { showToast } = useToast();
  const [isRecording, setIsRecording] = useState(false);
  const [actions, setActions] = useState<ConsoleRecordedAction[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [typeFilter, setTypeFilter] = useState<"All" | "Write" | "Read">("Write");
  const [searchQuery, setSearchQuery] = useState("");
  const [actionsMenuOpen, setActionsMenuOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [reviewExpanded, setReviewExpanded] = useState(false);
  const [format, setFormat] = useState<CodeFormat>("cli");
  const [copied, setCopied] = useState(false);
  const [capturing, setCapturing] = useState(false);

  useEffect(() => {
    setActions(getRecordedConsoleActions());
    return subscribeConsoleActions((updated) => {
      setActions(updated);
    });
  }, []);

  const filteredActions = useMemo(() => {
    return actions.filter((a) => {
      if (typeFilter !== "All" && a.type !== typeFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          a.operation.toLowerCase().includes(q) ||
          a.target.toLowerCase().includes(q) ||
          a.region.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [actions, searchQuery, typeFilter]);

  const selectedActions = useMemo(() => {
    if (selectedIds.length === 0) return filteredActions;
    return filteredActions.filter((a) => selectedIds.includes(a.id));
  }, [filteredActions, selectedIds]);

  const generatedSnippet = useMemo(() => {
    if (selectedActions.length === 0) return "";
    if (format === "cli") {
      return selectedActions.map((a) => a.cliCommand).join("\n\n");
    }
    if (format === "typescript") {
      return (
        `import { Route53Client } from "@aws-sdk/client-route-53";\n\n` +
        `const client = new Route53Client({ region: "us-east-1" });\n` +
        selectedActions.map((a) => a.sdkSnippet).join("\n")
      );
    }
    return (
      `AWSTemplateFormatVersion: "2010-09-09"\nResources:\n` +
      selectedActions.map((a) => a.cfnSnippet).join("\n")
    );
  }, [format, selectedActions]);

  if (!isOpen) return null;

  const handleCaptureExistingZones = async () => {
    setCapturing(true);
    setActionsMenuOpen(false);
    try {
      const res = await hostedZonesService.list({ page: 1, page_size: 10 });
      if (res.items.length === 0) {
        recordConsoleAction({
          operation: "ListHostedZones",
          type: "Read",
          region: "us-east-1",
          target: "account-hosted-zones",
          cliCommand: "aws route53 list-hosted-zones",
          sdkSnippet: `await client.send(new ListHostedZonesCommand({}));`,
          cfnSnippet: `  # No Hosted Zones found yet in this account`,
        });
      } else {
        for (const zone of res.items.slice(0, 5)) {
          recordConsoleAction({
            operation: "CreateHostedZone",
            type: "Write",
            region: zone.vpc_region || "us-east-1",
            target: zone.domain_name,
            cliCommand: `aws route53 create-hosted-zone --name ${zone.domain_name} --caller-reference "z-${zone.zone_id}"`,
            sdkSnippet: `await client.send(new CreateHostedZoneCommand({ Name: "${zone.domain_name}", CallerReference: "${zone.zone_id}" }));`,
            cfnSnippet: `  HostedZone${zone.zone_id.replace(/[^a-zA-Z0-9]/g, "")}:\n    Type: AWS::Route53::HostedZone\n    Properties:\n      Name: "${zone.domain_name}."`,
          });
        }
      }
      showToast({
        title: "Captured Route 53 resources",
        message: "Actions added to Console-to-Code table.",
        variant: "success",
      });
    } catch {
      showToast({ title: "Capture failed", message: "Sign in to capture hosted zones.", variant: "error" });
    } finally {
      setCapturing(false);
    }
  };

  const handleCopy = async () => {
    if (!generatedSnippet) return;
    try {
      await navigator.clipboard.writeText(generatedSnippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast({ title: "Clipboard notice", message: "Copy snippet directly from preview.", variant: "info" });
    }
  };

  const handleDownload = (targetFormat: CodeFormat) => {
    setFormat(targetFormat);
    setExportMenuOpen(false);
    if (selectedActions.length === 0) {
      showToast({ title: "No actions to export", message: "Perform or capture actions first.", variant: "info" });
      return;
    }
    const content =
      targetFormat === "cli"
        ? selectedActions.map((a) => a.cliCommand).join("\n\n")
        : targetFormat === "typescript"
        ? `import { Route53Client } from "@aws-sdk/client-route-53";\nconst client = new Route53Client({ region: "us-east-1" });\n` +
          selectedActions.map((a) => a.sdkSnippet).join("\n")
        : `AWSTemplateFormatVersion: "2010-09-09"\nResources:\n` +
          selectedActions.map((a) => a.cfnSnippet).join("\n");
    const ext = targetFormat === "cli" ? "sh" : targetFormat === "typescript" ? "ts" : "yaml";
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `route53-console-to-code.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredActions.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredActions.map((a) => a.id));
    }
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  return (
    <aside
      aria-label="Console-to-Code"
      className="w-full sm:w-[360px] shrink-0 h-full bg-white dark:bg-[#161d26] border-l border-[#d5dbdb] dark:border-[#2a3644] flex flex-col z-30 shadow-lg"
    >
      {/* Header */}
      <div className="h-11 px-4 border-b border-[#eaeded] dark:border-[#2a3644] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Code2 className="h-4 w-4 text-[#0972d3] dark:text-[#539fe5]" />
          <h2 className="text-sm font-bold text-[#16191f] dark:text-white">Console-to-Code</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Console-to-Code panel"
          className="p-1 rounded-[4px] text-[#545b64] dark:text-[#aab7b8] hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e]"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {!isRecording && actions.length === 0 ? (
        /* Initial Onboarding Screen with 4 Step Icons matching screenshot */
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          <div>
            <h3 className="text-[14px] font-bold text-[#16191f] dark:text-white">
              Console-to-Code generates code for console actions
            </h3>
            <p className="text-[#545b64] dark:text-[#aab7b8] mt-1 leading-relaxed">
              Console-to-Code records your actions and suggests optimal code in CLI, CDK, SDK, and CloudFormation formats.
            </p>
          </div>

          <div className="rounded-[8px] border border-[#d5dbdb] dark:border-[#2a3644] p-4 space-y-3.5 bg-white dark:bg-[#0f141a]">
            <div className="flex items-center gap-1.5 font-bold text-[13px] text-[#16191f] dark:text-white">
              <Lightbulb className="h-4 w-4 text-[#16191f] dark:text-[#ff9900]" />
              <span>Generate code in 4 simple steps</span>
            </div>

            <div className="space-y-3.5">
              <div>
                <p className="font-bold text-[#16191f] dark:text-white">Step 1: Start recording</p>
                <div className="mt-1 flex items-start gap-2.5 text-[#545b64] dark:text-[#aab7b8]">
                  <StepStartRecordingIcon />
                  <span>Choose <strong>Start recording</strong> to capture your actions in the console.</span>
                </div>
              </div>

              <div>
                <p className="font-bold text-[#16191f] dark:text-white">Step 2: Select actions</p>
                <div className="mt-1 flex items-start gap-2.5 text-[#545b64] dark:text-[#aab7b8]">
                  <StepSelectActionsIcon />
                  <span>Select your recorded actions. You can also review actions and code.</span>
                </div>
              </div>

              <div>
                <p className="font-bold text-[#16191f] dark:text-white">Step 3: Export code</p>
                <div className="mt-1 flex items-start gap-2.5 text-[#545b64] dark:text-[#aab7b8]">
                  <StepExportCodeIcon />
                  <span>Copy or download the code in CLI or SDK format.</span>
                </div>
              </div>

              <div>
                <p className="font-bold text-[#16191f] dark:text-white">
                  Step 4: Generate IaC code <span className="italic font-normal">- optional</span>
                </p>
                <div className="mt-1 flex items-start gap-2.5 text-[#545b64] dark:text-[#aab7b8]">
                  <StepGenerateIacIcon />
                  <span>Generate reusable CloudFormation YAML infrastructure templates.</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setIsRecording(true);
                showToast({
                  title: "Recording started",
                  message: "Create, edit, or delete Route 53 resources to capture actions.",
                  variant: "info",
                });
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#16191f] hover:bg-[#232f3e] dark:bg-[#ff9900] dark:hover:bg-[#ec7211] text-white dark:text-[#16191f] text-xs font-bold transition-colors"
            >
              <Video className="h-3.5 w-3.5" />
              <span>Start recording</span>
            </button>
          </div>
        </div>
      ) : (
        /* Live Recording / Recorded Actions View matching AWS Console-to-Code screenshot */
        <div className="flex-1 min-h-0 flex flex-col">
          {/* Status bar */}
          <div className="px-4 py-2 bg-[#fafafa] dark:bg-[#121820] border-b border-[#eaeded] dark:border-[#2a3644] flex items-center justify-between text-xs shrink-0">
            <div className="flex items-center gap-1.5 font-semibold">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  isRecording ? "bg-[#d91515]" : "bg-[#687078]"
                }`}
              />
              <span className={isRecording ? "text-[#d91515] dark:text-[#ff6b6b]" : "text-[#545b64] dark:text-[#aab7b8]"}>
                {isRecording ? "Recording in progress" : "Recording paused"}
              </span>
            </div>
            <div className="flex items-center gap-3 font-semibold text-[#16191f] dark:text-[#f2f3f3]">
              <button
                type="button"
                onClick={() => {
                  clearRecordedConsoleActions();
                  setSelectedIds([]);
                }}
                className="hover:underline"
              >
                Reset recording
              </button>
              <button
                type="button"
                onClick={() => setIsRecording((prev) => !prev)}
                className="hover:underline text-[#0972d3] dark:text-[#539fe5]"
              >
                {isRecording ? "Stop" : "Resume"}
              </button>
            </div>
          </div>

          {/* Recorded actions header & controls */}
          <div className="p-3.5 border-b border-[#eaeded] dark:border-[#2a3644] space-y-2.5 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold">
                Recorded actions{" "}
                <span className="font-normal text-[#545b64] dark:text-[#aab7b8]">
                  ({filteredActions.length})
                </span>
              </h3>
              <div className="flex items-center gap-1.5">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setActionsMenuOpen((o) => !o)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#879596] dark:border-[#414d5c] text-xs font-semibold hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e]"
                  >
                    <span>Actions</span>
                    <ChevronDown className="h-3 w-3" />
                  </button>
                  {actionsMenuOpen && (
                    <div className="absolute right-0 mt-1 w-48 bg-white dark:bg-[#161d26] border border-[#879596] dark:border-[#414d5c] rounded-[4px] shadow-lg py-1 z-30 text-xs">
                      <button
                        type="button"
                        onClick={() => void handleCaptureExistingZones()}
                        disabled={capturing}
                        className="w-full text-left px-3 py-1.5 hover:bg-[#f2f8fd] dark:hover:bg-[#232f3e]"
                      >
                        {capturing ? "Capturing..." : "Capture active Hosted Zones"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          toggleSelectAll();
                          setActionsMenuOpen(false);
                        }}
                        className="w-full text-left px-3 py-1.5 hover:bg-[#f2f8fd] dark:hover:bg-[#232f3e]"
                      >
                        Toggle select all
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          clearRecordedConsoleActions();
                          setSelectedIds([]);
                          setActionsMenuOpen(false);
                        }}
                        className="w-full text-left px-3 py-1.5 hover:bg-[#fdf3f1] dark:hover:bg-[#2a1212] text-[#d91515]"
                      >
                        Clear actions
                      </button>
                    </div>
                  )}
                </div>

                <div className="relative">
                  <button
                    type="button"
                    disabled={filteredActions.length === 0}
                    onClick={() => setExportMenuOpen((o) => !o)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#879596] dark:border-[#414d5c] text-xs font-semibold disabled:opacity-50 hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e]"
                  >
                    <span>Export code</span>
                    <ChevronDown className="h-3 w-3" />
                  </button>
                  {exportMenuOpen && (
                    <div className="absolute right-0 mt-1 w-44 bg-white dark:bg-[#161d26] border border-[#879596] dark:border-[#414d5c] rounded-[4px] shadow-lg py-1 z-30 text-xs">
                      <button
                        type="button"
                        onClick={() => handleDownload("cli")}
                        className="w-full text-left px-3 py-1.5 hover:bg-[#f2f8fd] dark:hover:bg-[#232f3e]"
                      >
                        Download AWS CLI (.sh)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownload("typescript")}
                        className="w-full text-left px-3 py-1.5 hover:bg-[#f2f8fd] dark:hover:bg-[#232f3e]"
                      >
                        Download TypeScript SDK (.ts)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownload("cloudformation")}
                        className="w-full text-left px-3 py-1.5 hover:bg-[#f2f8fd] dark:hover:bg-[#232f3e]"
                      >
                        Download CloudFormation (.yaml)
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as "All" | "Write" | "Read")}
                aria-label="Filter action type"
                className="h-8 px-2 text-xs rounded-[6px] border border-[#879596] dark:border-[#414d5c] bg-white dark:bg-[#0f141a]"
              >
                <option value="Write">Write</option>
                <option value="Read">Read</option>
                <option value="All">All</option>
              </select>

              <div className="relative flex-1">
                <Search className="h-3.5 w-3.5 text-[#687078] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter actions by operation"
                  className="w-full h-8 pl-7 pr-2.5 text-xs rounded-[6px] border border-[#879596] dark:border-[#414d5c] bg-white dark:bg-[#0f141a]"
                />
              </div>
            </div>
          </div>

          {/* Recorded Actions Table */}
          <div className="flex-1 overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#eaeded] dark:border-[#2a3644] bg-[#fafafa] dark:bg-[#1c2632] font-bold">
                  <th className="p-2.5 w-8">
                    <input
                      type="checkbox"
                      checked={filteredActions.length > 0 && selectedIds.length === filteredActions.length}
                      onChange={toggleSelectAll}
                      aria-label="Select all recorded actions"
                    />
                  </th>
                  <th className="p-2.5">Operations</th>
                  <th className="p-2.5">Type</th>
                  <th className="p-2.5">Region</th>
                </tr>
              </thead>
              <tbody>
                {filteredActions.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center">
                      <NoActionsGraphic />
                      <p className="font-bold text-sm mt-2 text-[#16191f] dark:text-white">
                        No actions
                      </p>
                      <p className="text-xs text-[#545b64] dark:text-[#aab7b8] mt-1 leading-relaxed">
                        To generate code (for example, creating a Hosted Zone or DNS record), perform actions in the console or capture existing zones.
                      </p>
                      <button
                        type="button"
                        onClick={() => void handleCaptureExistingZones()}
                        disabled={capturing}
                        className="mt-3 px-3 py-1.5 rounded-full border border-[#879596] dark:border-[#414d5c] text-xs font-semibold hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e]"
                      >
                        {capturing ? "Capturing..." : "Capture existing Hosted Zones"}
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredActions.map((act) => (
                    <tr
                      key={act.id}
                      className="border-b border-[#eaeded] dark:border-[#2a3644] hover:bg-[#f2f8fd]/60 dark:hover:bg-[#1c2632]"
                    >
                      <td className="p-2.5">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(act.id)}
                          onChange={() => toggleRow(act.id)}
                          aria-label={`Select ${act.operation}`}
                        />
                      </td>
                      <td className="p-2.5">
                        <p className="font-semibold text-[#0972d3] dark:text-[#539fe5]">{act.operation}</p>
                        <p className="text-[11px] text-[#545b64] dark:text-[#aab7b8] truncate max-w-[140px]">
                          {act.target}
                        </p>
                      </td>
                      <td className="p-2.5 text-[#545b64] dark:text-[#aab7b8]">{act.type}</td>
                      <td className="p-2.5 font-mono text-[11px]">{act.region}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Expandable Review Actions Selected / Code Preview Drawer Bottom */}
          <div className="border-t border-[#d5dbdb] dark:border-[#2a3644] bg-[#fafafa] dark:bg-[#121820] shrink-0">
            <button
              type="button"
              onClick={() => setReviewExpanded((prev) => !prev)}
              className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-bold"
            >
              <span className="flex items-center gap-2">
                <span>Review actions selected</span>
                <span className="px-2 py-0.5 rounded-full bg-[#eaeded] dark:bg-[#232f3e] text-[11px] font-semibold">
                  {selectedIds.length} actions
                </span>
              </span>
              {reviewExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
            </button>

            {reviewExpanded && generatedSnippet && (
              <div className="px-3.5 pb-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 bg-white dark:bg-[#0f141a] p-0.5 rounded border border-[#d5dbdb] dark:border-[#2a3644]">
                    {(
                      [
                        { id: "cli", label: "CLI" },
                        { id: "typescript", label: "SDK" },
                        { id: "cloudformation", label: "YAML" },
                      ] as { id: CodeFormat; label: string }[]
                    ).map((fmt) => (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => setFormat(fmt.id)}
                        className={`px-2 py-0.5 text-[11px] font-semibold rounded ${
                          format === fmt.id
                            ? "bg-[#0972d3] text-white"
                            : "text-[#545b64] dark:text-[#aab7b8]"
                        }`}
                      >
                        {fmt.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleCopy()}
                      aria-label="Copy code"
                      className="p-1 rounded border border-[#d5dbdb] dark:border-[#2a3644] bg-white dark:bg-[#0f141a]"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-[#037f0c]" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownload(format)}
                      aria-label="Download code"
                      className="p-1 rounded border border-[#d5dbdb] dark:border-[#2a3644] bg-white dark:bg-[#0f141a]"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <pre className="max-h-36 overflow-auto p-2.5 rounded bg-[#0f141a] text-[#e6edf3] font-mono text-[11px] leading-relaxed border border-[#2a3644]">
                  {generatedSnippet}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
