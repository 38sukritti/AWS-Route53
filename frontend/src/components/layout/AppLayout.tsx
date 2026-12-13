"use client";

import React, { useEffect, useState } from "react";
import { Keyboard, Terminal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuthContext } from "@/context/AuthContext";
import { TopNavbar } from "@/components/layout/TopNavbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { CloudShellDrawer } from "@/components/layout/CloudShellDrawer";
import { ShortcutsModal } from "@/components/common/ShortcutsModal";
import { LoadingState } from "@/components/common/Loading";

export function AppLayout({
  children,
  fullBleed = false,
}: {
  children: React.ReactNode;
  fullBleed?: boolean;
}) {
  const { isAuthenticated, isLoading } = useAuthContext();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [cloudShellOpen, setCloudShellOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f2f3f3] dark:bg-[#0b1016] flex items-center justify-center">
        <LoadingState label="Verifying AWS Route 53 Console session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#f2f3f3] dark:bg-[#0b1016] flex items-center justify-center">
        <LoadingState label="Redirecting to Sign in..." />
      </div>
    );
  }

  return (
    <div className="h-screen w-full flex flex-col overflow-hidden bg-[#f2f3f3] dark:bg-[#0b1016] text-[#16191f] dark:text-[#f2f3f3]">
      {/* Full-width Fixed Top Navbar matching AWS Console */}
      <div className="shrink-0 w-full z-40">
        <TopNavbar
          isSidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          onToggleCloudShell={() => setCloudShellOpen((prev) => !prev)}
          onOpenShortcuts={() => setShortcutsOpen(true)}
        />
      </div>

      {/* Middle Region: Static Left Sidebar + Independently Scrollable Main Workspace */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        <Sidebar
          isOpen={sidebarOpen}
          onCollapse={() => setSidebarOpen(false)}
          onCloseMobile={() => {
            if (typeof window !== "undefined" && window.innerWidth < 1024) {
              setSidebarOpen(false);
            }
          }}
        />

        <main className="flex-1 min-w-0 h-full overflow-y-auto">
          <div className={fullBleed ? "w-full pb-8" : "p-4 sm:p-6 max-w-[1440px] w-full mx-auto pb-10"}>
            {children}
          </div>
        </main>
      </div>

      {/* Full-width Fixed Bottom Console Footer Bar matching AWS Console */}
      <footer className="shrink-0 w-full bg-white dark:bg-[#161d26] border-t border-[#d5dbdb] dark:border-[#2a3644] px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#545b64] dark:text-[#aab7b8]">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setCloudShellOpen((prev) => !prev)}
            className="inline-flex items-center gap-1 font-medium text-[#16191f] dark:text-white hover:text-[#0972d3] dark:hover:text-[#539fe5]"
          >
            <Terminal className="h-3.5 w-3.5" />
            CloudShell
          </button>
          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            className="inline-flex items-center gap-1 hover:text-[#16191f] dark:hover:text-white"
          >
            <Keyboard className="h-3.5 w-3.5" />
            Shortcuts (?)
          </button>
        </div>
        <div className="flex items-center gap-4">
          <a
            href={`${process.env.NEXT_PUBLIC_API_URL || ""}/docs`}
            target="_blank"
            rel="noreferrer"
            className="text-[#0972d3] dark:text-[#539fe5] hover:underline"
          >
            API Docs
          </a>
          <span>Educational Route 53 Simulation — Not an official AWS service</span>
        </div>
      </footer>

      <CloudShellDrawer isOpen={cloudShellOpen} onClose={() => setCloudShellOpen(false)} />
      <ShortcutsModal isOpen={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </div>
  );
}
