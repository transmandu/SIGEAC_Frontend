"use client";

import { useState } from "react";
import { AlertTriangle, Bell, Loader2, Save } from "lucide-react";

import { useUpdateCalendarNotificationSetting } from "@/actions/general/calendario/actions";
import { fieldClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { SwitchRow } from "@/components/forms/PanelSection";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { EmptyState } from "@/components/misc/EmptyState";
import { TagBadge } from "@/components/misc/TagBadge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetCalendarNotificationSettings } from "@/hooks/general/calendario/useGetCalendarNotificationSettings";
import { cn } from "@/lib/utils";
import { CalendarNotificationSetting } from "@/types";

interface NotificationSettingsPanelProps {
  company: string;
}

const PRESETS = [1, 3, 7, 15];

function SourceNotificationCard({
  company,
  setting,
}: {
  company: string;
  setting: CalendarNotificationSetting;
}) {
  const { updateCalendarNotificationSetting } =
    useUpdateCalendarNotificationSetting();

  const [notifyInApp, setNotifyInApp] = useState(setting.notify_in_app);
  const [notifySameDay, setNotifySameDay] = useState(setting.notify_same_day);
  const [beforeEnabled, setBeforeEnabled] = useState(
    Boolean(setting.notify_days_before),
  );
  const [daysBefore, setDaysBefore] = useState(
    setting.notify_days_before ? String(setting.notify_days_before) : "3",
  );

  const parsedDays = beforeEnabled ? Number(daysBefore) : null;
  const daysInvalid =
    notifyInApp &&
    beforeEnabled &&
    (!Number.isInteger(parsedDays) ||
      (parsedDays ?? 0) < 1 ||
      (parsedDays ?? 0) > 90);
  const missingTrigger = notifyInApp && !notifySameDay && !beforeEnabled;

  const isDirty =
    notifyInApp !== setting.notify_in_app ||
    (notifyInApp && notifySameDay !== setting.notify_same_day) ||
    (notifyInApp ? parsedDays : null) !==
      (setting.notify_in_app ? setting.notify_days_before : null);

  const canSave = isDirty && !daysInvalid && !missingTrigger;

  const handleSave = () => {
    if (!canSave) return;
    updateCalendarNotificationSetting.mutate({
      company,
      sourceKey: setting.source_key,
      data: {
        notify_in_app: notifyInApp,
        notify_same_day: notifyInApp ? notifySameDay : true,
        notify_days_before: notifyInApp && beforeEnabled ? parsedDays : null,
      },
    });
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700/60 dark:bg-slate-900/60">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <Bell className="size-4" />
          </span>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h3 className="truncate text-sm font-semibold">{setting.label}</h3>
            <TagBadge tone={notifyInApp ? "emerald" : "slate"}>
              {notifyInApp ? "Activa" : "Inactiva"}
            </TagBadge>
          </div>
        </div>

        <ActionTriggerButton
          type="button"
          size="sm"
          disabled={!canSave || updateCalendarNotificationSetting.isPending}
          onClick={handleSave}
          className="h-8 px-3 text-xs"
        >
          {updateCalendarNotificationSetting.isPending ? (
            <Loader2 className="mr-1.5 size-3.5 animate-spin" />
          ) : (
            <Save className="mr-1.5 size-3.5" />
          )}
          Guardar
        </ActionTriggerButton>
      </div>

      <SwitchRow
        id={`notif-in-app-${setting.source_key}`}
        checked={notifyInApp}
        onCheckedChange={setNotifyInApp}
        label="Notificar in-app"
        description="Envía notificaciones a los usuarios con visibilidad sobre este módulo."
      />

      {notifyInApp && (
        <div className="space-y-3 border-t border-border/60 pt-3">
          <SwitchRow
            id={`notif-same-day-${setting.source_key}`}
            checked={notifySameDay}
            onCheckedChange={setNotifySameDay}
            label="Avisar el mismo día"
            description="Notifica la mañana de la fecha del evento."
          />

          <SwitchRow
            id={`notif-before-${setting.source_key}`}
            checked={beforeEnabled}
            onCheckedChange={setBeforeEnabled}
            label="Recordatorio días antes"
            description="Envía un recordatorio anticipado antes del evento."
          />

          {beforeEnabled && (
            <div className="flex flex-wrap items-center gap-2 pl-1">
              <span className="text-xs font-medium text-muted-foreground">
                Anticipación:
              </span>
              <Input
                inputMode="numeric"
                aria-label="Días de anticipación"
                className={cn(fieldClass, "h-8 w-20 text-xs tabular-nums")}
                value={daysBefore}
                onChange={(e) =>
                  setDaysBefore(e.target.value.replace(/\D/g, "").slice(0, 2))
                }
              />
              <div className="flex items-center gap-1">
                {PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDaysBefore(String(preset))}
                    className={cn(
                      "rounded-md border px-2 py-1 text-xs font-medium transition-colors",
                      daysBefore === String(preset)
                        ? "border-primary/40 bg-primary/10 text-primary"
                        : "border-border/60 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {preset} {preset === 1 ? "día" : "días"}
                  </button>
                ))}
              </div>
            </div>
          )}

          {(missingTrigger || daysInvalid) && (
            <p className="text-xs font-medium text-destructive">
              {missingTrigger
                ? "Active el aviso del mismo día, el recordatorio previo o ambos."
                : "Indique un número entero entre 1 y 90 días."}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function NotificationSettingsPanel({
  company,
}: NotificationSettingsPanelProps) {
  const {
    data: settings = [],
    isLoading,
    isError,
    refetch,
  } = useGetCalendarNotificationSettings(company);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Skeleton className="h-36 w-full rounded-xl" />
        <Skeleton className="h-36 w-full rounded-xl" />
        <Skeleton className="h-36 w-full rounded-xl" />
        <Skeleton className="h-36 w-full rounded-xl" />
      </div>
    );
  }

  if (isError) {
    return (
      <EmptyState
        icon={AlertTriangle}
        tone="error"
        title="No se pudo cargar la configuración de notificaciones"
        description="Ocurrió un problema al consultar las fuentes del calendario."
        action={
          <ActionTriggerButton type="button" onClick={() => refetch()}>
            Reintentar
          </ActionTriggerButton>
        }
      />
    );
  }

  if (settings.length === 0) {
    return (
      <EmptyState
        icon={Bell}
        title="Sin módulos disponibles"
        description="No hay fuentes automáticas activas en el calendario de esta empresa."
      />
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        Cada aviso in-app llega automáticamente a los usuarios que tengan
        permiso de visibilidad sobre ese módulo en el calendario. Los eventos
        manuales se configuran de forma individual al crearlos o editarlos.
      </p>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {settings.map((setting) => (
          <SourceNotificationCard
            key={`${setting.source_key}-${setting.updated_at ?? "init"}`}
            company={company}
            setting={setting}
          />
        ))}
      </div>
    </div>
  );
}
