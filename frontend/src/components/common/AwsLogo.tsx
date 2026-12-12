import React from "react";

interface AwsLogoProps {
  theme?: "light" | "dark";
  className?: string;
}

export function AwsLogo({ theme = "dark", className = "" }: AwsLogoProps) {
  const textColor = theme === "light" ? "#FFFFFF" : "#16191F";
  return (
    <svg
      viewBox="0 0 64 38"
      aria-label="AWS logo"
      className={`h-7 w-auto shrink-0 ${className}`}
      role="img"
    >
      <text
        x="3"
        y="21"
        fill={textColor}
        fontFamily="Arial, Helvetica, sans-serif"
        fontWeight="800"
        fontSize="22"
        letterSpacing="-0.8"
      >
        aws
      </text>
      {/* Signature AWS Smile Arrow */}
      <path
        d="M5 27.5 C19 35.5, 41 35.5, 55 27"
        fill="none"
        stroke="#FF9900"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M49.5 24.5 L57 26.5 L53.5 32.5"
        fill="none"
        stroke="#FF9900"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
