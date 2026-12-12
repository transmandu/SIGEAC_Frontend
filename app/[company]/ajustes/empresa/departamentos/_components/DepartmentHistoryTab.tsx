"use client";

import {
  ArrowRightLeft,
  Briefcase,
  GitMerge,
  History,
  LogIn,
  LogOut,
  MapPin,
  MoveRight,
  Pencil,
  Plus,
  Power,
  Tag,
  Trash2,
  TriangleAlert,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";

import { PanelSection } from "@/components/forms/PanelSection";
import { EmptyState } from "@/components/misc/EmptyState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useGetDepartmentAuditLogs,
  useGetDepartmentHistory,
} from "@/hooks/ajustes/departamento/useGetDepartmentHistory";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import { formatCalendarDate, formatInstant } from "@/lib/date";
import {
  CHANGE_TYPE_META,
  END_TYPE_META,
  START_TYPE_LABEL,
} from "@/lib/employee-lifecycle";
import { locationShortLabel } from "@/lib/locations";
import { cn } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import { Department } from "@/types";

type Event = {
  key: string;
  at: string;
  dateOnly?: boolean;
  icon: LucideIcon;
  title: string;
  detail?: string | null;
  by?: string | null;
  tone: string;
};

const NEUTRAL = "bg-muted text-muted-foreground";
const POSITIVE = "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400";
const WARNING = "bg-amber-500/14 text-amber-600 dark:text-amber-400";
const DANGER = "bg-rose-500/12 text-rose-600 dark:text-rose-400";
const INFO = "bg-blue-500/12 text-blue-600 dark:text-blue-400";

const AUDIT: Record<string, { label: string; icon: LucideIcon; tone: string }> = {
  CREATED: { label: "Departamento creado", icon: Plus, tone: POSITIVE },
  RENAMED: { label: "Datos modificados", icon: Pencil, tone: INFO },
  RETYPED: { label: "Tipo cambiado", icon: Tag, tone: INFO },
  MOVED: { label: "Movido en el organigrama", icon: MoveRight, tone: INFO },
  REORDERED: { label: "Reordenado entre sus hermanos", icon: ArrowRightLeft, tone: NEUTRAL },
  ACTIVATED: { label: "Activado", icon: Power, tone: POSITIVE },
  DEACTIVATED: { label: "Desactivado", icon: Power, tone: WARNING },
  DELETED: { label: "Eliminado", icon: Trash2, tone: DANGER },
  LOCATIONS_CHANGED: { label: "Sedes o correos modificados", icon: MapPin, tone: INFO },
  MERGED: { label: "Fusión de departamentos", icon: GitMerge, tone: WARNING },
};

const CHANGE_ICON: Record<string, { icon: LucideIcon; tone: string }> = {
  INITIAL: { icon: UserPlus, tone: POSITIVE },
  PROMOTION: { icon: Briefcase, tone: POSITIVE },
  DEMOTION: { icon: Briefcase, tone: WARNING },
  LATERAL_MOVE: { icon: ArrowRightLeft, tone: INFO },
  RESTRUCTURING: { icon: ArrowRightLeft, tone: INFO },
  OPERATIONAL_NEED: { icon: ArrowRightLeft, tone: INFO },
  EMPLOYEE_REQUEST: { icon: ArrowRightLeft, tone: INFO },
  OTHER: { icon: Briefcase, tone: NEUTRAL },
};

