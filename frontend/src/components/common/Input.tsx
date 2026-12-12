"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, helperText, error, className, id, ...props }, ref) => {
    const inputId = id || props.name;
    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-[13px] font-semibold text-[#16191f] dark:text-[#f2f3f3] mb-1"
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            "w-full h-9 sm:h-8 px-2.5 text-[13px] text-[#16191f] dark:text-[#f2f3f3] bg-white dark:bg-[#0f141a] border rounded-[4px] placeholder:text-[#687078] dark:placeholder:text-[#879596] focus:outline-none focus:ring-1 transition-colors",
            error
              ? "border-[#d91515] focus:border-[#d91515] focus:ring-[#d91515]"
              : "border-[#879596] dark:border-[#414d5c] focus:border-[#0972d3] dark:focus:border-[#539fe5] focus:ring-[#0972d3] dark:focus:ring-[#539fe5]",
            props.disabled && "bg-[#f2f3f3] dark:bg-[#1c2632] text-[#687078] cursor-not-allowed",
            className
          )}
          {...props}
        />
        {helperText && !error && (
          <p className="mt-1 text-xs text-[#545b64] dark:text-[#aab7b8]">{helperText}</p>
        )}
        {error && <p className="mt-1 text-xs font-medium text-[#d91515] dark:text-[#ff6b6b]">{error}</p>}
      </div>
    );
  }
);

Input.displayName = "Input";
