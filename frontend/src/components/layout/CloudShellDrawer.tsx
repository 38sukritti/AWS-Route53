"use client";

import React from "react";
import { CloudShellWorkspace } from "@/components/layout/CloudShellWorkspace";

interface CloudShellDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CloudShellDrawer({ isOpen, onClose }: CloudShellDrawerProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-40"
      role="region"
      aria-label="CloudShell Console Drawer"
    >
      <CloudShellWorkspace mode="drawer" onCloseDrawer={onClose} />
    </div>
  );
}
