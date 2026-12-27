"use client";

import { formatCondition } from "@/lib/warehouse/conditions";

interface ConditionDisplayProps {
  condition?: string | null;
}

/**
 * Muestra la condición aeronáutica en inglés como texto principal y su
 * traducción al español entre paréntesis como subtexto en una segunda línea.
 */
export function ConditionDisplay({ condition }: ConditionDisplayProps) {
  const formatted = formatCondition(condition);
  if (!formatted) {
    return (
      <div className="text-center text-sm text-muted-foreground">—</div>
    );
  }

  const hasTranslation =
    formatted.es.toLowerCase() !== formatted.en.toLowerCase();

  return (
    <div className="flex flex-col items-center leading-tight">
      <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
        {formatted.en}
      </span>
      {hasTranslation && (
        <span className="text-xs text-muted-foreground">({formatted.es})</span>
      )}
    </div>
  );
}
