"use client";

import React from "react";
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from "lucide-react";
import { ToastVariant, useToast } from "@/context/ToastContext";

const variantStyles: Record<
  ToastVariant,
  { container: string; icon: React.ReactNode }
> = {
  success: {
    container: "bg-[#037f0c] text-white border-[#025e09]",
    icon: <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />,
  },
  error: {
    container: "bg-[#d91515] text-white border-[#a80f0f]",
    icon: <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />,
  },
  warning: {
    container: "bg-[#8d6605] text-white border-[#6b4d03]",
    icon: <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />,
  },
  info: {
    container: "bg-[#0972d3] text-white border-[#065299]",
    icon: <Info className="h-4 w-4 shrink-0 mt-0.5" />,
  },
};

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed top-14 right-4 z-[60] flex flex-col gap-2 w-full max-w-md pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const style = variantStyles[toast.variant];
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start justify-between gap-3 px-4 py-2.5 rounded-[2px] border shadow-md text-[13px] ${style.container}`}
          >
            <div className="flex items-start gap-2.5">
              {style.icon}
              <div>
                <p className="font-semibold leading-tight">{toast.title}</p>
                {toast.message && (
                  <p className="text-xs opacity-95 mt-0.5 leading-snug">{toast.message}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="p-0.5 opacity-80 hover:opacity-100 rounded-[2px]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
