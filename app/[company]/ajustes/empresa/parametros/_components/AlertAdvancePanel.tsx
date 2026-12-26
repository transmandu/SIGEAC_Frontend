"use client";

import { useState } from "react";
import { BellRing } from "lucide-react";

import {
  fieldClass,
  hintClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import {
  PanelSection,
  PanelStaticLabel,
} from "@/components/forms/PanelSection";
import { Input } from "@/components/ui/input";
import {
  MAX_ALERT_ADVANCE_MONTHS,
  MIN_ALERT_ADVANCE_MONTHS,
} from "@/hooks/general/useCompanySettings";
import { cn } from "@/lib/utils";
import { SaveRow } from "./SaveRow";

interface AlertAdvancePanelProps {
  storedAdvance: number;
  saving: boolean;
  onSave: (months: number) => Promise<void>;
}

export function AlertAdvancePanel({
  storedAdvance,
  saving,
  onSave,
}: AlertAdvancePanelProps) {
  const [advanceEdit, setAdvanceEdit] = useState<string | null>(null);

  const advance = advanceEdit ?? String(storedAdvance);
  const parsedAdvance = Number(advance);
  const advanceValid =
    advance !== "" &&
    Number.isInteger(parsedAdvance) &&
    parsedAdvance >= MIN_ALERT_ADVANCE_MONTHS &&
    parsedAdvance <= MAX_ALERT_ADVANCE_MONTHS;
  const advanceDirty =
    advanceEdit !== null && advanceValid && parsedAdvance !== storedAdvance;

  const saveAdvance = async () => {
    if (!advanceDirty) return;

    try {
      await onSave(parsedAdvance);
      setAdvanceEdit(null);
    } catch {
      // El aviso lo muestra la mutación; el valor escrito se conserva.
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void saveAdvance();
      }}
    >
      <PanelSection
        icon={BellRing}
        title="Anticipación de las alertas de planificación"
        hint="Con cuánta anticipación al vencimiento (exacto en días o estimado en horas/ciclos) empiezan a alertar los ítems de planificación."
      >
        <div className="space-y-4">
          <div>
            <PanelStaticLabel>Meses antes del vencimiento</PanelStaticLabel>
            <div className="relative max-w-48">
              <Input
                aria-label="Meses antes del vencimiento"
                inputMode="numeric"
                autoComplete="off"
                maxLength={2}
                value={advance}
                disabled={saving}
                aria-invalid={
                  advance !== "" && !advanceValid ? true : undefined
                }
                onChange={(event) =>
                  setAdvanceEdit(event.target.value.replace(/\D/g, ""))
                }
                className={cn(fieldClass, "pr-16 tabular-nums")}
              />
              <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground">
                meses
              </span>
            </div>
            {advance !== "" && !advanceValid ? (
              <p className="mt-1.5 text-xs text-destructive">
                Debe ser un número entero entre {MIN_ALERT_ADVANCE_MONTHS} y{" "}
                {MAX_ALERT_ADVANCE_MONTHS}.
              </p>
            ) : (
              <p className={cn(hintClass, "mt-1.5")}>
                Valor guardado:{" "}
                <span className="font-medium text-foreground">
                  {storedAdvance} {storedAdvance === 1 ? "mes" : "meses"}
                </span>
                . Un ítem alerta cuando su remanente está bajo el umbral y su
                fecha de vencimiento (exacta en días, o estimada en horas/ciclos
                según los últimos 30 días) cae dentro de este plazo. Los ítems
                vencidos alertan siempre.
              </p>
            )}
          </div>

          <SaveRow
            dirty={advanceDirty}
            saving={saving}
            onDiscard={() => setAdvanceEdit(null)}
          />
        </div>
      </PanelSection>
    </form>
  );
}
