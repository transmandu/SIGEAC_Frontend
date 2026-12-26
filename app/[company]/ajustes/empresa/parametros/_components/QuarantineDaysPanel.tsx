"use client";

import { useState } from "react";
import { ShieldAlert } from "lucide-react";

import {
  fieldClass,
  hintClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import {
  PanelSection,
  PanelStaticLabel,
} from "@/components/forms/PanelSection";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { SaveRow } from "./SaveRow";

const MIN_DAYS = 1;
const MAX_DAYS = 365;

interface QuarantineDaysPanelProps {
  storedDays: number;
  saving: boolean;
  onSave: (days: number) => Promise<void>;
}

export function QuarantineDaysPanel({
  storedDays,
  saving,
  onSave,
}: QuarantineDaysPanelProps) {
  const [daysEdit, setDaysEdit] = useState<string | null>(null);

  const days = daysEdit ?? String(storedDays);
  const parsedDays = Number(days);
  const daysValid =
    days !== "" &&
    Number.isInteger(parsedDays) &&
    parsedDays >= MIN_DAYS &&
    parsedDays <= MAX_DAYS;
  const daysDirty = daysEdit !== null && daysValid && parsedDays !== storedDays;

  const saveDays = async () => {
    if (!daysDirty) return;

    try {
      await onSave(parsedDays);
      setDaysEdit(null);
    } catch {
      // El aviso lo muestra la mutación; el valor escrito se conserva.
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void saveDays();
      }}
    >
      <PanelSection
        icon={ShieldAlert}
        title="Plazo legal de cuarentena"
        hint="Cuántos días puede permanecer retenido un artículo antes de considerarse vencido."
      >
        <div className="space-y-4">
          <div>
            <PanelStaticLabel>Días de retención permitidos</PanelStaticLabel>
            <div className="relative max-w-48">
              <Input
                aria-label="Días de retención permitidos"
                inputMode="numeric"
                autoComplete="off"
                maxLength={3}
                value={days}
                disabled={saving}
                aria-invalid={days !== "" && !daysValid ? true : undefined}
                onChange={(event) =>
                  setDaysEdit(event.target.value.replace(/\D/g, ""))
                }
                className={cn(fieldClass, "pr-14 tabular-nums")}
              />
              <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground">
                días
              </span>
            </div>
            {days !== "" && !daysValid ? (
              <p className="mt-1.5 text-xs text-destructive">
                Debe ser un número entero entre {MIN_DAYS} y {MAX_DAYS}.
              </p>
            ) : (
              <p className={cn(hintClass, "mt-1.5")}>
                Valor guardado:{" "}
                <span className="font-medium text-foreground">
                  {storedDays} {storedDays === 1 ? "día" : "días"}
                </span>
                . Define el vencimiento y los recordatorios que recibe Compras.
              </p>
            )}
          </div>

          <SaveRow
            dirty={daysDirty}
            saving={saving}
            onDiscard={() => setDaysEdit(null)}
          />
        </div>
      </PanelSection>
    </form>
  );
}
