"use client";

import type { ReactNode } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { cn } from "@/lib/utils";

interface CoursesPageHeaderProps {
  title: string;
  description: string;
  currentLabel?: string;
  actions?: ReactNode;
  className?: string;
}

/**
 * Cabecera estándar del bloque `general/cursos`. Sigue la jerarquía visual de
 * la Guía Maestra sin acoplarse a `SettingsListPage`.
 */
export function CoursesPageHeader({
  title,
  description,
  currentLabel,
  actions,
  className,
}: CoursesPageHeaderProps) {
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <PageHeader currentLabel={currentLabel} />

      <div className="flex flex-col gap-3 border-b border-border/60 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {title}
          </h1>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>

        {actions ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2 max-sm:w-full max-sm:*:flex-1">
            {actions}
          </div>
        ) : null}
      </div>
    </div>
  );
}
