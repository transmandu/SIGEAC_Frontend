"use client";

import type { LucideIcon } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** Etiqueta de dato en mayúsculas pequeñas, común a todas las fichas. */
export const detailLabelClass =
  "text-[11px] font-medium uppercase tracking-wider text-muted-foreground/80";

interface DetailSectionProps {
  icon: LucideIcon;
  title: string;
  /** Aclara el contenido de la sección bajo el título. */
  description?: string;
  /** Acción o contador alineado a la derecha del encabezado. */
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
}

/**
 * Sección de lectura de las fichas del cuestionario y acta.
 * La cabecera es compacta para que el dato —no el contenedor— tenga el peso.
 */
export function DetailSection({
  icon: Icon,
  title,
  description,
  action,
  children,
  className,
  contentClassName,
}: DetailSectionProps) {
  return (
    <Card
      className={cn("overflow-hidden border-border/60 shadow-xs", className)}
    >
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 border-b border-border/60 px-5 py-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted/70 text-muted-foreground">
            <Icon className="size-4" />
          </span>
          <div className="min-w-0">
            <CardTitle className="text-sm font-semibold leading-tight">
              {title}
            </CardTitle>
            {description ? (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>
        </div>

        {action ? <div className="shrink-0">{action}</div> : null}
      </CardHeader>

      <CardContent className={cn("px-5 py-4", contentClassName)}>
        {children}
      </CardContent>
    </Card>
  );
}

/** Estado vacío consistente para las secciones de solo lectura. */
export function DetailEmpty({
  icon: Icon,
  children,
}: {
  icon: LucideIcon;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border/70 px-4 py-8 text-center">
      <Icon className="size-5 text-muted-foreground/60" />
      <p className="text-sm text-muted-foreground">{children}</p>
    </div>
  );
}
