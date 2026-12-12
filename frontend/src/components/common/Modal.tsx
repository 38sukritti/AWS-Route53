"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = "max-w-xl",
}: ModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        className={`w-full ${maxWidthClass} bg-white dark:bg-[#161d26] text-[#16191f] dark:text-[#f2f3f3] border border-[#879596] dark:border-[#414d5c] rounded-[4px] shadow-xl overflow-hidden`}
      >
        <div className="flex items-start justify-between px-4 sm:px-5 py-3.5 bg-[#fafafa] dark:bg-[#1c2632] border-b border-[#d5dbdb] dark:border-[#2a3644]">
          <div className="min-w-0 pr-2">
            <h2 id="modal-title" className="text-base font-bold text-[#16191f] dark:text-white truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-[#545b64] dark:text-[#aab7b8] mt-0.5 truncate">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-[#545b64] dark:text-[#aab7b8] hover:text-[#16191f] dark:hover:text-white hover:bg-[#eaeded] dark:hover:bg-[#232f3e] rounded-[4px] shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="px-4 sm:px-5 py-4 max-h-[82vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
