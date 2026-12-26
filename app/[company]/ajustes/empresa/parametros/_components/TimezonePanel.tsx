"use client";

import { useState } from "react";
import { Clock } from "lucide-react";

import { hintClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { OptionCombobox } from "@/components/forms/general/OptionCombobox";
import {
  PanelSection,
  PanelStaticLabel,
} from "@/components/forms/PanelSection";
import { useNow } from "@/hooks/useNow";
import { DEFAULT_TIMEZONE, formatInstant } from "@/lib/date";
import { cn } from "@/lib/utils";
import { SaveRow } from "./SaveRow";

/**
 * Las zonas que la empresa puede necesitar. UTC de primero porque es el
 * default: mientras nadie elija, la pantalla dice lo que hay guardado.
 */
const TIMEZONES = [
  { id: "UTC", label: "UTC (hora guardada, sin conversión)" },
  { id: "America/Caracas", label: "Caracas (UTC−4)" },
  { id: "America/Bogota", label: "Bogotá / Lima / Panamá (UTC−5)" },
  { id: "America/New_York", label: "Nueva York / Miami (UTC−5/−4)" },
  { id: "America/Santo_Domingo", label: "Santo Domingo (UTC−4)" },
  { id: "America/La_Paz", label: "La Paz (UTC−4)" },
  { id: "America/Santiago", label: "Santiago (UTC−4/−3)" },
  { id: "America/Argentina/Buenos_Aires", label: "Buenos Aires (UTC−3)" },
  { id: "America/Sao_Paulo", label: "São Paulo (UTC−3)" },
  { id: "America/Mexico_City", label: "Ciudad de México (UTC−6)" },
  { id: "Europe/Madrid", label: "Madrid (UTC+1/+2)" },
];

/** Reloj de la vista previa: avanza solo, y aislado para no repintar el formulario cada segundo. */
function ZoneClock({ timezone }: { timezone: string }) {
  const now = useNow(1000);

  const rows = [
    {
      label: "En la zona elegida",
      value: formatInstant(now, timezone, "dd/MM/yyyy HH:mm:ss"),
    },
    {
      label: "Hora guardada (UTC)",
      value: formatInstant(now, "UTC", "dd/MM/yyyy HH:mm:ss"),
    },
  ];

  return (
    <dl className="divide-y rounded-lg border bg-muted/20 text-sm">
      {rows.map(({ label, value }, index) => (
        <div
          key={label}
          className="flex items-center justify-between gap-3 px-3 py-2"
        >
          <dt className="text-muted-foreground">{label}</dt>
          <dd
            className={cn(
              "tabular-nums",
              index === 0
                ? "font-semibold text-foreground"
                : "text-muted-foreground",
            )}
          >
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

interface TimezonePanelProps {
  storedTimezone: string;
  saving: boolean;
  onSave: (timezone: string) => Promise<void>;
}

export function TimezonePanel({
  storedTimezone,
  saving,
  onSave,
}: TimezonePanelProps) {
  const [timezoneEdit, setTimezoneEdit] = useState<string | null>(null);

  const timezone = timezoneEdit ?? storedTimezone;
  const timezoneDirty = timezone !== storedTimezone;

  // La zona elegida puede no estar en la lista corta (se guardó por otro medio).
  const timezoneOptions = TIMEZONES.some((zone) => zone.id === timezone)
    ? TIMEZONES
    : [{ id: timezone, label: timezone }, ...TIMEZONES];

  const saveTimezone = async () => {
    if (!timezoneDirty) return;

    try {
      await onSave(timezone);
      setTimezoneEdit(null);
    } catch {
      // El aviso lo muestra la mutación; la zona elegida se conserva.
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void saveTimezone();
      }}
    >
      <PanelSection
        icon={Clock}
        title="Zona horaria"
        hint="Con qué zona se muestran las fechas y horas del sistema."
      >
        <div className="space-y-4">
          <div>
            <PanelStaticLabel>Zona de visualización</PanelStaticLabel>
            <OptionCombobox
              value={timezone}
              onChange={setTimezoneEdit}
              options={timezoneOptions}
              searchPlaceholder="Buscar zona horaria..."
              disabled={saving}
            />
            <p className={cn(hintClass, "mt-1.5")}>
              No cambia lo que se guarda —siempre se registra en UTC—, solo cómo
              se lee.
            </p>
          </div>

          <ZoneClock timezone={timezone} />

          {storedTimezone === DEFAULT_TIMEZONE && !timezoneDirty && (
            <p className={hintClass}>
              Sin una zona propia, las fechas se muestran tal como están
              guardadas.
            </p>
          )}

          <SaveRow
            dirty={timezoneDirty}
            saving={saving}
            onDiscard={() => setTimezoneEdit(null)}
          />
        </div>
      </PanelSection>
    </form>
  );
}
