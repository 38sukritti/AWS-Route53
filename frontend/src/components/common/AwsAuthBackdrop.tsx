import React from "react";

interface AwsAuthBackdropProps {
  variant?: "signin" | "signup";
}

export function AwsAuthBackdrop({ variant = "signin" }: AwsAuthBackdropProps) {
  const strokeColor =
    variant === "signup" ? "rgba(116, 128, 224, 0.28)" : "rgba(218, 200, 185, 0.35)";
  const fillLight =
    variant === "signup" ? "rgba(224, 230, 255, 0.22)" : "rgba(246, 236, 226, 0.38)";
  const fillMid =
    variant === "signup" ? "rgba(196, 206, 252, 0.18)" : "rgba(237, 224, 212, 0.32)";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
    >
      {/* Left isometric cube cluster */}
      <svg
        className="absolute -bottom-12 -left-16 w-[380px] h-[340px] sm:w-[480px] sm:h-[400px]"
        viewBox="0 0 480 400"
        fill="none"
      >
        <g stroke={strokeColor} strokeWidth="1.4" strokeLinejoin="round">
          {/* Cube 1 */}
          <polygon points="100,120 180,75 260,120 180,165" fill={fillLight} />
          <polygon points="100,120 180,165 180,255 100,210" fill={fillMid} />
          <polygon points="180,165 260,120 260,210 180,255" fill="none" />
          {/* Cube 2 */}
          <polygon points="-20,190 60,145 140,190 60,235" fill={fillLight} />
          <polygon points="-20,190 60,235 60,325 -20,280" fill="none" />
          <polygon points="60,235 140,190 140,280 60,325" fill={fillMid} />
          {/* Cube 3 */}
          <polygon points="160,240 240,195 320,240 240,285" fill={fillLight} />
          <polygon points="160,240 240,285 240,375 160,330" fill={fillMid} />
          <polygon points="240,285 320,240 320,330 240,375" fill="none" />
        </g>
      </svg>

      {/* Right isometric cube cluster */}
      <svg
        className="absolute -bottom-10 -right-14 w-[380px] h-[340px] sm:w-[500px] sm:h-[420px]"
        viewBox="0 0 500 420"
        fill="none"
      >
        <g stroke={strokeColor} strokeWidth="1.4" strokeLinejoin="round">
          <polygon points="260,110 340,65 420,110 340,155" fill={fillLight} />
          <polygon points="260,110 340,155 340,245 260,200" fill="none" />
          <polygon points="340,155 420,110 420,200 340,245" fill={fillMid} />

          <polygon points="140,200 220,155 300,200 220,245" fill={fillLight} />
          <polygon points="140,200 220,245 220,335 140,290" fill={fillMid} />
          <polygon points="220,245 300,200 300,290 220,335" fill="none" />

          <polygon points="310,220 390,175 470,220 390,265" fill={fillLight} />
          <polygon points="310,220 390,265 390,355 310,310" fill="none" />
          <polygon points="390,265 470,220 470,310 390,355" fill={fillMid} />
        </g>
      </svg>
    </div>
  );
}

export function AwsSignupGraphic() {
  return (
    <svg
      viewBox="0 0 280 180"
      aria-hidden="true"
      className="w-full max-w-[260px] h-auto mt-6 select-none"
      fill="none"
    >
      {/* Subtle cube pedestal */}
      <g stroke="#9ba7e3" strokeWidth="1.5" strokeLinejoin="round">
        <polygon points="85,120 140,88 195,120 140,152" fill="#f5f7ff" />
        <polygon points="85,120 140,152 140,180 85,148" fill="#eef2ff" />
        <polygon points="140,152 195,120 195,148 140,180" fill="#ffffff" />
      </g>
      {/* Geometric launch module matching AWS sign-up line-art style */}
      <g transform="translate(150, 26) rotate(42)">
        <path
          d="M28 0 C40 16 44 36 40 58 L16 58 C12 36 16 16 28 0 Z"
          fill="#ffffff"
          stroke="#16191f"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <rect
          x="21"
          y="22"
          width="14"
          height="16"
          rx="3"
          fill="#eef3ff"
          stroke="#16191f"
          strokeWidth="1.8"
        />
        <path
          d="M16 44 L4 56 L16 56 Z"
          fill="#ffffff"
          stroke="#16191f"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M40 44 L52 56 L40 56 Z"
          fill="#ffffff"
          stroke="#16191f"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <line x1="21" y1="66" x2="21" y2="84" stroke="#7c8ee6" strokeWidth="2" strokeLinecap="round" />
        <line x1="28" y1="68" x2="28" y2="92" stroke="#ff9900" strokeWidth="2" strokeLinecap="round" />
        <line x1="35" y1="66" x2="35" y2="84" stroke="#7c8ee6" strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  );
}
