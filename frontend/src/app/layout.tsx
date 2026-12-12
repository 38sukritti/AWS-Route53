import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";
import { ToastContainer } from "@/components/common/Toast";

export const metadata: Metadata = {
  title: {
    default: "Amazon Route 53 — DNS Management Console (Simulated)",
    template: "%s | Amazon Route 53 Console",
  },
  description:
    "Educational full-stack simulation of Amazon Route 53 DNS Management Console with Hosted Zones, all 9 DNS record types, BIND import/export, and FastAPI + SQLite persistence.",
  keywords: [
    "AWS Route 53",
    "DNS Management",
    "Hosted Zones",
    "DNS Records",
    "Cloudscape",
    "Next.js",
    "FastAPI",
  ],
  openGraph: {
    title: "Amazon Route 53 Console Clone",
    description:
      "Manage Public & Private Hosted Zones and A, AAAA, CNAME, TXT, MX, NS, PTR, SRV, and CAA records in an AWS-inspired DNS console.",
    type: "website",
  },
  icons: {
    icon: "/icon.svg",
  },
};

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var saved = localStorage.getItem('route53_theme');
    if (saved === 'dark' || (!saved && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased transition-colors duration-150">
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              {children}
              <ToastContainer />
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
