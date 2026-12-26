"use client";

import Link from "next/link";
import { ArrowLeft, CheckCircle2, PlusCircle } from "lucide-react";

import { Button } from "@/components/ui/button";

interface ReportSubmittedCardProps {
  companySlug: string;
  reportType: "voluntario" | "obligatorio";
  onSubmitAnother: () => void;
}

export function ReportSubmittedCard({
  companySlug,
  reportType,
  onSubmitAnother,
}: ReportSubmittedCardProps) {
  const isVoluntary = reportType === "voluntario";

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-5 rounded-xl border border-border/70 bg-card p-6 text-center shadow-xs sm:p-8">
      <div className="flex size-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
        <CheckCircle2 className="size-7" />
      </div>

      <div className="space-y-1.5">
        <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
          {isVoluntary
            ? "Reporte voluntario enviado"
            : "Reporte obligatorio enviado"}
        </h2>
        <p className="text-sm text-muted-foreground">
          {isVoluntary
            ? "Su reporte de peligro ha sido registrado correctamente y será evaluado por el equipo de seguridad operacional."
            : "Su reporte de suceso ha sido registrado correctamente para su seguimiento por el departamento de seguridad operacional."}
        </p>
      </div>

      <div className="flex w-full flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-center">
        <Button asChild variant="outline" className="h-10 gap-2 max-sm:w-full">
          <Link href={`/acceso_publico/${companySlug}/sms`}>
            <ArrowLeft className="size-4" />
            Volver al portal SMS
          </Link>
        </Button>

        <Button
          type="button"
          onClick={onSubmitAnother}
          className="h-10 gap-2 max-sm:w-full"
        >
          <PlusCircle className="size-4" />
          Enviar otro reporte
        </Button>
      </div>
    </div>
  );
}
