"use client";

import React, { useEffect, useState } from "react";
import { Code2, Keyboard, MessageSquare, Terminal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuthContext } from "@/context/AuthContext";
import { TopNavbar } from "@/components/layout/TopNavbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { CloudShellDrawer } from "@/components/layout/CloudShellDrawer";
import { ConsoleToCodeDrawer } from "@/components/layout/ConsoleToCodeDrawer";
import { ShortcutsModal } from "@/components/common/ShortcutsModal";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/common/Button";
import { LoadingState } from "@/components/common/Loading";
import { useToast } from "@/context/ToastContext";

export function AppLayout({
  children,
  fullBleed = false,
}: {
  children: React.ReactNode;
  fullBleed?: boolean;
}) {
  const { isAuthenticated, isLoading } = useAuthContext();
  const { showToast } = useToast();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [cloudShellOpen, setCloudShellOpen] = useState(false);
  const [consoleToCodeOpen, setConsoleToCodeOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [footerModal, setFooterModal] = useState<
    null | "toolkit" | "feedback" | "privacy" | "terms" | "cookies"
  >(null);
  const [feedbackText, setFeedbackText] = useState("");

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
          isConsoleToCodeOpen={consoleToCodeOpen}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          onToggleCloudShell={() => setCloudShellOpen((prev) => !prev)}
          onToggleConsoleToCode={() => setConsoleToCodeOpen((prev) => !prev)}
          onOpenShortcuts={() => setShortcutsOpen(true)}
        />
      </div>

      {/* Middle Region: Static Left Sidebar + Independently Scrollable Main Workspace + Console-to-Code Drawer */}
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

        <main className="flex-1 min-w-0 h-full overflow-y-auto flex flex-col">
          <div className={fullBleed ? "w-full min-h-full flex-1 flex flex-col pb-8" : "p-4 sm:p-6 w-full min-h-full flex-1 flex flex-col pb-6"}>
            {children}
          </div>
        </main>

        <ConsoleToCodeDrawer
          isOpen={consoleToCodeOpen}
          onClose={() => setConsoleToCodeOpen(false)}
        />
      </div>

      {/* Full-width Fixed Bottom Console Footer Bar matching AWS Console */}
      <footer className="shrink-0 w-full bg-white dark:bg-[#161d26] border-t border-[#d5dbdb] dark:border-[#2a3644] px-3 sm:px-5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#545b64] dark:text-[#aab7b8]">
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
            onClick={() => setFooterModal("toolkit")}
            className="hidden sm:inline-flex items-center gap-1 hover:text-[#16191f] dark:hover:text-white"
          >
            <Code2 className="h-3.5 w-3.5" />
            Agent Toolkit for AWS
          </button>
          <button
            type="button"
            onClick={() => setFooterModal("feedback")}
            className="inline-flex items-center gap-1 hover:text-[#16191f] dark:hover:text-white"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Feedback
          </button>
          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            className="hidden md:inline-flex items-center gap-1 hover:text-[#16191f] dark:hover:text-white"
          >
            <Keyboard className="h-3.5 w-3.5" />
            Shortcuts (?)
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-3.5">
          <a
            href={`${process.env.NEXT_PUBLIC_API_URL || ""}/docs`}
            target="_blank"
            rel="noreferrer"
            className="text-[#0972d3] dark:text-[#539fe5] hover:underline"
          >
            API Docs
          </a>
          <span className="hidden lg:inline font-medium text-[#16191f] dark:text-[#d5dbdb]">
            © 2026, Amazon Web Services, Inc. or its affiliates.
          </span>
          <button
            type="button"
            onClick={() => setFooterModal("privacy")}
            className="hover:text-[#16191f] dark:hover:text-white"
          >
            Privacy
          </button>
          <button
            type="button"
            onClick={() => setFooterModal("terms")}
            className="hover:text-[#16191f] dark:hover:text-white"
          >
            Terms
          </button>
          <button
            type="button"
            onClick={() => setFooterModal("cookies")}
            className="hover:text-[#16191f] dark:hover:text-white"
          >
            Cookie preferences
          </button>
        </div>
      </footer>

      <CloudShellDrawer isOpen={cloudShellOpen} onClose={() => setCloudShellOpen(false)} />
      <ShortcutsModal isOpen={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      <Modal
        isOpen={footerModal !== null}
        onClose={() => setFooterModal(null)}
        title={
          footerModal === "toolkit"
            ? "Agent Toolkit & Console-to-Code"
            : footerModal === "feedback"
            ? "Console Feedback"
            : footerModal === "privacy"
            ? "Privacy"
            : footerModal === "terms"
            ? "Terms of Use"
            : "Cookie Preferences"
        }
        maxWidthClass="max-w-md"
      >
        {footerModal === "feedback" ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              showToast({
                title: "Feedback recorded",
                message: "Thank you for helping improve the Route 53 Console experience.",
                variant: "success",
              });
              setFeedbackText("");
              setFooterModal(null);
            }}
            className="space-y-3"
          >
            <p className="text-xs text-[#545b64] dark:text-[#aab7b8]">
              Share comments about Hosted Zones, DNS record validation, or CloudShell ergonomics.
            </p>
            <textarea
              rows={3}
              required
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder="Describe your console experience..."
              className="w-full p-2.5 text-xs rounded-[4px] border border-[#879596] dark:border-[#414d5c] bg-white dark:bg-[#0f141a]"
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setFooterModal(null)}>
                Cancel
              </Button>
              <Button type="submit">Submit</Button>
            </div>
          </form>
        ) : (
          <div className="space-y-3 text-xs text-[#545b64] dark:text-[#aab7b8] leading-relaxed">
            {footerModal === "toolkit" && (
              <>
                <p>
                  Use <strong>Console-to-Code</strong> (top-right drawer icon) or <strong>CloudShell</strong> (`&gt;_`) to inspect live Route 53 CLI queries and generate TypeScript SDK or CloudFormation snippets from your Hosted Zones.
                </p>
                <div className="flex gap-2 pt-1">
                  <Button
                    size="sm"
                    onClick={() => {
                      setFooterModal(null);
                      setConsoleToCodeOpen(true);
                    }}
                  >
                    Open Console-to-Code
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setFooterModal(null);
                      setCloudShellOpen(true);
                    }}
                  >
                    Open CloudShell
                  </Button>
                </div>
              </>
            )}
            {footerModal === "privacy" && (
              <p>
                Authentication sessions use HTTP-only JWT cookies with database token revocation. Every user&apos;s Hosted Zones, Registered Domains, and DNS Records are strictly isolated in SQLite.
              </p>
            )}
            {footerModal === "terms" && (
              <p>
                This Route 53 Management Console handles full Hosted Zone, Domain, and DNS Record lifecycle persistence without external registrar charges or public DNS propagation.
              </p>
            )}
            {footerModal === "cookies" && (
              <p>
                Essential cookies store your active authentication token (`route53_session`). Theme and CloudShell font preferences are saved in browser storage.
              </p>
            )}
            {footerModal !== "toolkit" && (
              <div className="flex justify-end pt-1">
                <Button onClick={() => setFooterModal(null)}>Close</Button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
