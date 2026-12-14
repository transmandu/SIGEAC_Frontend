"use client";

import { useMemo } from "react";
import { AlertTriangle, Radio } from "lucide-react";

import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { EmptyState } from "@/components/misc/EmptyState";
import { TagBadge } from "@/components/misc/TagBadge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetAllCalendarVisibilityRules } from "@/hooks/general/calendario/useGetAllCalendarVisibilityRules";
import { useGetCalendarEventSources } from "@/hooks/general/calendario/useGetCalendarEventSources";
import { VisibilityRulesEditor } from "./VisibilityRulesEditor";

const ACCORDION_ITEM_CLASS =
  "rounded-xl border! border-slate-200! bg-white dark:border-slate-700/60! dark:bg-slate-900/60";

const SOURCE_HINTS: Record<string, string> = {
  employee_birthday:
    "Todos los miembros de la empresa ven los cumpleaños de los compañeros de su localidad. Las reglas configuradas aquí permiten elevar el acceso para ver todas las localidades (por ejemplo, Presidencia o RRHH) o excluir usuarios puntuales.",
  sms_course:
    "Los visualiza el personal afiliado a SMS que esté inscrito en ese curso puntual. La inscripción real determina el acceso, por lo que no suele requerir reglas aquí.",
};

interface SourceAccessPanelProps {
  company: string;
}

export function SourceAccessPanel({ company }: SourceAccessPanelProps) {
  const {
    data: sources = [],
    isLoading: isLoadingSources,
    isError: isErrorSources,
    refetch: refetchSources,
  } = useGetCalendarEventSources(company);
  const { data: allRules = [], isLoading: isLoadingRules } =
    useGetAllCalendarVisibilityRules(company);

  const rulesBySource = useMemo(() => {
    const map: Record<string, typeof allRules> = {};
    for (const rule of allRules) {
      if (rule.scope_type !== "SOURCE" || !rule.source_key) continue;
      (map[rule.source_key] ??= []).push(rule);
    }
    return map;
  }, [allRules]);

  if (isLoadingSources) {
    return (
      <div className="flex flex-col gap-2.5">
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-14 w-full rounded-xl" />
      </div>
    );
  }

  if (isErrorSources) {
    return (
      <EmptyState
        icon={AlertTriangle}
        tone="error"
        title="No se pudieron cargar las fuentes"
        description="Ocurrió un problema al consultar las fuentes del calendario."
        action={
          <ActionTriggerButton type="button" onClick={() => refetchSources()}>
            Reintentar
          </ActionTriggerButton>
        }
      />
    );
  }

  if (sources.length === 0) {
    return (
      <EmptyState
        icon={Radio}
        title="Sin fuentes disponibles"
        description="No hay fuentes de sistema activas en esta empresa."
      />
    );
  }

  return (
    <Accordion type="multiple" className="flex flex-col gap-2.5">
      {sources.map((source) => {
        const count = (rulesBySource[source.key] ?? []).length;

        return (
          <AccordionItem
            key={source.key}
            value={source.key}
            className={ACCORDION_ITEM_CLASS}
          >
            <AccordionTrigger className="px-4 py-3.5 text-sm font-semibold hover:no-underline data-[state=open]:pb-2">
              <span className="flex flex-wrap items-center gap-2.5">
                <Radio className="size-4 shrink-0 text-primary" />
                <span>{source.label}</span>
                {count > 0 && (
                  <TagBadge tone="blue">
                    {count} {count === 1 ? "regla" : "reglas"}
                  </TagBadge>
                )}
              </span>
            </AccordionTrigger>
            <AccordionContent className="px-4 pb-4 pt-2!">
              <VisibilityRulesEditor
                company={company}
                subject={{ sourceKey: source.key }}
                rules={rulesBySource[source.key] ?? []}
                isLoading={isLoadingRules}
                visibilityDefault={source.visibility_default}
                hint={SOURCE_HINTS[source.key]}
              />
            </AccordionContent>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}
