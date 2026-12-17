"use client";

import { ControlItemFlagBadges } from "@/components/planificacion/controles/ControlItemFlagBadges";
import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ContentLayout } from "@/components/layout/ContentLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import LoadingPage from "@/components/misc/LoadingPage";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { CloseComplianceDialog } from "@/components/dialogs/mantenimiento/planificacion/CloseComplianceDialog";
import { StartComplianceDialog } from "@/components/dialogs/mantenimiento/planificacion/StartComplianceDialog";
import { AddComponentControlItemDialog } from "@/components/dialogs/mantenimiento/planificacion/AddComponentControlItemDialog";
import { useAuth } from "@/contexts/AuthContext";
import { ImportComponentComplianceHistoryDialog } from "@/components/dialogs/mantenimiento/planificacion/ImportComponentComplianceHistoryDialog";
import { useGetComponentControl } from "@/hooks/mantenimiento/planificacion/useGetComponentControl";
import { useGetAircraftDailyAverage } from "@/hooks/mantenimiento/planificacion/useGetAircraftDailyAverage";
import { useCompanyStore } from "@/stores/CompanyStore";
import {
  computeMaintenanceItem,
  fmtNumber,
  isAlerting,
  ItemStatus,
  STATUS_META,
  UNIT_SHORT,
} from "@/lib/maintenanceControlCalc";
import { comparePartsByOrder, partTypeLabel } from "@/lib/maintenancePartTypes";
import {
  COMPONENT_ACTION_LABELS,
  COMPONENT_LIMIT_KIND_LABELS,
} from "@/lib/componentControlLabels";
import {
  FormSection,
  selectTriggerClass,
} from "@/components/forms/mantenimiento/planificacion/_theme";
import {
  counterSourcePrefix,
  partCountersFor,
  partHasTso,
} from "@/components/forms/mantenimiento/planificacion/_shared";
import { ComponentControlItem, MaintenanceAircraftPart } from "@/types";
import { cn } from "@/lib/utils";
import { RecordAuditHistory } from "@/components/planificacion/auditoria/RecordAuditHistory";
import { SectionNav } from "@/components/misc/SectionNav";
import { ReorderableGroup } from "@/components/planificacion/controles/ReorderItemsPanel";
import { RetiredControlBanner } from "@/components/planificacion/controles/RetiredControlBanner";
import { RetiredItemsSection } from "@/components/planificacion/controles/RetiredItemsSection";
import { RetireRecordButton } from "@/components/planificacion/controles/RetireRecordButton";
import { useLinkComponentPendingWorkOrder } from "@/actions/mantenimiento/planificacion/control_componentes/actions";
import { EstimateValue } from "@/components/planificacion/controles/EstimateValue";
import { FarLegendItem } from "@/components/planificacion/controles/FarLegendItem";
import { RemainingValue } from "@/components/planificacion/controles/RemainingValue";
import { TruncatedText } from "@/components/planificacion/controles/TruncatedText";
import { WorkOrderCell } from "@/components/planificacion/controles/WorkOrderCell";
import { AddToQueueButton } from "@/components/planificacion/cola/AddToQueueButton";
import {
  AlertTriangle,
  Cog,
  Info,
  Plane,
  Search,
  SquarePen,
} from "lucide-react";

function InfoItem({
  label,
  value,
}: {
  label: string;
  value?: string | number;
}) {
  return (
    <div className="space-y-0.5">
      <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      <p className="text-sm font-semibold leading-tight">
        {value || (
          <span className="font-normal italic text-muted-foreground">
            No especificado
          </span>
        )}
      </p>
    </div>
  );
}

function InfoSection({
  title,
  bordered = false,
  children,
}: {
  title: string;
  bordered?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        bordered &&
          "border-t border-slate-400/30 pt-3 dark:border-slate-600/30",
      )}
    >
      <p className="mb-2 text-sm font-semibold text-muted-foreground">
        {title}
      </p>
      <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3 md:grid-cols-6">
        {children}
      </div>
    </div>
  );
}

