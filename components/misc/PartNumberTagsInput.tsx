"use client";

import { fieldClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { quoteInputClass } from "@/components/forms/mantenimiento/compras/_components/quote-field";
import { rowFieldClass } from "@/components/forms/mantenimiento/compras/_components/RequisitionSection";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Plus, X } from "lucide-react";
import { useState, type ClipboardEvent, type KeyboardEvent } from "react";

export interface PartNumberTagsInputProps {
  values?: string[] | null;
  onChange: (next: string[]) => void;
  placeholder?: string;
  /** Variante de altura según contexto: formulario (40px), renglón (36px) o cotización (32px). */
  variant?: "default" | "row" | "quote";
  /** Tono de las etiquetas: slate para P/N alternos, blue para P/N PMA. */
  tone?: "slate" | "blue";
  /** Prefijo corto fijo dentro del campo (p. ej. "ALT" o "PMA"). */
  prefix?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
  "aria-label"?: string;
}

const CHIP_TONE = {
  slate:
    "border-slate-300/80 bg-slate-100 text-slate-700 dark:border-slate-600/80 dark:bg-slate-800 dark:text-slate-200",
  blue:
    "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:border-blue-400/35 dark:bg-blue-400/12 dark:text-blue-300",
} as const;

const SPLIT_RE = /[,;\n\t]+/;

function normalizeToken(raw: string): string {
  return raw.trim().toUpperCase();
}

/**
 * Entrada multi-valor de números de parte alineada a la Guía Maestra:
 * chips `rounded-md`, `fieldClass` / `quoteInputClass`, commit en Enter, coma,
 * pegado y `onBlur` (para que teclear un solo valor sin pulsar Enter también
 * quede guardado).
 */
export function PartNumberTagsInput({
  values,
  onChange,
  placeholder = "Escribir y pulsar Enter...",
  variant = "default",
  tone = "slate",
  prefix,
  disabled = false,
  className,
  id,
  "aria-label": ariaLabel,
}: PartNumberTagsInputProps) {
  const [draft, setDraft] = useState("");
  const current = Array.isArray(values) ? values : [];

  const commitRaw = (raw: string) => {
    const pieces = raw
      .split(SPLIT_RE)
      .map(normalizeToken)
      .filter((item) => item.length > 0);

    if (pieces.length === 0) {
      setDraft("");
      return;
    }

    const existing = new Set(current.map(normalizeToken));
    const added = pieces.filter((item) => {
      if (existing.has(item)) return false;
      existing.add(item);
      return true;
    });

    if (added.length > 0) {
      onChange([...current, ...added]);
    }
    setDraft("");
  };

  const removeAt = (index: number) => {
    if (disabled) return;
    onChange(current.filter((_, idx) => idx !== index));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;

    if (event.key === "Enter" || event.key === "," || event.key === ";") {
      if (draft.trim()) {
        event.preventDefault();
        commitRaw(draft);
      } else if (event.key === "Enter") {
        event.preventDefault();
      }
      return;
    }

    if (event.key === "Backspace" && !draft && current.length > 0) {
      event.preventDefault();
      onChange(current.slice(0, -1));
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    const text = event.clipboardData.getData("text");
    if (SPLIT_RE.test(text)) {
      event.preventDefault();
      commitRaw(draft ? `${draft},${text}` : text);
    }
  };

  const inputClass =
    variant === "quote"
      ? quoteInputClass
      : variant === "row"
        ? rowFieldClass
        : cn(fieldClass, "w-full");

  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <div className="relative flex min-w-0 items-center">
        {prefix && (
          <span className="pointer-events-none absolute left-2 z-10 select-none text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            {prefix}
          </span>
        )}
        <Input
          id={id}
          type="text"
          disabled={disabled}
          aria-label={ariaLabel}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onBlur={() => {
            if (draft.trim()) commitRaw(draft);
          }}
          placeholder={
            current.length > 0 ? "Agregar otro..." : placeholder
          }
          className={cn(
            inputClass,
            "pr-8",
            prefix && "pl-10",
            disabled && "cursor-not-allowed opacity-60",
          )}
        />
        {!disabled && draft.trim().length > 0 && (
          <button
            type="button"
            tabIndex={-1}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => commitRaw(draft)}
            aria-label="Agregar número de parte"
            className="absolute right-1.5 z-10 flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Plus className="size-3.5" />
          </button>
        )}
      </div>

      {current.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {current.map((item, idx) => (
            <span
              key={`${item}-${idx}`}
              className={cn(
                "inline-flex max-w-full items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs font-medium tabular-nums",
                CHIP_TONE[tone],
              )}
            >
              <span className="truncate">{item}</span>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => removeAt(idx)}
                  aria-label={`Quitar ${item}`}
                  className="shrink-0 rounded-sm p-0.5 opacity-70 transition-opacity hover:opacity-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <X className="size-3" />
                </button>
              )}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
