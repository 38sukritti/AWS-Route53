"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost" | "link";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[#0f141a] text-white border border-[#0f141a] hover:bg-[#232f3e] hover:border-[#232f3e] active:bg-[#16191f] dark:bg-[#0972d3] dark:border-[#0972d3] dark:hover:bg-[#0353a4] focus-visible:ring-2 focus-visible:ring-[#0972d3] focus-visible:ring-offset-1 dark:focus-visible:ring-offset-[#161d26]",
  secondary:
    "bg-white dark:bg-[#1c2632] text-[#16191f] dark:text-[#f2f3f3] border border-[#545b64] dark:border-[#414d5c] hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e] hover:border-[#16191f] dark:hover:border-[#687078] active:bg-[#eaeded] focus-visible:ring-2 focus-visible:ring-[#0972d3]",
  danger:
    "bg-[#d91515] text-white border border-[#d91515] hover:bg-[#b51212] hover:border-[#b51212] focus-visible:ring-2 focus-visible:ring-[#d91515]",
  ghost:
    "bg-transparent text-[#545b64] dark:text-[#aab7b8] border border-transparent hover:bg-[#eaeded] dark:hover:bg-[#232f3e] hover:text-[#16191f] dark:hover:text-white",
  link: "bg-transparent text-[#0972d3] dark:text-[#539fe5] border border-transparent hover:underline px-1",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-7 px-2.5 text-xs",
  md: "h-8 sm:h-8 min-h-[32px] px-3.5 text-[13px]",
  lg: "h-9 px-4 text-sm",
};

export function Button({
  variant = "secondary",
  size = "md",
  isLoading = false,
  leftIcon,
  children,
  className,
  disabled,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-[4px] font-semibold transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap",
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {isLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : leftIcon}
      {children}
    </button>
  );
}
