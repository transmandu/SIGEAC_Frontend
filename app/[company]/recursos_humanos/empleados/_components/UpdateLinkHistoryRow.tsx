"use client";

import { Ban, Loader2, QrCode } from "lucide-react";

import FormattedInstant from "@/components/misc/FormattedInstant";
import { TagBadge, type TagTone } from "@/components/misc/TagBadge";
import { Button } from "@/components/ui/button";
import type {
  EmployeeUpdateLinkRecord,
  EmployeeUpdateLinkStatus,
} from "@/hooks/recursos_humanos/useEmployeeUpdateLinks";

const STATUS_META: Record<
  EmployeeUpdateLinkStatus,
  { label: string; tone: TagTone }
> = {
  ACTIVE: { label: "Vigente", tone: "emerald" },
  USED: { label: "Utilizado", tone: "blue" },
  EXPIRED: { label: "Expirado", tone: "amber" },
  REVOKED: { label: "Revocado", tone: "rose" },
};

export const formatDocument = (dniType?: string | null, dni?: string | null) =>
  `${dniType ? `${dniType}-` : ""}${dni ?? ""}`.toUpperCase();

interface UpdateLinkHistoryRowProps {
  item: EmployeeUpdateLinkRecord;
  isRevoking: boolean;
  onOpenQr: (item: EmployeeUpdateLinkRecord) => void;
  onRevoke: (employeeId: number, linkId: number) => void;
}

export function UpdateLinkHistoryRow({
  item,
  isRevoking,
  onOpenQr,
  onRevoke,
}: UpdateLinkHistoryRowProps) {
  const metaBadge = STATUS_META[item.status];
  const empDoc = item.employee
    ? formatDocument(item.employee.dni_type, item.employee.dni)
    : null;

  return (
    <li className="flex items-center justify-between gap-3 px-4 py-3">
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
            {item.employee?.full_name ?? "Empleado"}
          </span>
          {empDoc && (
            <span className="font-mono text-xs text-muted-foreground">
              {empDoc}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <TagBadge tone={metaBadge.tone}>{metaBadge.label}</TagBadge>
          <span className="text-xs text-muted-foreground">
            Por @{item.created_by}
          </span>
        </div>

        <p className="text-xs text-muted-foreground tabular-nums">
          Creado: <FormattedInstant value={item.created_at} format="dateTime" />{" "}
          · Vence:{" "}
          <FormattedInstant value={item.expires_at} format="dateTime" />
          {item.used_at && (
            <>
              {" "}
              · Usado:{" "}
              <FormattedInstant value={item.used_at} format="dateTime" />
            </>
          )}
        </p>
      </div>

      {item.status === "ACTIVE" && (
        <div className="flex shrink-0 flex-col gap-1.5">
          {item.url_path && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 w-full justify-center gap-1.5 px-2.5 text-xs font-medium"
              onClick={() => onOpenQr(item)}
            >
              <QrCode className="size-3.5" />
              Ver QR
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isRevoking}
            className="h-7 w-full justify-center gap-1.5 border-rose-500/30 bg-rose-500/5 px-2.5 text-xs font-medium text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:border-rose-400/30 dark:text-rose-400 dark:hover:text-rose-300"
            onClick={() => onRevoke(item.employee_id, item.id)}
          >
            {isRevoking ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Ban className="size-3.5" />
            )}
            Revocar
          </Button>
        </div>
      )}
    </li>
  );
}