function Timeline({
  events,
  empty,
  timeZone,
}: {
  events: Event[];
  empty: string;
  timeZone: string;
}) {
  if (!events.length) {
    return <p className="py-3 text-center text-sm text-muted-foreground">{empty}</p>;
  }

  return (
    <ol className="relative space-y-4">
      <span aria-hidden className="absolute top-2 bottom-2 left-4.5 w-px bg-border" />

      {events.map(({ key, at, dateOnly, icon: EventIcon, title, detail, by, tone }) => (
        <li key={key} className="relative flex gap-3">
          <span
            className={cn(
              "relative z-10 grid size-9 shrink-0 place-items-center rounded-full ring-4 ring-white dark:ring-slate-900",
              tone,
            )}
          >
            <EventIcon className="size-4" />
          </span>

          <div className="min-w-0 pt-0.5">
            <p className="text-sm leading-tight font-medium wrap-anywhere">{title}</p>
            {detail && (
              <p className="mt-0.5 text-sm text-slate-600 wrap-anywhere dark:text-slate-300">
                {detail}
              </p>
            )}
            <p className="mt-0.5 text-xs text-muted-foreground">
              {dateOnly ? formatCalendarDate(at, "date") : formatInstant(at, timeZone, "dateTime")}
              {by && ` · ${by}`}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function DepartmentHistoryTab({ department }: { department: Department }) {
  const { selectedCompany } = useCompanyStore();
  const timeZone = useCompanyTimezone();
  const slug = selectedCompany?.slug;

  const logsQuery = useGetDepartmentAuditLogs(slug, department.id);
  const historyQuery = useGetDepartmentHistory(slug, department.id);

  if (logsQuery.isLoading || historyQuery.isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-14 rounded-xl" />
        <Skeleton className="h-14 rounded-xl" />
        <Skeleton className="h-14 rounded-xl" />
      </div>
    );
  }

  if (logsQuery.isError || historyQuery.isError) {
    return (
      <EmptyState
        icon={TriangleAlert}
        tone="error"
        title="No se pudo cargar el historial"
        description="Revise su conexión e inténtelo de nuevo."
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void logsQuery.refetch();
              void historyQuery.refetch();
            }}
          >
            Reintentar
          </Button>
        }
        className="py-8"
      />
    );
  }

  const changes: Event[] = (logsQuery.data ?? []).map((log) => {
    const meta = AUDIT[log.action] ?? { label: log.action, icon: Pencil, tone: NEUTRAL };

    return {
      key: `log-${log.id}`,
      at: log.created_at,
      icon: meta.icon,
      title: meta.label,
      detail: log.reason,
      by: log.performed_by,
      tone: meta.tone,
    };
  });

  const people: Event[] = (historyQuery.data ?? []).flatMap((entry) => {
    const name = [entry.employee?.first_name, entry.employee?.last_name].filter(Boolean).join(" ");
    const isInitial = entry.change_type === "INITIAL";
    const startLabel =
      isInitial && entry.period
        ? START_TYPE_LABEL[entry.period.start_type]
        : (CHANGE_TYPE_META[entry.change_type]?.label ?? entry.change_type);
    const visual =
      isInitial && entry.period?.start_type === "REHIRE"
        ? { icon: LogIn, tone: POSITIVE }
        : (CHANGE_ICON[entry.change_type] ?? { icon: UserPlus, tone: NEUTRAL });
    const contextDetail = [
      entry.job_title?.name,
      entry.location ? locationShortLabel(entry.location) : null,
      entry.reason,
    ]
      .filter(Boolean)
      .join(" · ");

    const events: Event[] = [
      {
        key: `in-${entry.id}`,
        at: entry.started_at,
        dateOnly: true,
        icon: visual.icon,
        title: `${startLabel} · ${name}`,
        detail: contextDetail || null,
        by: entry.registered_by,
        tone: visual.tone,
      },
    ];

    if (entry.ended_at) {
      const terminatedHere =
        entry.period?.ended_at === entry.ended_at && !!entry.period.end_type;
      const endLabel =
        terminatedHere && entry.period?.end_type
          ? END_TYPE_META[entry.period.end_type].label
          : "Fin de asignación";

      events.push({
        key: `out-${entry.id}`,
        at: entry.ended_at,
        dateOnly: true,
        icon: terminatedHere ? LogOut : ArrowRightLeft,
        title: `${endLabel} · ${name}`,
        detail: terminatedHere ? entry.period?.end_reason : null,
        by: entry.closed_by,
        tone: terminatedHere ? DANGER : NEUTRAL,
      });
    }

    return events;
  });

  people.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  return (
    <div className="space-y-4">
      <PanelSection icon={History} title="Cambios del departamento" compact>
        <Timeline events={changes} empty="Sin cambios registrados." timeZone={timeZone} />
      </PanelSection>

      <PanelSection icon={Users} title="Ingresos y retiros del personal" compact>
        <Timeline events={people} empty="Sin movimientos de personal." timeZone={timeZone} />
      </PanelSection>
    </div>
  );
}
