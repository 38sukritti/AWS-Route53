"use client";

import React from "react";
import { Keyboard } from "lucide-react";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/common/Button";

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SHORTCUTS = [
  { keys: "Alt + S", desc: "Focus global hosted zone search" },
  { keys: "Alt + C", desc: "Toggle simulated AWS CloudShell drawer" },
  { keys: "Alt + T", desc: "Toggle light / dark theme" },
  { keys: "Alt + K / ?", desc: "Open keyboard shortcuts reference" },
  { keys: "Esc", desc: "Close open dialogs, menus, or drawers" },
];

export function ShortcutsModal({ isOpen, onClose }: ShortcutsModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Keyboard shortcuts"
      subtitle="Navigate the Route 53 console faster"
      maxWidthClass="max-w-md"
    >
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs text-[#545b64] dark:text-[#aab7b8]">
          <Keyboard className="h-4 w-4 text-[#0972d3] dark:text-[#539fe5]" />
          <span>Shortcuts work anywhere outside text input fields.</span>
        </div>

        <ul className="divide-y divide-[#eaeded] dark:divide-[#2a3644] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[4px]">
          {SHORTCUTS.map((item) => (
            <li
              key={item.keys}
              className="flex items-center justify-between px-3 py-2.5 text-xs bg-white dark:bg-[#0f141a]"
            >
              <span>{item.desc}</span>
              <kbd className="px-2 py-0.5 font-mono text-[11px] font-semibold bg-[#f2f3f3] dark:bg-[#1c2632] border border-[#d5dbdb] dark:border-[#414d5c] rounded-[4px]">
                {item.keys}
              </kbd>
            </li>
          ))}
        </ul>

        <div className="flex justify-end pt-2">
          <Button variant="primary" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </Modal>
  );
}
