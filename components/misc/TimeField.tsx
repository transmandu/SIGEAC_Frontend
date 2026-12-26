"use client";

import { forwardRef, useEffect, useMemo, useRef, useState } from "react";
import { Clock } from "lucide-react";

import { fieldClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { companyNow } from "@/lib/date";
import { cn } from "@/lib/utils";

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const QUICK_PRESETS = ["08:00", "12:00", "14:00", "17:00"] as const;

const pad2 = (n: number) => String(n).padStart(2, "0");

/** Normaliza `H:mm`, `HH:mm` o `HH:mm:ss` a `HH:mm`; vacío si no es válida. */
const normalizeTime = (raw?: string | null): string => {
  if (!raw) return "";
  const match = raw.trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) return "";

  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return "";

  return `${pad2(h)}:${pad2(m)}`;
};

/** Máscara progresiva mientras se teclea (`0830` → `08:30`). */
const maskTime = (digits: string): string => {
  const d = digits.slice(0, 4);
  if (d.length <= 2) return d;
  return `${d.slice(0, 2)}:${d.slice(2)}`;
};

/** Referencia legible en 12 h para el encabezado del selector (`14:30` → `2:30 p. m.`). */
const to12HourHint = (hhmm: string): string => {
  const normalized = normalizeTime(hhmm);
  if (!normalized) return "";
  const [h, m] = normalized.split(":").map(Number);
  const period = h >= 12 ? "p. m." : "a. m.";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${pad2(m)} ${period}`;
};

interface TimeFieldProps {
  /** Hora en formato 24 h `HH:mm`, o vacío. */
  value: string;
  onChange: (value: string) => void;
  /** Intervalo de minutos mostrados en el panel (por defecto 5 min). */
  minuteStep?: number;
  disabled?: boolean;
  /** Ofrece "Borrar" en el pie del selector; apagarlo si el campo no admite vacío. */
  clearable?: boolean;
  placeholder?: string;
  className?: string;
  id?: string;
  name?: string;
  onBlur?: () => void;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-describedby"?: string;
}

/**
 * Campo de hora del sistema (hermano de `DateField`): se puede teclear
 * (`HH:mm`, con `:` puesto solo) o elegir desde el selector desplegable de
 * horas y minutos. Entrega y recibe `HH:mm` en formato 24 h.
 *
 * Lo tecleado solo se acepta si es una hora real (`00:00`–`23:59`); si no,
 * al salir del campo vuelve al último valor válido.
 */
export const TimeField = forwardRef<HTMLInputElement, TimeFieldProps>(
  (
    {
      value,
      onChange,
      minuteStep = 5,
      disabled,
      clearable = true,
      placeholder = "hh:mm",
      className,
      onBlur,
      ...inputProps
    },
    ref,
  ) => {
    const [open, setOpen] = useState(false);
    // Lo que se está tecleando; `null` = mostrar el valor guardado.
    const [draft, setDraft] = useState<string | null>(null);

    const hoursListRef = useRef<HTMLDivElement>(null);
    const minutesListRef = useRef<HTMLDivElement>(null);

    const normalized = normalizeTime(value);
    const [selectedHour, selectedMinute] = normalized
      ? normalized.split(":")
      : ["", ""];

    const minutes = useMemo(() => {
      const step = Math.max(1, Math.min(30, minuteStep));
      const set = new Set<string>();
      for (let m = 0; m < 60; m += step) {
        set.add(pad2(m));
      }
      if (selectedMinute) set.add(selectedMinute);
      return Array.from(set).sort();
    }, [minuteStep, selectedMinute]);

    // Al abrir, centra las columnas en la hora/minuto activos.
    useEffect(() => {
      if (!open) return;
      const frame = requestAnimationFrame(() => {
        hoursListRef.current
          ?.querySelector<HTMLElement>('[data-selected="true"]')
          ?.scrollIntoView({ block: "center" });
        minutesListRef.current
          ?.querySelector<HTMLElement>('[data-selected="true"]')
          ?.scrollIntoView({ block: "center" });
      });
      return () => cancelAnimationFrame(frame);
    }, [open]);

    const text = draft ?? normalized;
    const typedInvalid = draft !== null && draft.length === 5;

    const handleType = (raw: string) => {
      const previous = draft ?? normalized;
      let digits = raw.replace(/\D/g, "");

      // Borrar los dos puntos no cambia los dígitos: sin esto el campo no retrocede.
      if (
        raw.length < previous.length &&
        digits === previous.replace(/\D/g, "")
      ) {
        digits = digits.slice(0, -1);
      }

      if (digits === "") {
        setDraft(null);
        if (value) onChange("");
        return;
      }

      const next = maskTime(digits);
      const valid = next.length === 5 ? normalizeTime(next) : "";

      if (valid) {
        setDraft(null);
        onChange(valid);
        return;
      }

      setDraft(next);
    };

    const pickHour = (hour: string) => {
      const nextMinute = selectedMinute || "00";
      setDraft(null);
      onChange(`${hour}:${nextMinute}`);
    };

    const pickMinute = (minute: string) => {
      const nextHour = selectedHour || "08";
      setDraft(null);
      onChange(`${nextHour}:${minute}`);
    };

    const pickFull = (hhmm: string) => {
      setDraft(null);
      onChange(hhmm);
      setOpen(false);
    };

    const pickNow = () => {
      const now = companyNow();
      pickFull(`${pad2(now.getHours())}:${pad2(now.getMinutes())}`);
    };

    return (
      <Popover modal open={open} onOpenChange={setOpen}>
        <PopoverAnchor asChild>
          <div className={cn("relative", className)}>
            <Input
              {...inputProps}
              ref={ref}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder={placeholder}
              maxLength={5}
              disabled={disabled}
              value={text}
              aria-invalid={typedInvalid ? true : inputProps["aria-invalid"]}
              onChange={(event) => handleType(event.target.value)}
              onBlur={() => {
                setDraft(null);
                onBlur?.();
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown" && !open) {
                  event.preventDefault();
                  setOpen(true);
                }
              }}
              className={cn(fieldClass, "pr-11 tabular-nums")}
            />

            <PopoverTrigger asChild>
              <button
                type="button"
                disabled={disabled}
                aria-label="Abrir el selector de hora"
                className="absolute top-1/2 right-1 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-hidden disabled:pointer-events-none disabled:opacity-50"
              >
                <Clock className="size-4" />
              </button>
            </PopoverTrigger>
          </div>
        </PopoverAnchor>

        <PopoverContent
          align="center"
          collisionPadding={12}
          className="w-64 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 p-0 shadow-lg dark:border-slate-700/60"
          onOpenAutoFocus={(event) => event.preventDefault()}
          onWheel={(event) => event.stopPropagation()}
        >
          {/* Cabecera con lectura clara en 24h + referencia 12h */}
          <div className="flex items-center justify-between border-b border-border/60 bg-muted/30 px-3 py-2">
            <div className="flex items-center gap-1.5">
              <Clock className="size-3.5 text-primary" />
              <span className="text-sm font-semibold tabular-nums text-foreground">
                {normalized || "--:--"}
              </span>
            </div>
            <span className="text-xs text-muted-foreground tabular-nums">
              {normalized ? to12HourHint(normalized) : "Formato 24 h"}
            </span>
          </div>

          {/* Atajos frecuentes */}
          <div className="flex items-center justify-between gap-1 border-b border-border/60 px-2.5 py-2">
            {QUICK_PRESETS.map((preset) => {
              const active = normalized === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => pickFull(preset)}
                  className={cn(
                    "flex-1 rounded-md px-1.5 py-1 text-xs font-medium tabular-nums transition-colors",
                    active
                      ? "bg-primary/15 text-primary ring-1 ring-primary/30"
                      : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {preset}
                </button>
              );
            })}
          </div>

          {/* Columnas sincronizadas de Hora y Minuto */}
          <div className="grid grid-cols-2 divide-x divide-border/60">
            <div className="flex flex-col">
              <span className="border-b border-border/50 bg-muted/20 py-1.5 text-center text-xs font-medium text-muted-foreground">
                Hora
              </span>
              <div
                ref={hoursListRef}
                className="h-44 space-y-0.5 overflow-y-auto p-1.5"
              >
                {HOURS.map((hour) => {
                  const isSelected = selectedHour === hour;
                  return (
                    <button
                      key={hour}
                      type="button"
                      data-selected={isSelected ? "true" : undefined}
                      onClick={() => pickHour(hour)}
                      className={cn(
                        "flex h-8 w-full items-center justify-center rounded-md text-sm tabular-nums transition-colors",
                        isSelected
                          ? "bg-primary font-semibold text-primary-foreground shadow-xs"
                          : "text-foreground/85 hover:bg-muted",
                      )}
                    >
                      {hour}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col">
              <span className="border-b border-border/50 bg-muted/20 py-1.5 text-center text-xs font-medium text-muted-foreground">
                Minuto
              </span>
              <div
                ref={minutesListRef}
                className="h-44 space-y-0.5 overflow-y-auto p-1.5"
              >
                {minutes.map((minute) => {
                  const isSelected = selectedMinute === minute;
                  return (
                    <button
                      key={minute}
                      type="button"
                      data-selected={isSelected ? "true" : undefined}
                      onClick={() => pickMinute(minute)}
                      className={cn(
                        "flex h-8 w-full items-center justify-center rounded-md text-sm tabular-nums transition-colors",
                        isSelected
                          ? "bg-primary font-semibold text-primary-foreground shadow-xs"
                          : "text-foreground/85 hover:bg-muted",
                      )}
                    >
                      {minute}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Pie idéntico a DateField */}
          <div className="flex items-center justify-between border-t border-border/60 bg-muted/30 px-3 py-2">
            {clearable ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={!normalized}
                onClick={() => {
                  setDraft(null);
                  onChange("");
                  setOpen(false);
                }}
                className="h-8 px-2 text-muted-foreground"
              >
                Borrar
              </Button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={pickNow}
                className="h-8 px-2 font-medium text-muted-foreground hover:text-foreground"
              >
                Ahora
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setOpen(false)}
                className="h-8 px-2 font-medium text-primary hover:text-primary"
              >
                Listo
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    );
  },
);

TimeField.displayName = "TimeField";
