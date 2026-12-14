"use client";

import Link from "next/link";
import {
  Building2,
  ClipboardList,
  Handshake,
  Package,
  Plane,
} from "lucide-react";

import { TagBadge } from "@/components/misc/TagBadge";
import {
  DataTableColumnHeader,
  type FilterOption,
} from "@/components/tables/DataTableHeader";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type {
  MyRequisitionSortDir,
  MyRequisitionTypeFilter,
} from "@/hooks/general/requisiciones/useGetMyRequisitions";
import { formatInstant } from "@/lib/date";
import type { AppColumnDef } from "@/lib/table";
import { cn } from "@/lib/utils";
import type { MyRequisition } from "@/types/purchase";

import { GeneralRequisitionRowActions } from "./_components/GeneralRequisitionRowActions";
import RequisitionArticlesPopover from "./_components/RequisitionArticlesPopover";
import RequisitionDateFilter from "./_components/RequisitionDateFilter";
import RequisitionStatusCell from "./_components/RequisitionStatusCell";

export interface RequisitionTableMeta {
  dateFrom?: string;
  dateTo?: string;
  onDateRangeChange: (from?: string, to?: string) => void;
  sortDir: MyRequisitionSortDir;
  onSortDirChange: (dir: MyRequisitionSortDir) => void;
}

interface ColumnOptions {
  selectedCompany?: { slug: string };
  timeZone: string;
  typeFilter: MyRequisitionTypeFilter;
}

const TYPE_META = {
  AERONAUTICAL: {
    label: "Aeronáutica",
    tooltip: "Solicitud aeronáutica",
    icon: Plane,
  },
  GENERAL: {
    label: "General",
    tooltip: "Solicitud general",
    icon: Package,
  },
} as const;

const PRIORITY_META = {
  HIGH: { label: "Prioridad alta", short: "Alta", dot: "bg-rose-500" },
  MEDIUM: { label: "Prioridad media", short: "Media", dot: "bg-amber-400" },
  LOW: { label: "Prioridad baja", short: "Baja", dot: "bg-emerald-500" },
} as const;

const STATUS_FILTER_OPTIONS: FilterOption[] = [
  { value: "CREATED", label: "Creada" },
  { value: "RECEIVED", label: "Recibida" },
  { value: "IN_PROGRESS", label: "En proceso" },
  { value: "QUOTED", label: "Cotizada" },
  { value: "APPROVED", label: "Aprobada" },
  { value: "REJECTED", label: "No aprobada" },
];

