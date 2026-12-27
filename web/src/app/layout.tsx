import type { Metadata } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import { AppShell } from "@/components/app-shell";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "OmniMind AI", template: "%s · OmniMind AI" },
  description: "Plan a goal, run it step by step and check every result.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#090b10] font-sans text-slate-100">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
