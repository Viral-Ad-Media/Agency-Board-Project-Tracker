import type { Metadata, Viewport } from "next";
import { DM_Sans, Syne } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-syne",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Agency Board — Studio Operations, Projects & Spend",
    template: "%s | Agency Board",
  },
  description:
    "Run client tasks, scoped project budgets, and agency tool subscriptions from one isolated multi-tenant workspace.",
  openGraph: {
    title: "Agency Board — Studio Operations, Projects & Spend",
    description:
      "Kanban workflows, client project budgets, and SaaS spend tracking built for modern agencies.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b0c10",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en" className={`${syne.variable} ${dmSans.variable}`}>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
