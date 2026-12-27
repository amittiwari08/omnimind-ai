import type { ButtonHTMLAttributes, ReactNode } from "react";

const BUTTON = {
  primary: "bg-violet-500 text-white hover:bg-violet-400",
  secondary:
    "border border-white/10 bg-white/[0.04] text-slate-200 hover:bg-white/[0.08]",
  danger:
    "border border-red-400/20 bg-red-400/10 text-red-200 hover:bg-red-400/20",
};

export function Button({
  variant = "secondary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof BUTTON;
}) {
  return (
    <button
      type="button"
      className={`rounded-lg px-4 py-2 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400 disabled:cursor-not-allowed disabled:opacity-40 ${BUTTON[variant]} ${className}`}
      {...props}
    />
  );
}

const TONES: Record<string, string> = {
  completed: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
  passed: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
  running: "border-cyan-400/20 bg-cyan-400/10 text-cyan-200",
  failed: "border-red-400/20 bg-red-400/10 text-red-300",
  error: "border-red-400/20 bg-red-400/10 text-red-300",
  rejected: "border-amber-400/20 bg-amber-400/10 text-amber-300",
  cancelled: "border-amber-400/20 bg-amber-400/10 text-amber-300",
};

export function Badge({ children }: { children: string }) {
  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs ${
        TONES[children] ?? "border-white/10 bg-white/[0.03] text-slate-300"
      }`}
    >
      {children === "running" && (
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-300 motion-reduce:animate-none" />
      )}
      {children}
    </span>
  );
}

export function Notice({
  kind = "error",
  children,
}: {
  kind?: "error" | "info";
  children: ReactNode;
}) {
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className={`break-words rounded-xl border p-4 text-sm leading-6 ${
        kind === "error"
          ? "border-red-400/20 bg-red-400/[0.06] text-red-200"
          : "border-white/10 bg-white/[0.025] text-slate-400"
      }`}
    >
      {children}
    </div>
  );
}

export function Card({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`rounded-xl border border-white/10 bg-white/[0.025] p-4 sm:p-5 ${className}`}
    >
      {children}
    </div>
  );
}
