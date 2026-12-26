"use client";

import { ArrowRight, Building2, Loader2, Lock } from "lucide-react";

import { fieldClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import FormattedInstant from "@/components/misc/FormattedInstant";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface DniVerificationStepProps {
  companyName?: string | null;
  employeeHint?: string | null;
  expiresAt?: string | null;
  deviceTimeZone?: string;
  dniInput: string;
  dniError: string | null;
  verifying: boolean;
  onDniChange: (value: string) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}

export function DniVerificationStep({
  companyName,
  employeeHint,
  expiresAt,
  deviceTimeZone,
  dniInput,
  dniError,
  verifying,
  onDniChange,
  onSubmit,
}: DniVerificationStepProps) {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-700/60 dark:bg-slate-900/60">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700/60 dark:bg-slate-900 dark:text-slate-200">
            <Lock className="size-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Verificar identidad
            </h1>
            {companyName && (
              <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                <Building2 className="size-3.5 shrink-0" />
                <span className="truncate">{companyName}</span>
              </p>
            )}
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          {employeeHint ? (
            <>
              Hola,{" "}
              <span className="font-medium text-slate-900 dark:text-slate-100">
                {employeeHint}
              </span>
              . Para proteger sus datos personales, ingrese su número de cédula
              antes de continuar.
            </>
          ) : (
            "Para proteger sus datos personales, ingrese su número de cédula antes de continuar."
          )}
        </p>

        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          <div className="space-y-1.5">
            <Label
              htmlFor="public-dni-input"
              className="text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              Número de cédula
            </Label>
            <Input
              id="public-dni-input"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              autoFocus
              maxLength={20}
              placeholder="Ej: 12345678"
              value={dniInput}
              onChange={(event) =>
                onDniChange(event.target.value.replace(/\D+/g, ""))
              }
              disabled={verifying}
              className={cn(fieldClass, "font-mono")}
            />
            {dniError && (
              <p className="text-xs font-medium text-destructive">{dniError}</p>
            )}
          </div>

          <Button
            type="submit"
            disabled={verifying || !dniInput.trim()}
            className="w-full gap-2"
          >
            {verifying ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <ArrowRight className="size-4" />
            )}
            Continuar
          </Button>
        </form>

        <div className="mt-5 rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 text-xs text-muted-foreground dark:border-slate-700/60 dark:bg-slate-900/60">
          <p>Este enlace es personal y de un solo uso.</p>
          {expiresAt && (
            <p className="mt-1">
              Vence el{" "}
              <FormattedInstant
                value={expiresAt}
                format="dateTime"
                timeZone={deviceTimeZone}
              />
              .
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
