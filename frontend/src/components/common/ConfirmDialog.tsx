"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/common/Button";

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: string;
  targetName?: string;
  confirmLabel?: string;
  isLoading?: boolean;
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  targetName,
  confirmLabel = "Delete",
  isLoading = false,
}: ConfirmDialogProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidthClass="max-w-md">
      <div className="space-y-4">
        <div className="flex items-start gap-3 p-3 bg-[#fdf3f1] dark:bg-[#2a1212] border border-[#d91515]/30 dark:border-[#d91515]/50 rounded-[4px]">
          <AlertTriangle className="h-5 w-5 text-[#d91515] dark:text-[#ff6b6b] shrink-0 mt-0.5" />
          <div className="text-[13px] text-[#16191f] dark:text-[#f2f3f3] space-y-1 min-w-0">
            <p>{description}</p>
            {targetName && (
              <p className="font-mono text-xs font-semibold bg-white dark:bg-[#0f141a] px-2 py-1 border border-[#d5dbdb] dark:border-[#414d5c] rounded-[2px] inline-block mt-1 break-all">
                {targetName}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#eaeded] dark:border-[#2a3644]">
          <Button variant="secondary" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm} isLoading={isLoading}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
