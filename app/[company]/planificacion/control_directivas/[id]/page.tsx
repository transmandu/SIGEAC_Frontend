"use client";

import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ContentLayout } from "@/components/layout/ContentLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import ProtectedLayout from "@/components/layout/ProtectedLayout";
import LoadingPage from "@/components/misc/LoadingPage";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { AddDirectiveControlItemDialog } from "@/components/dialogs/mantenimiento/planificacion/AddDirectiveControlItemDialog";
import { useAuth } from "@/contexts/AuthContext";
import { ImportDirectiveComplianceHistoryDialog } from "@/components/dialogs/mantenimiento/planificacion/ImportDirectiveComplianceHistoryDialog";
import { useGetDirectiveControl } from "@/hooks/mantenimiento/planificacion/useGetDirectiveControl";
import { useCompanyStore } from "@/stores/CompanyStore";
import {
  computeMaintenanceItem,
  fmtNumber,
  ItemStatus,
  STATUS_META,
} from "@/lib/maintenanceControlCalc";
import {
  DIRECTIVE_AUTHORITY_LABELS,
  DIRECTIVE_COMPLIANCE_TYPE_LABELS,
} from "@/lib/directiveControlLabels";
import { comparePartsByOrder, partTypeLabel } from "@/lib/maintenancePartTypes";
import {
  FormSection,
  selectTriggerClass,
} from "@/components/forms/mantenimiento/planificacion/_theme";
import {
  counterSourcePrefix,
  partCountersFor,
  partHasTso,
} from "@/components/forms/mantenimiento/planificacion/_shared";
import {
  DirectiveControl,
  DirectiveControlItem,
  MaintenanceAircraftPart,
} from "@/types";
import { cn, formatDate } from "@/lib/utils";
import { RecordAuditHistory } from "@/components/planificacion/auditoria/RecordAuditHistory";
import { SectionNav } from "@/components/misc/SectionNav";
import { ReorderableGroup } from "@/components/planificacion/controles/ReorderItemsPanel";
import { RetiredControlBanner } from "@/components/planificacion/controles/RetiredControlBanner";
import { RetiredItemsSection } from "@/components/planificacion/controles/RetiredItemsSection";
import { RetireRecordButton } from "@/components/planificacion/controles/RetireRecordButton";
import { useLinkDirectivePendingWorkOrder } from "@/actions/mantenimiento/planificacion/control_directivas/actions";
import { RemainingValue } from "@/components/planificacion/controles/RemainingValue";
import { TruncatedText } from "@/components/planificacion/controles/TruncatedText";
import { WorkOrderCell } from "@/components/planificacion/controles/WorkOrderCell";
import { AddToQueueButton } from "@/components/planificacion/cola/AddToQueueButton";
import {
  AlertTriangle,
  CheckCircle2,
  Cog,
  Info,
  Plane,
  Search,
  ShieldAlert,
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

/**
 * Mismo ciclo que los otros controles. Una AD aplicable sin plazo también
 * puede registrar cumplimiento (el backend solo exige que sea aplicable y no
 * esté cerrada).
 *
 * Una AD de única vez ya cumplida no ofrece nada: no hay cumplimiento que
 * registrar ni trabajo que ordenar, así que tampoco se encola.
 */
function PrimaryItemAction({
  item,
  aircraftId,
  currentHours,
  currentCycles,
}: {
  item: DirectiveControlItem;
  company: string;
  aircraftId: number | string;
  currentHours: number;
  currentCycles: number;
}) {
  if (!item.id || item.complied_at) return null;

  const current = item.current_compliance;
  const itemName = `AD ${item.ad_number} — ${item.description}`;
  const units = item.intervals.map((interval) => interval.counting_method);

  return (
    <>
      <AddToQueueButton
        type="directive_control_item"
        itemId={item.id}
        subject={`AD «${item.ad_number}»`}
      />

      {current ? (
        <CloseComplianceDialog
          kind="directive"
          complianceId={current.id}
          subjectName={itemName}
          aircraftId={aircraftId}
          units={units}
          appliedDate={current.applied_date}
          defaultHours={currentHours}
          defaultCycles={currentCycles}
          currentProviderId={current.maintenance_provider_id}
          currentWorkOrder={current.work_order ?? null}
          // Una AD de única vez, una vez cumplida, no admite otro cumplimiento.
          canStartNext={item.compliance_type !== "ONE_TIME"}
          defaultMethod={item.compliance_method}
        />
      ) : (
        <StartComplianceDialog
          kind="directive"
          subjectId={item.id}
          subjectName={itemName}
          aircraftId={aircraftId}
          units={units}
          defaultHours={currentHours}
          defaultCycles={currentCycles}
          defaultProviderId={item.maintenance_provider_id}
          defaultMethod={item.compliance_method}
        />
      )}
    </>
  );
}

type ItemActionProps = Parameters<typeof PrimaryItemAction>[0];

/** La baja no depende de la aplicabilidad: una AD no aplicable también puede salir del control. */
function ItemActionCell({
  controlRetired,
  ...props
}: ItemActionProps & { controlRetired: boolean }) {
  if (!props.item.id || controlRetired) return null;

  return (
    <div className="flex flex-col items-end gap-0.5">
      <PrimaryItemAction {...props} />
      <RetireRecordButton
        recordType="directive_control_item"
        recordId={props.item.id}
        subject={`AD «${props.item.ad_number}»`}
      />
    </div>
  );
}

// Anchos ajustados al contenido (con 12 px de margen por lado). En pantalla
// estrecha suman 868 px y lo que sobre es de la columna de la directiva; en
// pantalla grande cada columna gana 8 px (2xl) o 20 px (1800 px) para que esa
// columna no se coma todo el sobrante y las demás respiren.
const COL = {
  type: "w-22 2xl:w-24 min-[1800px]:w-27",
  limit: "w-26 2xl:w-28 min-[1800px]:w-31",
  applied: "w-29 2xl:w-31 min-[1800px]:w-34",
  next: "w-27 2xl:w-29 min-[1800px]:w-32",
  remaining: "w-35 2xl:w-37 min-[1800px]:w-40",
  provider: "w-34 2xl:w-36 min-[1800px]:w-39",
  workOrder: "w-30 2xl:w-32 min-[1800px]:w-35",
  actions: "w-14 2xl:w-16 min-[1800px]:w-19",
};

const DirectiveControlDetailPage = () => {
  const { id, company } = useParams<{ id: string; company: string }>();
  const { selectedCompany } = useCompanyStore();
  const { user } = useAuth();
  const isSuperuser = !!user?.roles?.some((r) => r.name === "SUPERUSER");
  const {
    data: control,
    isPending,
    isError,
  } = useGetDirectiveControl(selectedCompany?.slug, id);

  const [search, setSearch] = useState("");
  const [authority, setAuthority] = useState("all");
  const [status, setStatus] = useState("all");

  const items = useMemo(
    () => (control?.items ?? []).filter((item) => !item.retired_at),
    [control],
  );

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return items.filter((item) => {
      if (authority !== "all" && item.authority !== authority) return false;
      if (status === "COMPLIED" && !item.complied_at) return false;
      if (
        status !== "all" &&
        status !== "COMPLIED" &&
        item.computed?.status !== status
      )
        return false;
      if (needle) {
        const haystack = [
          item.ad_number,
          item.description,
          item.reference_document,
          item.compliance_method,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });
  }, [items, authority, status, search]);

  if (isPending)
    return (
      <ProtectedLayout roles={["SUPERUSER"]}>
        <LoadingPage />
      </ProtectedLayout>
    );

  if (isError || !control) {
    return (
      <ProtectedLayout roles={["SUPERUSER"]}>
        <ContentLayout title="Control de Directivas">
          <PageHeader className="mb-6" />
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>
              No se pudo cargar el control de directivas.
            </AlertDescription>
          </Alert>
        </ContentLayout>
      </ProtectedLayout>
    );
  }

  const remainingPercentage = Number(control.remaining_percentage);
  const controlRetired = !!control.retired_at;
  const hasPercentageOverrides = items.some(
    (item) =>
      item.remaining_percentage !== null &&
      item.remaining_percentage !== undefined,
  );
  const aircraftHours = Number(control.aircraft?.flight_hours ?? 0);
  const aircraftCycles = Number(control.aircraft?.flight_cycles ?? 0);

  // Conjuntos presentes entre las AD, numerados por tipo ("Motor 1 - serial")
  // igual que en los otros controles.
  const parentsById = new Map<string, MaintenanceAircraftPart>();
  items.forEach((item) => {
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
  const orderableItems = (belongs: (item: DirectiveControlItem) => boolean) =>
    items.flatMap((item) =>
      item.id && belongs(item)
        ? [
            {
              id: item.id,
              label: `AD ${item.ad_number}${item.revision ? ` ${item.revision}` : ""} · ${item.description}`,
            },
          ]
        : [],
    );

  const recurrentCount = items.filter(
    (i) => i.compliance_type === "RECURRENT",
  ).length;
  const withDeadlineCount = items.filter((i) => i.computed).length;
  const compliedCount = items.filter((i) => i.complied_at).length;

  return (
    <ProtectedLayout roles={["SUPERUSER"]}>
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
              <RecordAuditHistory
                subjectType="directive_control"
                subjectId={control.id}
                filename={`historial_control_directivas_${control.aircraft?.acronym ?? control.id}`}
              />
              {!controlRetired && (
                <>
                  {isSuperuser && (
                    <ImportDirectiveComplianceHistoryDialog
                      controlId={control.id}
                      items={items}
                    />
                  )}
                  <ActionTriggerButton asChild>
                    <Link
                      href={`/${company}/planificacion/control_directivas/editar/${control.id}`}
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
            recordType="directive_control"
            noun="control de directivas"
          />
          <SectionNav
            items={[
              { id: "dc-info", label: "Información", icon: Info },
              { id: "dc-aircraft", label: "Aeronave", icon: Plane },
              ...parents.map(({ id: partId, label }) => ({
                id: `dc-part-${partId}`,
                label,
                icon: Cog,
              })),
            ]}
          />

          <FormSection
            icon={Info}
            title="Información General"
            collapsible
            id="dc-info"
            storageKey="dc:info"
          >
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3 md:grid-cols-6">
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
              <InfoItem label="AD cargadas" value={items.length} />
              <InfoItem label="Con plazo activo" value={withDeadlineCount} />
              <InfoItem label="Recurrentes" value={recurrentCount} />
              <InfoItem label="Cumplidas (única vez)" value={compliedCount} />
            </div>
          </FormSection>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por N° de AD o asunto..."
                className="h-10 pl-9 text-sm"
              />
            </div>
            <Select value={authority} onValueChange={setAuthority}>
              <SelectTrigger
                className={cn(selectTriggerClass, "w-full sm:w-40")}
              >
                <SelectValue placeholder="Autoridad" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toda autoridad</SelectItem>
                {Object.entries(DIRECTIVE_AUTHORITY_LABELS).map(
                  ([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger
                className={cn(selectTriggerClass, "w-full sm:w-48")}
              >
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los estados</SelectItem>
                <SelectItem value="COMPLIED">Cumplidas</SelectItem>
                {(Object.keys(STATUS_META) as ItemStatus[]).map((s) => (
                  <SelectItem key={s} value={s}>
                    {STATUS_META[s].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <ReorderableGroup
            resource="directive-controls"
            controlId={control.id}
            items={orderableItems((i) => !i.aircraft_part_id)}
            disabled={controlRetired}
          >
            {({ button, wrap }) => (
              <FormSection
                icon={Plane}
                title="Aeronave"
                collapsible
                id="dc-aircraft"
                storageKey="dc:aircraft"
                hint="Directivas que afectan a la aeronave en su conjunto."
                action={
                  <div className="flex items-center gap-1">
                    {button}
                    {!controlRetired && (
                      <AddDirectiveControlItemDialog
                        controlId={control.id}
                        sectionLabel="Aeronave"
                        currentHours={aircraftHours}
                        currentCycles={aircraftCycles}
                      />
                    )}
                  </div>
                }
              >
                {wrap(
                  <DirectivesTable
                    items={fuselageItems}
                    emptyLabel="Ninguna directiva de la aeronave coincide con el filtro."
                    company={company}
                    control={control}
                    currentHours={aircraftHours}
                    currentCycles={aircraftCycles}
                    remainingPercentage={remainingPercentage}
                  />,
                )}
              </FormSection>
            )}
          </ReorderableGroup>

          {parents.map(({ id: partId, part, label, typeLabel }) => (
            <ReorderableGroup
              key={partId}
              resource="directive-controls"
              controlId={control.id}
              items={orderableItems(
                (i) => String(i.aircraft_part_id) === partId,
              )}
              disabled={controlRetired}
            >
              {({ button, wrap }) => (
                <FormSection
                  collapsible
                  id={`dc-part-${partId}`}
                  storageKey={`dc:part:${partId}`}
                  icon={Cog}
                  title={
                    <>
                      {typeLabel}
                      {part.serial && (
                        <>
                          {" "}
                          <span className="text-muted-foreground">
                            S/N:
                          </span>{" "}
                          {part.serial}
                        </>
                      )}
                    </>
                  }
                  hint={`Directivas medidas contra el TSN/CSN de ${label}.`}
                  action={
                    <div className="flex items-center gap-1">
                      {button}
                      {!controlRetired && (
                        <AddDirectiveControlItemDialog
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
                    <DirectivesTable
                      items={filtered.filter(
                        (i) => String(i.aircraft_part_id) === partId,
                      )}
                      part={part}
                      emptyLabel="Ninguna directiva de este conjunto coincide con el filtro."
                      company={company}
                      control={control}
                      currentHours={Number(part.time_since_new ?? 0)}
                      currentCycles={Number(part.cycles_since_new ?? 0)}
                      remainingPercentage={remainingPercentage}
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
                recordType: "directive_control_item" as const,
                label: `AD ${item.ad_number}${item.revision ? ` ${item.revision}` : ""}`,
                detail: item.description,
                subject: `AD «${item.ad_number}»`,
                retired_at: item.retired_at!,
                retired_by: item.retired_by,
              }))}
          />
        </div>
      </ContentLayout>
    </ProtectedLayout>
  );
};

function DirectivesTable({
  items,
  part,
  emptyLabel,
  company,
  control,
  currentHours,
  currentCycles,
  remainingPercentage,
}: {
  items: DirectiveControlItem[];
  part?: MaintenanceAircraftPart;
  emptyLabel: string;
  company: string;
  control: DirectiveControl;
  currentHours: number;
  currentCycles: number;
  remainingPercentage: number;
}) {
  const { selectedCompany } = useCompanyStore();
  const { linkDirectivePendingWorkOrder } = useLinkDirectivePendingWorkOrder();
  const selectedCompanySlug = selectedCompany?.slug;

  if (!items.length) {
    return <p className="text-sm italic text-muted-foreground">{emptyLabel}</p>;
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-400/40 dark:border-slate-600/40">
      {/* La columna de la directiva toma lo que sobra de las fijas (COL): en
          una laptop de 14" quedaba casi sin ancho y el texto salía cortado.
          El mínimo (868 + 200) le garantiza 200 px; con menos pantalla el
          contenedor desplaza en horizontal. Si cambia COL, ajustar el mínimo. */}
      <Table className="table-fixed min-w-267 [&_td]:px-3 [&_th]:px-3">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="bg-muted/40 font-semibold">
              Directiva
            </TableHead>
            <TableHead className={cn(COL.type, "bg-muted/40 font-semibold")}>
              Tipo
            </TableHead>
            <TableHead className={cn(COL.limit, "bg-muted/40 font-semibold")}>
              Plazo
            </TableHead>
            <TableHead className={cn(COL.applied, "bg-muted/40 font-semibold")}>
              Último Cump.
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
            const computed = item.computed
              ? computeMaintenanceItem(item)
              : null;
            const meta = computed ? STATUS_META[computed.status] : null;
            const pending = item.current_compliance?.work_order;
            const lastCompliance = item.last_completed_compliance;

            return (
              <TableRow
                key={item.id}
                className={cn(
                  !computed?.far && meta?.row,
                  "transition-colors hover:bg-primary/3",
                )}
              >
                <TableCell className="align-top font-medium">
                  <span className="flex items-center gap-1.5">
                    <span className="min-w-0 wrap-anywhere text-[15px] font-semibold">
                      AD {item.ad_number}
                      {item.revision ? ` ${item.revision}` : ""}
                    </span>
                    <Badge variant="outline" className="shrink-0 text-[10px]">
                      {DIRECTIVE_AUTHORITY_LABELS[item.authority]}
                    </Badge>
                  </span>
                  <span className="block wrap-anywhere">
                    {item.description}
                  </span>
                  {item.reference_document && (
                    <span className="block wrap-anywhere text-xs text-muted-foreground">
                      {item.reference_document}
                    </span>
                  )}
                  {item.compliance_method && (
                    <span className="block wrap-anywhere text-xs text-muted-foreground">
                      Método: {item.compliance_method}
                    </span>
                  )}
                </TableCell>
                <TableCell className={cn(COL.type, "truncate align-top")}>
                  {DIRECTIVE_COMPLIANCE_TYPE_LABELS[item.compliance_type]}
                </TableCell>

                {computed ? (
                  <>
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
                    </TableCell>
                    <TableCell className={COL.applied}>
                      {(() => {
                        const sourcePrefix = counterSourcePrefix(item);
                        return (
                          <div className="relative">
                            {sourcePrefix && computed.applied !== "—" && (
                              <span className="pointer-events-none absolute bottom-full left-0 text-[10px] font-medium uppercase leading-none text-muted-foreground">
                                {sourcePrefix}:
                              </span>
                            )}
                            <TruncatedText>{computed.applied}</TruncatedText>
                          </div>
                        );
                      })()}
                      {computed.extras.map((extra, i) => {
                        const extraPrefix = counterSourcePrefix(
                          item,
                          extra.unit,
                        );
                        return extra.applied ? (
                          <TruncatedText
                            key={i}
                            className="text-xs text-muted-foreground"
                          >
                            {`${extraPrefix ? `${extraPrefix}: ` : ""}${extra.applied}`}
                          </TruncatedText>
                        ) : null;
                      })}
                      {item.compliance_type === "ONE_TIME" && (
                        <span className="block truncate text-xs italic text-muted-foreground">
                          Fecha de referencia
                        </span>
                      )}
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
                        textClass={meta!.text}
                        dotClass={meta!.dot}
                        ringClass={meta!.ring}
                        far={computed.far}
                        ownPercentage={item.remaining_percentage}
                        ownPercentageHint={
                          <>
                            Margen propio de esta AD, distinto del{" "}
                            {remainingPercentage}% del control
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
                    <TableCell className={COL.provider}>
                      <TruncatedText>{computed.providerName}</TruncatedText>
                    </TableCell>
                  </>
                ) : item.complied_at ? (
                  <>
                    <TableCell
                      className={cn(COL.limit, "text-sm text-muted-foreground")}
                    >
                      —
                    </TableCell>
                    <TableCell className={COL.applied}>
                      <span className="block truncate">
                        {formatDate(item.complied_at)}
                      </span>
                    </TableCell>
                    <TableCell colSpan={2} className="text-sm">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="size-3.5 shrink-0" />
                        Cumplida
                      </span>
                      {lastCompliance?.compliance_method && (
                        <span className="block truncate text-xs text-muted-foreground">
                          {lastCompliance.compliance_method}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className={COL.provider}>
                      <TruncatedText>
                        {lastCompliance?.maintenance_provider?.name ?? "—"}
                      </TruncatedText>
                    </TableCell>
                  </>
                ) : (
                  <TableCell
                    colSpan={5}
                    className="text-sm text-muted-foreground"
                  >
                    {item.current_compliance
                      ? "Sin plazo definido — ciérrelo cuando se ejecute."
                      : "Sin cumplimiento vigente — inícielo para que corra el plazo."}
                  </TableCell>
                )}

                <TableCell className={COL.workOrder}>
                  <WorkOrderCell
                    company={company}
                    aircraftId={control.aircraft.id}
                    subject={`AD «${item.ad_number}»`}
                    taskDescription={`AD ${item.ad_number}${item.revision ? ` ${item.revision}` : ""} (${DIRECTIVE_AUTHORITY_LABELS[item.authority]}): ${item.declared_description?.trim() || item.description}${item.compliance_method ? `. Método: ${item.compliance_method}` : ""}`}
                    previous={lastCompliance?.work_order}
                    current={pending}
                    // Una AD de única vez ya cumplida no vuelve a necesitar
                    // orden: solo queda su historia.
                    readOnly={
                      !!control.retired_at ||
                      !item.id ||
                      !!item.complied_at ||
                      !item.current_compliance
                    }
                    onWorkOrderCreated={(workOrder) =>
                      linkDirectivePendingWorkOrder.mutateAsync({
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
                        : { hours: currentHours, cycles: currentCycles };
                    return (
                      <ItemActionCell
                        item={item}
                        company={company}
                        aircraftId={control.aircraft.id}
                        currentHours={counters.hours}
                        currentCycles={counters.cycles}
                        controlRetired={!!control.retired_at}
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

export default DirectiveControlDetailPage;
