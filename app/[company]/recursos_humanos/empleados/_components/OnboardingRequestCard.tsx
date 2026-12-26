"use client";

import { CheckCircle2, Mail, Phone, XCircle } from "lucide-react";

import FormattedInstant from "@/components/misc/FormattedInstant";
import { TagBadge, type TagTone } from "@/components/misc/TagBadge";
import { Button } from "@/components/ui/button";
import type {
  EmployeeOnboardingRequestRecord,
  OnboardingRequestStatus,
} from "@/hooks/recursos_humanos/useEmployeeOnboarding";
import { formatPhone } from "@/lib/phone";

const STATUS_META: Record<
  OnboardingRequestStatus,
  { label: string; tone: TagTone }
> = {
  PENDING: { label: "Pendiente", tone: "amber" },
  APPROVED: { label: "Aprobada", tone: "emerald" },
  REJECTED: { label: "Rechazada", tone: "rose" },
};

export const formatDocument = (dniType?: string | null, dni?: string | null) =>
  `${dniType ? `${dniType}-` : ""}${dni ?? ""}`.toUpperCase();

interface OnboardingRequestCardProps {
  item: EmployeeOnboardingRequestRecord;
  onReview: (item: EmployeeOnboardingRequestRecord) => void;
  onReject: (item: EmployeeOnboardingRequestRecord) => void;
}

export function OnboardingRequestCard({
  item,
  onReview,
  onReject,
}: OnboardingRequestCardProps) {
  const badge = STATUS_META[item.status];
  const doc = formatDocument(item.dni_type, item.dni);

  return (
    <li className="flex items-center justify-between gap-3 px-4 py-3">
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
            {item.full_name}
          </span>
          <span className="font-mono text-xs text-muted-foreground">{doc}</span>
          <TagBadge tone={badge.tone}>{badge.label}</TagBadge>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
          {item.email && (
            <span className="inline-flex items-center gap-1 wrap-anywhere">
              <Mail className="size-3 shrink-0" />
              {item.email}
            </span>
          )}
          {item.phone && (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Phone className="size-3 shrink-0" />
              {formatPhone(item.phone)}
            </span>
          )}
        </div>

        <p className="text-xs text-muted-foreground tabular-nums">
          Enviada:{" "}
          <FormattedInstant value={item.created_at} format="dateTime" />
          {item.reviewed_by && item.reviewed_at && (
            <>
              {" "}
              · Revisada por @{item.reviewed_by} el{" "}
              <FormattedInstant value={item.reviewed_at} format="dateTime" />
            </>
          )}
        </p>

        {item.status === "REJECTED" && item.rejection_reason && (
          <p className="text-xs text-rose-700 dark:text-rose-300">
            Motivo: {item.rejection_reason}
          </p>
        )}
      </div>

      {item.status === "PENDING" && (
        <div className="flex shrink-0 flex-col gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 w-full justify-center gap-1.5 border-primary/30 bg-primary/5 px-2.5 text-xs font-medium text-primary hover:bg-primary/10 hover:text-primary"
            onClick={() => onReview(item)}
          >
            <CheckCircle2 className="size-3.5" />
            Revisar
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 w-full justify-center gap-1.5 border-rose-500/30 bg-rose-500/5 px-2.5 text-xs font-medium text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:border-rose-400/30 dark:text-rose-400 dark:hover:text-rose-300"
            onClick={() => onReject(item)}
          >
            <XCircle className="size-3.5" />
            Rechazar
          </Button>
        </div>
      )}
    </li>
  );
}
