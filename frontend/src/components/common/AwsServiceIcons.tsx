import React from "react";

interface IconProps {
  className?: string;
}

/**
 * Clean thin-stroke architectural SVG icons inspired by AWS Architecture Icons.
 * Uses currentColor for primary lines and subtle AWS amber/blue technical accents.
 */
export function DnsZoneIcon({ className = "h-7 w-7" }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="11" stroke="currentColor" strokeWidth="1.5" />
      <ellipse cx="16" cy="16" rx="5" ry="11" stroke="currentColor" strokeWidth="1.3" />
      <path d="M5.5 16h21" stroke="currentColor" strokeWidth="1.3" />
      <path d="M7.5 10.5h17M7.5 21.5h17" stroke="currentColor" strokeWidth="1.1" strokeOpacity="0.65" />
      <circle cx="24.5" cy="7.5" r="2.5" fill="#ec7211" />
    </svg>
  );
}

export function DnsRecordsIcon({ className = "h-7 w-7" }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <rect x="5" y="5" width="22" height="6" rx="1" stroke="currentColor" strokeWidth="1.5" />
      <rect x="5" y="13" width="22" height="6" rx="1" stroke="currentColor" strokeWidth="1.5" />
      <rect x="5" y="21" width="22" height="6" rx="1" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8.5 8h4M8.5 16h7M8.5 24h5" stroke="#ec7211" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="23" cy="8" r="1" fill="currentColor" />
      <circle cx="23" cy="16" r="1" fill="currentColor" />
      <circle cx="23" cy="24" r="1" fill="currentColor" />
    </svg>
  );
}

export function ZoneTransferIcon({ className = "h-7 w-7" }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path d="M8 5h11l5 5v17H8V5z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M19 5v5h5" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M12 16h8M16 13l4 3-4 3" stroke="#ec7211" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 22h6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function TrafficRoutingIcon({ className = "h-7 w-7" }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <circle cx="7" cy="16" r="2.5" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="25" cy="8" r="2.5" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="25" cy="16" r="2.5" stroke="#ec7211" strokeWidth="1.6" />
      <circle cx="25" cy="24" r="2.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M9.5 16H22.5" stroke="#ec7211" strokeWidth="1.5" />
      <path d="M9.5 15L22.5 8.5M9.5 17L22.5 23.5" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

export function AccessShieldIcon({ className = "h-7 w-7" }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path
        d="M16 4L26 8v7c0 6.2-4.2 10.8-10 13-5.8-2.2-10-6.8-10-13V8l10-4z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <rect x="12.5" y="14.5" width="7" height="5.5" rx="1" stroke="#ec7211" strokeWidth="1.5" />
      <path d="M14 14.5v-2a2 2 0 114 0v2" stroke="#ec7211" strokeWidth="1.5" />
    </svg>
  );
}

export function PersistentStoreIcon({ className = "h-7 w-7" }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <ellipse cx="16" cy="8.5" rx="9" ry="3.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M7 8.5v15c0 1.9 4 3.5 9 3.5s9-1.6 9-3.5v-15" stroke="currentColor" strokeWidth="1.5" />
      <path d="M7 16c0 1.9 4 3.5 9 3.5s9-1.6 9-3.5" stroke="#ec7211" strokeWidth="1.5" />
    </svg>
  );
}

export function ResolutionStepIcon({ step, className = "h-6 w-6" }: { step: 1 | 2 | 3 | 4; className?: string }) {
  if (step === 1) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <rect x="3" y="4" width="18" height="13" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 20h8M12 17v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M7 10.5h6" stroke="#ec7211" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (step === 2) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.5" />
        <path d="M4.5 12h15M12 4a11 11 0 010 16M12 4a11 11 0 000 16" stroke="currentColor" strokeWidth="1.3" />
      </svg>
    );
  }
  if (step === 3) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M4 6h16M4 12h16M4 18h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="18" cy="18" r="2.5" stroke="#ec7211" strokeWidth="1.5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="4" width="16" height="6" rx="1" stroke="currentColor" strokeWidth="1.5" />
      <rect x="4" y="14" width="16" height="6" rx="1" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 7h4M8 17h6" stroke="#ec7211" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