function StatusLegend({
  remainingPercentage,
  hasOverrides,
}: {
  remainingPercentage: number;
  hasOverrides: boolean;
}) {
  const descriptions: Record<ItemStatus, string> = {
    OK: "Remanente por encima del doble del margen configurado.",
    WARNING: "Remanente dentro del doble del margen configurado.",
    CRITICAL: "Remanente dentro del margen configurado.",
    OVERDUE: "Ya superó la fecha, horas o ciclos límite.",
    NONE: "No tiene un cumplimiento vigente: inicie uno para que corra su reloj.",
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 text-muted-foreground"
        >
          <Info className="size-4" />
          ¿Qué significan los colores?
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80" align="end">
        <div className="space-y-3">
          <p className="text-sm font-medium">Estado según el remanente</p>
          <p className="text-xs text-muted-foreground">
            {hasOverrides
              ? `El margen es ${remainingPercentage}% salvo en los ítems que definen el suyo, indicado junto a su remanente.`
              : `Margen configurado: ${remainingPercentage}%.`}
          </p>
          {(Object.keys(STATUS_META) as ItemStatus[]).map((status) => (
            <div key={status} className="flex items-start gap-2">
              <span
                className={cn(
                  "mt-1 size-2 shrink-0 rounded-full",
                  STATUS_META[status].dot,
                )}
              />
              <div>
                <p className="text-sm font-medium leading-none">
                  {STATUS_META[status].label}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {descriptions[status]}
                </p>
              </div>
            </div>
          ))}
          <FarLegendItem />
        </div>
      </PopoverContent>
    </Popover>
  );
}

/**
 * Mismo ciclo que el Control de Mantenimiento: mandar el componente a la cola
 * de cumplimientos —siempre disponible, desde donde se crea la OT de todo lo
 * marcado (ver ComplianceQueueButton)— y registrar su cumplimiento, que es propio
 * de cada componente (acción, lecturas, proveedor).
 *
 * Con una OT abierta se muestra su número y el cumplimiento queda bloqueado
 * hasta que se cierre, pero encolar sigue permitido: el componente puede entrar
 * en una segunda orden o en un formato.
 */
function PrimaryItemAction({
  item,
  aircraftId,
  parentHours,
  parentCycles,
}: {
  item: ComponentControlItem;
  aircraftId: number | string;
  parentHours: number;
  parentCycles: number;
  company: string;
}) {
  if (!item.id) return null;

  const current = item.current_compliance;
  const itemName = `${item.description} — P/N ${item.part_number} · S/N ${item.serial}`;
  const units = item.intervals.map((interval) => interval.counting_method);

  return (
    <>
      <AddToQueueButton
        type="component_control_item"
        itemId={item.id}
        subject={`componente «${item.description} · S/N ${item.serial}»`}
      />

      {current ? (
        <CloseComplianceDialog
          kind="component"
          complianceId={current.id}
          subjectName={itemName}
          aircraftId={aircraftId}
          units={units}
          appliedDate={current.applied_date}
          defaultHours={parentHours}
          defaultCycles={parentCycles}
          currentProviderId={current.maintenance_provider_id}
          currentWorkOrder={current.work_order ?? null}
          defaultAction={item.action}
        />
      ) : (
        <StartComplianceDialog
          kind="component"
          subjectId={item.id}
          subjectName={itemName}
          aircraftId={aircraftId}
          units={units}
          defaultHours={parentHours}
          defaultCycles={parentCycles}
          defaultProviderId={item.maintenance_provider_id}
          defaultAction={item.action}
        />
      )}
    </>
  );
}

type ItemActionProps = Parameters<typeof PrimaryItemAction>[0];

function ItemActionCell({
  controlRetired,
  ...props
}: ItemActionProps & { controlRetired: boolean }) {
  if (!props.item.id || controlRetired) return null;

  return (
    <div className="flex flex-col items-end gap-0.5">
      <PrimaryItemAction {...props} />
      <RetireRecordButton
        recordType="component_control_item"
        recordId={props.item.id}
        subject={`componente «${props.item.description} · S/N ${props.item.serial}»`}
      />
    </div>
  );
}

// Anchos ajustados al contenido (con 12 px de margen por lado). En pantalla
// estrecha suman 1004 px y lo que sobre es de la columna del componente; en
// pantalla grande cada columna gana 8 px (2xl) o 20 px (1800 px) para que esa
// columna no se coma todo el sobrante y las demás respiren.
const COL = {
  limit: "w-28 2xl:w-30 min-[1800px]:w-33",
  applied: "w-29 2xl:w-31 min-[1800px]:w-34",
  since: "w-26 2xl:w-28 min-[1800px]:w-31",
  next: "w-28 2xl:w-30 min-[1800px]:w-33",
  remaining: "w-35 2xl:w-37 min-[1800px]:w-40",
  estimate: "w-27 2xl:w-29 min-[1800px]:w-32",
  provider: "w-34 2xl:w-36 min-[1800px]:w-39",
  workOrder: "w-30 2xl:w-32 min-[1800px]:w-35",
  actions: "w-14 2xl:w-16 min-[1800px]:w-19",
};

