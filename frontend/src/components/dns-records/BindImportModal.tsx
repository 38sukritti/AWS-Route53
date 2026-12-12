"use client";

import React, { useState } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, FileUp, Upload } from "lucide-react";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/common/Button";
import { ApiError } from "@/services/api";
import { dnsRecordsService } from "@/services/dns-records.service";
import { BindImportPreviewResponse } from "@/types/dns-record";

interface BindImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  zoneId: string;
  zoneDomain: string;
  onImported: (summary: string) => Promise<void>;
}

export function BindImportModal({
  isOpen,
  onClose,
  zoneId,
  zoneDomain,
  onImported,
}: BindImportModalProps) {
  const [content, setContent] = useState("");
  const [preview, setPreview] = useState<BindImportPreviewResponse | null>(null);
  const [conflictMode, setConflictMode] = useState<"skip" | "overwrite">("skip");
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isCommitting, setIsCommitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resetState = () => {
    setContent("");
    setPreview(null);
    setConflictMode("skip");
    setError(null);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 500000) {
      setError("Zone file exceeds 500 KB maximum size");
      return;
    }
    const text = await file.text();
    setContent(text);
    setPreview(null);
    setError(null);
  };

  const loadSample = () => {
    setContent(
      `$ORIGIN ${zoneDomain}.\n$TTL 300\napp     IN  A     203.0.113.15\nipv6    IN  AAAA  2001:db8::42\nblog    IN  CNAME ${zoneDomain}.\n@       IN  TXT   "v=spf1 include:amazonses.com ~all"\n`
    );
    setPreview(null);
    setError(null);
  };

  const handlePreview = async () => {
    if (!content.trim()) {
      setError("Paste BIND zone file contents or upload a .zone file first");
      return;
    }
    setIsPreviewing(true);
    setError(null);
    try {
      const res = await dnsRecordsService.previewBindImport(zoneId, content);
      setPreview(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to parse BIND zone file");
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleCommit = async () => {
    if (!preview || preview.valid_records.length === 0) return;
    setIsCommitting(true);
    setError(null);
    try {
      const res = await dnsRecordsService.commitBindImport(zoneId, content, conflictMode);
      const summary = `Created ${res.created_count}, updated ${res.updated_count}, skipped ${res.skipped_count}`;
      await onImported(summary);
      handleClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Import commit failed");
    } finally {
      setIsCommitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Import BIND zone file"
      subtitle={`Hosted zone: ${zoneDomain} (${zoneId})`}
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-4 text-xs">
        {error && (
          <div className="p-3 bg-[#fdf3f1] dark:bg-[#2a1212] border border-[#d91515]/40 text-[#d91515] dark:text-[#ff6b6b] rounded-[4px] flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#fafafa] dark:bg-[#1c2632] border border-[#879596] dark:border-[#414d5c] rounded-[4px] cursor-pointer hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e] font-semibold">
            <Upload className="h-3.5 w-3.5 text-[#0972d3] dark:text-[#539fe5]" />
            <span>Upload .zone / .txt file</span>
            <input
              type="file"
              accept=".zone,.txt,.db,text/plain"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
          <button
            type="button"
            onClick={loadSample}
            className="text-[#0972d3] dark:text-[#539fe5] hover:underline font-medium"
          >
            Insert sample BIND snippet
          </button>
        </div>

        <div>
          <label htmlFor="bind-content" className="block font-semibold mb-1">
            BIND zone file contents
          </label>
          <textarea
            id="bind-content"
            rows={7}
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              setPreview(null);
            }}
            placeholder={`$ORIGIN ${zoneDomain}.\n$TTL 300\nwww IN A 192.0.2.10`}
            className="w-full p-2.5 font-mono text-xs bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px] focus:outline-none focus:border-[#0972d3]"
          />
        </div>

        {!preview ? (
          <div className="flex justify-end gap-2 pt-2 border-t border-[#eaeded] dark:border-[#2a3644]">
            <Button variant="secondary" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handlePreview}
              isLoading={isPreviewing}
              leftIcon={<FileUp className="h-3.5 w-3.5" />}
            >
              Preview &amp; validate
            </Button>
          </div>
        ) : (
          <div className="space-y-3 pt-2 border-t border-[#eaeded] dark:border-[#2a3644]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] bg-[#f2f8f0] dark:bg-[#102517] text-[#037f0c] dark:text-[#4ade80] font-semibold">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {preview.valid_records.length} valid record set(s)
              </span>
              {preview.conflict_count > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] bg-[#fffaf0] dark:bg-[#2a2110] text-[#8d6605] dark:text-[#ffbd4a] font-semibold">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {preview.conflict_count} conflict(s) with existing records
                </span>
              )}
              {preview.errors.length > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] bg-[#fdf3f1] dark:bg-[#2a1212] text-[#d91515] dark:text-[#ff6b6b] font-semibold">
                  <AlertCircle className="h-3.5 w-3.5" />
                  {preview.errors.length} invalid line(s)
                </span>
              )}
            </div>

            {preview.errors.length > 0 && (
              <div className="p-3 bg-[#fdf3f1] dark:bg-[#2a1212] border border-[#d91515]/30 rounded-[4px] space-y-1 max-h-28 overflow-y-auto">
                <p className="font-bold text-[#d91515] dark:text-[#ff6b6b]">
                  Validation errors (these lines will not be imported):
                </p>
                {preview.errors.map((err, i) => (
                  <p key={i} className="font-mono text-[11px]">
                    Line {err.line}: {err.message}
                  </p>
                ))}
              </div>
            )}

            {preview.warnings.length > 0 && (
              <div className="p-2.5 bg-[#fffaf0] dark:bg-[#2a2110] border border-[#8d6605]/30 rounded-[4px] space-y-0.5 text-[11px] text-[#8d6605] dark:text-[#ffbd4a]">
                {preview.warnings.map((w, i) => (
                  <p key={i}>
                    Line {w.line}: {w.message}
                  </p>
                ))}
              </div>
            )}

            {preview.valid_records.length > 0 && (
              <div className="max-h-48 overflow-y-auto border border-[#d5dbdb] dark:border-[#2a3644] rounded-[4px]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-[#fafafa] dark:bg-[#1c2632] border-b border-[#d5dbdb] dark:border-[#2a3644]">
                    <tr>
                      <th className="px-3 py-1.5 font-bold">Record name</th>
                      <th className="px-3 py-1.5 font-bold">Type</th>
                      <th className="px-3 py-1.5 font-bold">TTL</th>
                      <th className="px-3 py-1.5 font-bold">Values</th>
                      <th className="px-3 py-1.5 font-bold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eaeded] dark:divide-[#2a3644]">
                    {preview.valid_records.map((rec, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-1.5 font-mono">{rec.record_name}</td>
                        <td className="px-3 py-1.5 font-mono font-bold">{rec.record_type}</td>
                        <td className="px-3 py-1.5 font-mono">{rec.ttl}</td>
                        <td className="px-3 py-1.5 font-mono break-all">
                          {rec.display_values.join(", ")}
                        </td>
                        <td className="px-3 py-1.5">
                          {rec.conflict ? (
                            <span className="text-[#8d6605] dark:text-[#ffbd4a] font-semibold">
                              Conflict
                            </span>
                          ) : (
                            <span className="text-[#037f0c] dark:text-[#4ade80] font-semibold">
                              New
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {preview.conflict_count > 0 && (
              <div className="p-3 bg-[#fafafa] dark:bg-[#1c2632] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[4px] space-y-1.5">
                <p className="font-bold">Conflict resolution for existing records:</p>
                <div className="flex flex-wrap gap-4">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="conflictMode"
                      checked={conflictMode === "skip"}
                      onChange={() => setConflictMode("skip")}
                      className="accent-[#0972d3]"
                    />
                    <span>Skip existing records (recommended)</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer text-[#d91515] dark:text-[#ff6b6b] font-medium">
                    <input
                      type="radio"
                      name="conflictMode"
                      checked={conflictMode === "overwrite"}
                      onChange={() => setConflictMode("overwrite")}
                      className="accent-[#d91515]"
                    />
                    <span>Overwrite existing matching records</span>
                  </label>
                </div>
              </div>
            )}

            <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-[#eaeded] dark:border-[#2a3644]">
              <Button variant="secondary" onClick={() => setPreview(null)}>
                Edit BIND text
              </Button>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={handleClose} disabled={isCommitting}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={handleCommit}
                  isLoading={isCommitting}
                  disabled={preview.valid_records.length === 0}
                >
                  Commit import ({preview.valid_records.length})
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
