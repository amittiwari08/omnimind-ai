"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { getHealth } from "@/lib/api";

const LINKS = [
  { href: "/", label: "Tasks" },
  { href: "/models", label: "Models" },
];

function NavLinks() {
  const pathname = usePathname();

  return LINKS.map(({ href, label }) => {
    const active =
      href === "/"
        ? pathname === "/" || pathname.startsWith("/tasks")
        : pathname.startsWith(href);

    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        className={`rounded-lg px-3 py-2.5 text-sm transition ${
          active
            ? "bg-white/[0.07] text-white"
            : "text-slate-400 hover:bg-white/[0.04] hover:text-white"
        }`}
      >
        {label}
      </Link>
    );
  });
}

const STATES = {
  checking: { dot: "bg-slate-500", text: "Checking the API" },
  ready: { dot: "bg-emerald-400", text: "API and AI ready" },
  noKey: { dot: "bg-amber-400", text: "No Groq key: template plans only" },
  offline: { dot: "bg-red-400", text: "API not reachable" },
};

function ApiStatus() {
  const [state, setState] = useState<keyof typeof STATES>("checking");

  useEffect(() => {
    let active = true;

    getHealth().then(
      (health) => active && setState(health.aiConfigured ? "ready" : "noKey"),
      () => active && setState("offline"),
    );

    return () => {
      active = false;
    };
  }, []);

  return (
    <p className="flex items-center gap-2 text-xs text-slate-400">
      <span className={`h-2 w-2 shrink-0 rounded-full ${STATES[state].dot}`} />
      {STATES[state].text}
    </p>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen md:flex">
      <aside className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-white/10 bg-[#0d1017] px-5 py-4 md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:flex-col md:flex-nowrap md:items-stretch md:border-b-0 md:border-r md:p-5">
        <Link href="/" className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-lg font-bold text-violet-300 ring-1 ring-violet-400/30">
            O
          </span>
          <span className="text-lg font-semibold tracking-tight">OmniMind</span>
        </Link>

        <nav className="flex gap-1 md:mt-8 md:flex-col">
          <Suspense>
            <NavLinks />
          </Suspense>
        </nav>

        <div className="md:mt-auto">
          <ApiStatus />
        </div>
      </aside>

      <main className="mx-auto w-full min-w-0 max-w-5xl px-5 py-8 sm:px-8 sm:py-12">
        {children}
      </main>
    </div>
  );
}