function ComponentsTable({
  items,
  parentHours,
  parentCycles,
  part,
  emptyLabel,
  company,
  aircraftId,
  controlRemainingPercentage,
  controlRetired,
}: {
  items: ComponentControlItem[];
  parentHours: number;
  parentCycles: number;
  part?: MaintenanceAircraftPart;
  emptyLabel: string;
  company: string;
  aircraftId: number | string;
  controlRemainingPercentage: number;
  controlRetired: boolean;
}) {
  const { selectedCompany } = useCompanyStore();
  const { linkComponentPendingWorkOrder } = useLinkComponentPendingWorkOrder();
  const selectedCompanySlug = selectedCompany?.slug;

  if (!items.length) {
    return <p className="text-sm italic text-muted-foreground">{emptyLabel}</p>;
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-400/40 dark:border-slate-600/40">
      {/* La columna del componente toma lo que sobra de las fijas (COL): en una
          laptop de 14" quedaba casi sin ancho y el nombre salía cortado. El
          mínimo (1004 + 200) le garantiza 200 px; con menos pantalla el
          contenedor desplaza en horizontal en vez de aplastarla. Si cambia
          COL, ajustar el mínimo. */}
      <Table className="table-fixed min-w-301 [&_td]:px-3 [&_th]:px-3">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="bg-muted/40 font-semibold">
              Componente
            </TableHead>
            <TableHead className={cn(COL.limit, "bg-muted/40 font-semibold")}>
              Límite
            </TableHead>
            <TableHead className={cn(COL.applied, "bg-muted/40 font-semibold")}>
              Último Cump.
            </TableHead>
            <TableHead className={cn(COL.since, "bg-muted/40 font-semibold")}>
              Desde OH
            </TableHead>
            <TableHead className={cn(COL.next, "bg-muted/40 font-semibold")}>
              Próximo
            </TableHead>
            <TableHead
              className={cn(COL.remaining, "bg-muted/40 font-semibold")}
            >
              Remanente
            </TableHead>
            <TableHead
              className={cn(COL.estimate, "bg-muted/40 font-semibold")}
            >
              Estimación
            </TableHead>
            <TableHead
              className={cn(COL.provider, "bg-muted/40 font-semibold")}
            >
              Realizado Por
            </TableHead>
            <TableHead
              className={cn(COL.workOrder, "bg-muted/40 font-semibold")}
            >
              Orden de Trabajo
            </TableHead>
            <TableHead className={cn(COL.actions, "bg-muted/40")} />
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => {
            const computed = computeMaintenanceItem(item);
            const meta = STATUS_META[computed.status];
            const pending = item.current_compliance?.work_order;
            return (
              <TableRow
                key={item.id}
                className={cn(
                  !computed.far && meta.row,
                  "transition-colors hover:bg-primary/3",
                )}
              >
                <TableCell className="font-medium">
                  <span className="block wrap-anywhere text-[15px] font-semibold">
                    {item.description}
                  </span>
                  <span className="block wrap-anywhere text-xs text-muted-foreground">
                    P/N {item.part_number} · S/N {item.serial}
                    {item.position ? ` · ${item.position}` : ""}
                  </span>
                  <span className="mt-1 flex flex-wrap items-center gap-1">
                    <Badge variant="outline" className="text-[10px]">
                      {COMPONENT_ACTION_LABELS[item.action]}
                    </Badge>
                    <ControlItemFlagBadges flags={item.flags} />
                  </span>
                </TableCell>
                <TableCell className={COL.limit}>
                  <TruncatedText>{computed.frequency}</TruncatedText>
                  {computed.extras.map((extra, i) => (
                    <TruncatedText
                      key={i}
                      className="text-xs text-muted-foreground"
                    >
                      {`Ó ${extra.frequency}`}
                    </TruncatedText>
                  ))}
                  <span className="block truncate text-[10px] text-muted-foreground/70">
                    {item.intervals
                      .map((iv) => COMPONENT_LIMIT_KIND_LABELS[iv.limit_kind])
                      .filter((v, i, a) => a.indexOf(v) === i)
                      .join(" · ")}
                  </span>
                </TableCell>
                <TableCell className={COL.applied}>
                  <TruncatedText>{computed.applied}</TruncatedText>
                  {computed.appliedSub && (
                    <TruncatedText className="text-xs text-muted-foreground">
                      {`${counterSourcePrefix(item) ?? "Padre"}: ${computed.appliedSub}`}
                    </TruncatedText>
                  )}
                  {computed.extras.map((extra, i) => {
                    const extraPrefix = counterSourcePrefix(item, extra.unit);
                    return extra.applied ? (
                      <TruncatedText
                        key={i}
                        className="text-xs text-muted-foreground"
                      >
                        {`${extraPrefix ? `${extraPrefix}: ` : ""}${extra.applied}`}
                      </TruncatedText>
                    ) : null;
                  })}
                </TableCell>
                <TableCell className={cn(COL.since, "truncate")}>
                  {(item.computed?.intervals ?? []).map((iv, i) => (
                    <span
                      key={i}
                      className={cn(
                        "block truncate",
                        i > 0 && "text-xs text-muted-foreground",
                      )}
                    >
                      {iv.since_event_value !== null
                        ? `${fmtNumber(iv.since_event_value)} ${UNIT_SHORT[iv.counting_method]}`
                        : "—"}
                    </span>
                  ))}
                </TableCell>
                <TableCell className={COL.next}>
                  <TruncatedText>{computed.next}</TruncatedText>
                  {computed.extras.map((extra, i) => (
                    <TruncatedText
                      key={i}
                      className="text-xs text-muted-foreground"
                    >
                      {extra.next}
                    </TruncatedText>
                  ))}
                </TableCell>
                <TableCell className={COL.remaining}>
                  <RemainingValue
                    value={computed.remaining}
                    textClass={meta.text}
                    dotClass={meta.dot}
                    ringClass={meta.ring}
                    far={computed.far}
                    ownPercentage={item.remaining_percentage}
                    ownPercentageHint={
                      <>
                        Margen propio de este ítem, distinto del{" "}
                        {controlRemainingPercentage}% del control
                      </>
                    }
                  />
                  {computed.extras.map((extra, i) => (
                    <span
                      key={i}
                      className={cn(
                        "block truncate text-xs",
                        extra.status
                          ? STATUS_META[extra.status].text
                          : "text-muted-foreground",
                      )}
                    >
                      {extra.remaining}
                    </span>
                  ))}
                </TableCell>
                <TableCell className={COL.estimate}>
                  <EstimateValue
                    estimate={computed.estimate}
                    estimateIn={computed.estimateIn}
                    far={computed.far}
                    alerting={isAlerting(computed)}
                    hasExtras={computed.extras.length > 0}
                  />
                  {computed.extras.map((extra, i) => (
                    <span
                      key={i}
                      className="block truncate text-xs text-muted-foreground"
                    >
                      {extra.estimate}
                    </span>
                  ))}
                </TableCell>
                <TableCell className={COL.provider}>
                  <TruncatedText>{computed.providerName}</TruncatedText>
                </TableCell>
                <TableCell className={COL.workOrder}>
                  <WorkOrderCell
                    company={company}
                    aircraftId={aircraftId}
                    subject={`componente «${item.description} · S/N ${item.serial}»`}
                    taskDescription={`${COMPONENT_ACTION_LABELS[item.action]} — ${item.declared_description?.trim() || item.description} (P/N ${item.part_number}, S/N ${item.serial})`}
                    previous={item.last_completed_compliance?.work_order}
                    current={pending}
                    readOnly={
                      controlRetired || !item.id || !item.current_compliance
                    }
                    onWorkOrderCreated={(workOrder) =>
                      linkComponentPendingWorkOrder.mutateAsync({
                        company: selectedCompanySlug!,
                        itemId: item.id!,
                        workOrderId: workOrder.id,
                      })
                    }
                  />
                </TableCell>
                <TableCell className={COL.actions}>
                  {(() => {
                    const counters =
                      part && item.counter_source === "TSO"
                        ? partCountersFor(part, "TSO")
                        : { hours: parentHours, cycles: parentCycles };
                    return (
                      <ItemActionCell
                        item={item}
                        company={company}
                        aircraftId={aircraftId}
                        parentHours={counters.hours}
                        parentCycles={counters.cycles}
                        controlRetired={controlRetired}
                      />
                    );
                  })()}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

const ComponentControlDetailPage = () => {
  const { id, company } = useParams<{ id: string; company: string }>();
  const { selectedCompany } = useCompanyStore();
  const { user } = useAuth();
  const isSuperuser = !!user?.roles?.some((r) => r.name === "SUPERUSER");
  const {
    data: control,
    isPending,
    isError,
  } = useGetComponentControl(selectedCompany?.slug, id);
  const { data: dailyAverage } = useGetAircraftDailyAverage(
    selectedCompany?.slug,
    control?.aircraft?.acronym,
  );

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [onlyHazardous, setOnlyHazardous] = useState(false);

  const activeItems = useMemo(
    () => (control?.items ?? []).filter((i) => !i.retired_at),
    [control],
  );

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return activeItems.filter((item) => {
      if (onlyHazardous && !item.flags?.includes("HAZARDOUS")) return false;
      if (status !== "all" && computeMaintenanceItem(item).status !== status)
        return false;
      if (needle) {
        const haystack = [
          item.description,
          item.part_number,
          item.serial,
          item.position,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });
  }, [activeItems, onlyHazardous, status, search]);

  if (isPending) return <LoadingPage />;

  if (isError || !control) {
    return (
      <ContentLayout title="Control de Componentes">
        <PageHeader className="mb-6" />
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            No se pudo cargar el control de componentes.
          </AlertDescription>
        </Alert>
      </ContentLayout>
    );
  }

  const remainingPercentage = Number(control.remaining_percentage);
  const controlRetired = !!control.retired_at;
  const hasPercentageOverrides = activeItems.some(
    (item) =>
      item.remaining_percentage !== null &&
      item.remaining_percentage !== undefined,
  );

  // Padres presentes entre los componentes, ordenados motor → hélice → resto y
  // numerados por tipo ("Motor 1 - serial"), igual que el Control de Mantenimiento.
  const parentsById = new Map<string, MaintenanceAircraftPart>();
  activeItems.forEach((item) => {
    if (item.aircraft_part && item.aircraft_part_id) {
      parentsById.set(String(item.aircraft_part_id), item.aircraft_part);
    }
  });
  const counters: Record<string, number> = {};
  const parents = Array.from(parentsById.entries())
    .sort(([, a], [, b]) => comparePartsByOrder(a, b))
    .map(([partId, part]) => {
      const type = (part.type ?? "").toUpperCase();
      counters[type] = (counters[type] ?? 0) + 1;
      const typeLabel = `${partTypeLabel(part.type)} ${counters[type]}`;
      return {
        id: partId,
        part,
        typeLabel,
        label: `${typeLabel}${part.serial ? ` - ${part.serial}` : ""}`,
      };
    });

  const fuselageItems = filtered.filter((i) => !i.aircraft_part_id);
  // El orden se edita sobre el grupo completo, no sobre lo que deja ver el filtro.
  const orderableItems = (belongs: (item: ComponentControlItem) => boolean) =>
    activeItems.flatMap((item) =>
      item.id && belongs(item)
        ? [{ id: item.id, label: `${item.description} · S/N ${item.serial}` }]
        : [],
    );
  const aircraftHours = Number(control.aircraft?.flight_hours ?? 0);
  const aircraftCycles = Number(control.aircraft?.flight_cycles ?? 0);

  return (
    <ContentLayout title={control.title}>
      {/* En oscuro el gris "muted" (65 % de luz) se perdía en textos de 10-12 px
          sobre el fondo azul marino; aquí sube a 80 % solo dentro de esta
          pantalla (el diálogo y los tooltips quedan fuera: son portales). Se
          redefine `--color-muted-foreground` y no `--muted-foreground`: la
          utilidad usa la primera, que el tema resuelve en :root, así que
          cambiar la segunda en un descendiente no tiene efecto. */}
      <div className="flex flex-col gap-6 dark:[--color-muted-foreground:hsl(226_5%_80%)]">
        <PageHeader currentLabel={control.title} />

        <div className="flex flex-col gap-2 border-b pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col">
            <h1 className="text-3xl font-semibold tracking-tight">
              {control.title}
            </h1>
            {control.description && (
              <p className="text-sm text-muted-foreground">
                {control.description}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <StatusLegend
              remainingPercentage={remainingPercentage}
              hasOverrides={hasPercentageOverrides}
            />
            <RecordAuditHistory
              subjectType="component_control"
              subjectId={control.id}
              filename={`historial_control_componentes_${control.aircraft?.acronym ?? control.id}`}
            />
            {!controlRetired && (
              <>
                {isSuperuser && (
                  <ImportComponentComplianceHistoryDialog
                    controlId={control.id}
                    items={activeItems}
                  />
                )}
                <ActionTriggerButton asChild>
                  <Link
                    href={`/${company}/planificacion/control_componentes/editar/${control.id}`}
                  >
                    <SquarePen className="mr-2 size-4" />
                    Editar
                  </Link>
                </ActionTriggerButton>
              </>
            )}
          </div>
        </div>

        <RetiredControlBanner
          control={control}
          recordType="component_control"
          noun="control de componentes"
        />
        <SectionNav
          items={[
            { id: "cc-info", label: "Información", icon: Info },
            { id: "cc-aircraft", label: "Fuselaje", icon: Plane },
            ...parents.map(({ id: partId, label }) => ({
              id: `cc-part-${partId}`,
              label,
              icon: Cog,
            })),
          ]}
        />

        <FormSection
          icon={Info}
          title="Información General"
          collapsible
          id="cc-info"
          storageKey="cc:info"
        >
          <div className="space-y-3">
            <InfoSection title="Control">
              <InfoItem
                label="% Remanente para Alerta"
                value={`${remainingPercentage}%${hasPercentageOverrides ? " (general)" : ""}`}
              />
              <InfoItem
                label="Manual de Referencia"
                value={
                  control.has_reference_manual
                    ? (control.reference_manual ?? undefined)
                    : undefined
                }
              />
              <InfoItem
                label="Componentes activos"
                value={activeItems.length}
              />
            </InfoSection>

            <InfoSection title="Aeronave" bordered>
              <InfoItem label="Matrícula" value={control.aircraft?.acronym} />
              <InfoItem
                label="Marca"
                value={control.aircraft?.manufacturer?.name}
              />
              <InfoItem label="Modelo" value={control.aircraft?.model} />
              <InfoItem label="Serial" value={control.aircraft?.serial} />
              <InfoItem
                label="Horas Totales"
                value={`${fmtNumber(aircraftHours)} hrs`}
              />
              <InfoItem
                label="Ciclos Totales"
                value={fmtNumber(aircraftCycles)}
              />
              <InfoItem
                label={`Promedio Horas/Día (${dailyAverage?.days_considered ?? 30}d)`}
                value={
                  dailyAverage
                    ? `${fmtNumber(dailyAverage.daily_average_hours)} hrs`
                    : undefined
                }
              />
              <InfoItem
                label={`Promedio Ciclos/Día (${dailyAverage?.days_considered ?? 30}d)`}
                value={
                  dailyAverage
                    ? fmtNumber(dailyAverage.daily_average_cycles)
                    : undefined
                }
              />
            </InfoSection>

            {parents.map(({ id: partId, part, label }) => (
              <InfoSection key={partId} title={label} bordered>
                <InfoItem label="Tipo" value={partTypeLabel(part.type)} />
                <InfoItem label="Número de Parte" value={part.part_number} />
                <InfoItem label="Serial" value={part.serial ?? undefined} />
                <InfoItem
                  label="TSN"
                  value={
                    part.time_since_new != null
                      ? `${fmtNumber(Number(part.time_since_new))} hrs`
                      : undefined
                  }
                />
                {part.time_since_overhaul != null && (
                  <InfoItem
                    label="TSO"
                    value={`${fmtNumber(Number(part.time_since_overhaul))} hrs`}
                  />
                )}
                <InfoItem
                  label="CSN"
                  value={
                    part.cycles_since_new != null
                      ? fmtNumber(Number(part.cycles_since_new))
                      : undefined
                  }
                />
                {part.cycles_since_overhaul != null && (
                  <InfoItem
                    label="CSO"
                    value={fmtNumber(Number(part.cycles_since_overhaul))}
                  />
                )}
              </InfoSection>
            ))}
          </div>
        </FormSection>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por descripción, P/N o S/N..."
              className="h-10 pl-9 text-sm"
            />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className={cn(selectTriggerClass, "w-full sm:w-48")}>
              <SelectValue placeholder="Estado" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los estados</SelectItem>
              {(Object.keys(STATUS_META) as ItemStatus[]).map((s) => (
                <SelectItem key={s} value={s}>
                  {STATUS_META[s].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant={onlyHazardous ? "default" : "outline"}
            size="sm"
            onClick={() => setOnlyHazardous((v) => !v)}
            className="h-10 gap-1.5"
          >
            <AlertTriangle className="size-4" />
            Mercancía peligrosa
          </Button>
        </div>

        <ReorderableGroup
          resource="component-controls"
          controlId={control.id}
          items={orderableItems((i) => !i.aircraft_part_id)}
          disabled={controlRetired}
        >
          {({ button, wrap }) => (
            <FormSection
              icon={Plane}
              title="Fuselaje"
              collapsible
              id="cc-aircraft"
              storageKey="cc:aircraft"
              hint="Componentes medidos contra las horas/ciclos de la aeronave."
              action={
                <div className="flex items-center gap-1">
                  {button}
                  {!controlRetired && (
                    <AddComponentControlItemDialog
                      controlId={control.id}
                      sectionLabel="Fuselaje"
                      currentHours={aircraftHours}
                      currentCycles={aircraftCycles}
                    />
                  )}
                </div>
              }
            >
              {wrap(
                <ComponentsTable
                  items={fuselageItems}
                  parentHours={aircraftHours}
                  parentCycles={aircraftCycles}
                  emptyLabel="Ningún componente del fuselaje coincide con el filtro."
                  company={company}
                  aircraftId={control.aircraft.id}
                  controlRemainingPercentage={remainingPercentage}
                  controlRetired={controlRetired}
                />,
              )}
            </FormSection>
          )}
        </ReorderableGroup>

        {parents.map(({ id: partId, part, label, typeLabel }) => (
          <ReorderableGroup
            key={partId}
            resource="component-controls"
            controlId={control.id}
            items={orderableItems((i) => String(i.aircraft_part_id) === partId)}
            disabled={controlRetired}
          >
            {({ button, wrap }) => (
              <FormSection
                collapsible
                id={`cc-part-${partId}`}
                storageKey={`cc:part:${partId}`}
                icon={Cog}
                title={
                  <>
                    {typeLabel}
                    {part.serial && (
                      <>
                        {" "}
                        <span className="text-muted-foreground">S/N:</span>{" "}
                        {part.serial}
                      </>
                    )}
                  </>
                }
                hint={`Componentes medidos contra el TSN/CSN de ${label}.`}
                action={
                  <div className="flex items-center gap-1">
                    {button}
                    {!controlRetired && (
                      <AddComponentControlItemDialog
                        controlId={control.id}
                        aircraftPartId={partId}
                        sectionLabel={label}
                        currentHours={Number(part.time_since_new ?? 0)}
                        currentCycles={Number(part.cycles_since_new ?? 0)}
                        hasTso={partHasTso(part)}
                      />
                    )}
                  </div>
                }
              >
                {wrap(
                  <ComponentsTable
                    items={filtered.filter(
                      (i) => String(i.aircraft_part_id) === partId,
                    )}
                    part={part}
                    parentHours={Number(part.time_since_new ?? 0)}
                    parentCycles={Number(part.cycles_since_new ?? 0)}
                    emptyLabel="Ningún componente de esta parte coincide con el filtro."
                    company={company}
                    aircraftId={control.aircraft.id}
                    controlRemainingPercentage={remainingPercentage}
                    controlRetired={controlRetired}
                  />,
                )}
              </FormSection>
            )}
          </ReorderableGroup>
        ))}

        <RetiredItemsSection
          canRestore={!controlRetired}
          rows={(control.items ?? [])
            .filter((item) => item.retired_at && item.id)
            .map((item) => ({
              id: item.id!,
              recordType: "component_control_item" as const,
              label: item.description,
              detail: `P/N ${item.part_number} · S/N ${item.serial}`,
              subject: `componente «${item.description} · S/N ${item.serial}»`,
              retired_at: item.retired_at!,
              retired_by: item.retired_by,
            }))}
        />
      </div>
    </ContentLayout>
  );
};

export default ComponentControlDetailPage;
