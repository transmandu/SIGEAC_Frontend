"use client";

import type { BasicDataEmployeeSource } from "@/components/forms/general/basicDataSchema";
import { cn } from "@/lib/utils";

export type LinkStatus =
  | "active"
  | "used"
  | "expired"
  | "revoked"
  | "not_found";
export type SessionMatch = "none" | "self" | "other";

export interface PublicLinkInfo {
  status: LinkStatus;
  session_match: SessionMatch;
  expires_at: string | null;
  used_at: string | null;
  company: { name: string; slug: string } | null;
  employee_hint: string | null;
}

export interface VerifiedEmployee extends BasicDataEmployeeSource {
  full_name: string;
  dni_type: string | null;
  dni: string;
}

export function StatusCard({
  icon: Icon,
  tone,
  title,
  description,
  extra,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  tone: "slate" | "amber" | "rose" | "emerald";
  title: string;
  description: string;
  extra?: React.ReactNode;
  action?: React.ReactNode;
}) {
  const iconTone = {
    slate:
      "border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700/60 dark:bg-slate-900 dark:text-slate-300",
    amber:
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
    rose: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300",
    emerald:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300",
  }[tone];

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-center rounded-xl border border-slate-200 bg-white px-6 py-10 text-center shadow-xs dark:border-slate-700/60 dark:bg-slate-900/60">
      <div
        className={cn(
          "mb-4 flex size-12 items-center justify-center rounded-2xl border",
          iconTone,
        )}
      >
        <Icon className="size-6" />
      </div>
      <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
        {title}
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
      {extra && <div className="mt-4">{extra}</div>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