export const getColumns = ({
  selectedCompany,
  timeZone,
  typeFilter,
}: ColumnOptions): AppColumnDef<MyRequisition>[] => {
  // En pestañas mixtas (Todas / En otras empresas) conviven ambos tipos, así
  // que se muestra el subtítulo discreto; en pestañas de un solo tipo basta el
  // icono para no repetir texto en todas las filas.
  const showTypeSubtitle = typeFilter === "ALL" || typeFilter === "EXTERNAL";

  return [
    {
      accessorKey: "order_number",
      size: 270,
      header: ({ column }) => (
        <div className="flex w-full justify-center">
          <DataTableColumnHeader filter column={column} title="Nro. Req." />
        </div>
      ),
      meta: { title: "Nro. Req.", mobileTitle: true },
      cell: ({ row }) => {
        const sourceSlug = row.original.source_company?.slug;
        const href =
          row.original.is_external_agreement && sourceSlug
            ? `/${selectedCompany?.slug}/general/requisiciones/${row.original.order_number}?source=${encodeURIComponent(sourceSlug)}`
            : `/${selectedCompany?.slug}/general/requisiciones/${row.original.order_number}`;

        const typeKey = row.original.type?.toUpperCase() as
          keyof typeof TYPE_META | undefined;
        const typeMeta = typeKey ? TYPE_META[typeKey] : undefined;
        const TypeIcon = typeMeta?.icon;

        const priorityKey = row.original.priority?.toUpperCase() as
          keyof typeof PRIORITY_META | undefined;
        const priorityMeta = priorityKey
          ? PRIORITY_META[priorityKey]
          : undefined;

        const tooltipText = [typeMeta?.tooltip, priorityMeta?.label]
          .filter(Boolean)
          .join(" · ");

        return (
          <div className="mx-auto grid w-fit grid-cols-[1.25rem_auto] items-center gap-x-2 md:pl-2 max-md:mx-0">
            {typeMeta && TypeIcon ? (
              <TooltipProvider delayDuration={150}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="grid size-5 shrink-0 place-items-center self-center rounded-md bg-muted/70 text-muted-foreground ring-1 ring-inset ring-border/60 transition-colors duration-200 group-hover/row:text-foreground dark:bg-slate-800 dark:text-slate-400">
                      <TypeIcon className="size-3" aria-hidden />
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="text-xs">
                    {tooltipText}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            ) : (
              <span className="size-5 shrink-0" aria-hidden />
            )}

            <div className="flex flex-col gap-0.5">
              <Link
                href={href}
                className="whitespace-nowrap text-left text-sm font-semibold text-slate-700 tabular-nums transition-colors hover:text-primary hover:underline dark:text-slate-200"
                onClick={(e) => e.stopPropagation()}
              >
                {row.original.order_number}
              </Link>

              {(showTypeSubtitle && typeMeta) || priorityMeta ? (
                <div className="flex w-full flex-wrap items-center justify-center gap-1.5 text-xs text-muted-foreground max-md:justify-start">
                  {showTypeSubtitle && typeMeta && (
                    <span>{typeMeta.label}</span>
                  )}

                  {/* En móvil no hay hover para el filete de prioridad: se muestra
                      junto al subtítulo para leerla de inmediato sin tocar nada. */}
                  {priorityMeta && (
                    <span className="hidden items-center gap-1 max-md:inline-flex">
                      {showTypeSubtitle && typeMeta && (
                        <span aria-hidden className="opacity-50">
                          ·
                        </span>
                      )}
                      <span
                        className={cn(
                          "size-1.5 shrink-0 rounded-full",
                          priorityMeta.dot,
                        )}
                      />
                      <span>{priorityMeta.short}</span>
                    </span>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "requested_by",
      size: 175,
      header: ({ column }) => (
        <div className="flex w-full justify-center">
          <DataTableColumnHeader
            filter
            column={column}
            title="Solicitado por"
          />
        </div>
      ),
      meta: { title: "Solicitado por" },
      cell: ({ row }) => (
        <p className="text-center text-sm font-semibold text-slate-700 wrap-anywhere dark:text-slate-200 max-md:text-left">
          {row.original.requested_by?.toUpperCase() || "—"}
        </p>
      ),
    },
    {
      accessorKey: "status",
      size: 145,
      header: ({ column }) => (
        <div className="flex w-full justify-center">
          <DataTableColumnHeader
            column={column}
            title="Estado"
            filterOptions={STATUS_FILTER_OPTIONS}
          />
        </div>
      ),
      meta: { title: "Estado" },
      cell: ({ row }) => <RequisitionStatusCell requisition={row.original} />,
    },
    {
      id: "articles",
      size: 105,
      enableSorting: false,
      enableHiding: false,
      header: ({ column }) => (
        <div className="flex w-full justify-center">
          <DataTableColumnHeader column={column} title="Artículos" />
        </div>
      ),
      meta: { title: "Artículos" },
      cell: ({ row }) => (
        <div
          className="flex justify-center max-md:justify-start"
          onClick={(e) => e.stopPropagation()}
        >
          <RequisitionArticlesPopover requisition={row.original} />
        </div>
      ),
    },
    ...(typeFilter === "EXTERNAL"
      ? [
          {
            id: "source_company",
            accessorFn: (row: MyRequisition) => row.source_company?.name ?? "",
            size: 160,
            enableSorting: false,
            header: ({ column }) => (
              <div className="flex w-full justify-center">
                <DataTableColumnHeader column={column} title="Empresa" />
              </div>
            ),
            meta: { title: "Empresa" },
            cell: ({ row }) => {
              const companyName = row.original.source_company?.name;
              if (!companyName) {
                return (
                  <p className="text-center text-sm text-muted-foreground/60 max-md:text-left">
                    —
                  </p>
                );
              }

              return (
                <div className="flex justify-center max-md:justify-start">
                  <TagBadge tone="blue" className="gap-1.5">
                    <Building2 className="size-3 shrink-0" />
                    <span className="max-w-36 truncate">{companyName}</span>
                  </TagBadge>
                </div>
              );
            },
          } satisfies AppColumnDef<MyRequisition>,
        ]
      : []),
    {
      accessorKey: "justification",
      size: 270,
      header: ({ column }) => (
        <div className="flex w-full justify-center">
          <DataTableColumnHeader filter column={column} title="Justificación" />
        </div>
      ),
      meta: { title: "Justificación" },
      cell: ({ row }) => (
        <p className="line-clamp-2 text-center text-sm text-slate-600 wrap-anywhere dark:text-slate-300 max-md:text-left">
          {row.original.justification || "—"}
        </p>
      ),
    },
    {
      accessorKey: "aircraft",
      size: 150,
      enableSorting: false,
      header: ({ column }) => (
        <div className="flex w-full justify-center">
          <DataTableColumnHeader column={column} title="Destino" />
        </div>
      ),
      meta: { title: "Destino" },
      cell: ({ row }) => {
        const { aircraft, work_order, department, third_party } = row.original;

        const entries = [
          aircraft?.acronym && {
            key: "aircraft",
            label: "Aeronave",
            value: aircraft.acronym,
            icon: Plane,
          },
          work_order && {
            key: "work_order",
            label: "Orden de trabajo",
            value: work_order,
            icon: ClipboardList,
          },
          department?.name && {
            key: "department",
            label: "Departamento",
            value: department.acronym || department.name,
            fullValue: department.name,
            icon: Building2,
          },
          third_party?.name && {
            key: "third_party",
            label: "Tercero",
            value: third_party.name,
            icon: Handshake,
          },
        ].filter(Boolean) as {
          key: string;
          label: string;
          value: string;
          fullValue?: string;
          icon: typeof Plane;
        }[];

        if (entries.length === 0) {
          return (
            <div className="flex items-center justify-center text-sm text-muted-foreground/60 max-md:justify-start">
              —
            </div>
          );
        }

        return (
          <TooltipProvider delayDuration={150}>
            <div className="flex flex-col items-center justify-center gap-1 max-md:items-start">
              {entries.map(({ key, label, value, fullValue, icon: Icon }) => (
                <Tooltip key={key}>
                  <TooltipTrigger asChild>
                    <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                      <Icon className="size-3.5 shrink-0 text-muted-foreground" />
                      <span className="whitespace-nowrap text-xs font-medium">
                        {value}
                      </span>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="text-xs">
                    {label}: {fullValue ?? value}
                  </TooltipContent>
                </Tooltip>
              ))}
            </div>
          </TooltipProvider>
        );
      },
    },
    {
      accessorKey: "submission_date",
      size: 165,
      enableSorting: false,
      header: ({ table }) => {
        const meta = table.options.meta as RequisitionTableMeta | undefined;
        if (!meta) return null;
        return (
          <RequisitionDateFilter
            title="Fecha de creación"
            dateFrom={meta.dateFrom}
            dateTo={meta.dateTo}
            onDateRangeChange={meta.onDateRangeChange}
            sortDir={meta.sortDir}
            onSortDirChange={meta.onSortDirChange}
          />
        );
      },
      meta: { title: "Fecha de creación" },
      cell: ({ row }) => (
        <p className="whitespace-nowrap text-center text-sm font-medium text-slate-600 tabular-nums dark:text-slate-300 max-md:text-left">
          {formatInstant(row.original.submission_date, timeZone, "short")}
        </p>
      ),
    },
    {
      id: "actions",
      size: 90,
      enableSorting: false,
      header: ({ column }) => (
        <div className="flex w-full justify-center">
          <DataTableColumnHeader column={column} title="Acciones" />
        </div>
      ),
      meta: { title: "Acciones", sticky: "right" },
      cell: ({ row }) => {
        if (row.original.read_only || row.original.is_external_agreement) {
          return null;
        }

        return (
          <div
            className="flex justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <GeneralRequisitionRowActions req={row.original} />
          </div>
        );
      },
    },
  ];
};
