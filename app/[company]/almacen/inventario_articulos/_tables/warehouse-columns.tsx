"use client";

import { type AppColumnDef } from "@/lib/table";
import { DataTableColumnHeader } from "@/components/tables/DataTableHeader";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, Clock, Ruler } from "lucide-react";
import { addDays, format, parseISO } from "date-fns";
import ArticleDropdownActions from "@/components/dropdowns/mantenimiento/almacen/ArticleDropdownActions";
import type { WarehouseInventoryArticle } from "@/types/inventory";
import type { InventoryTagSummary } from "@/types/inventory/tags";
import {
  InventoryTagAssignDialog,
  InventoryTagPills,
} from "@/components/misc/InventoryTagPills";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { MoreHorizontal, Tag } from "lucide-react";
import { useState } from "react";
import { StatusColumnHeader } from "@/components/tables/StatusColumnHeader";
import { Unit } from "@/types";
import { formatCondition } from "@/lib/warehouse/conditions";
import {
  formatStatusLabel,
  parseToolStatusFilter,
  statusOptionLabel,
} from "@/lib/warehouse/statuses";
import { zoneMatches } from "@/lib/warehouse/zones";
import {
  dateSortingFn,
  numericSortingFn,
  textSortingFn,
} from "@/lib/warehouse/sorting";
import StatusCellWithPopover from "@/components/misc/StatusCellWithPopover";
import ArticleImageCell from "@/components/misc/ArticleImageCell";
import ArticleStatusSincePopover, {
  tracksStatusSince,
} from "@/components/misc/ArticleStatusSincePopover";
import { AirlineAircraft, ArticleDimension } from "@/types";
import { parseCalendarDate, companyNow } from "@/lib/date";
export interface IArticleSimple {
  id: number;
  part_number: string;
  alternative_part_number?: string[];
  is_pma?: boolean;
  oem_part_number?: string | null;
  pma_part_numbers?: string[];
  unit?: Unit;
  quantity: number;
  stock?: number;
  zone: string;
  article_type: string;
  serial?: string;
  lot_number?: string;
  status: string;
  status_since?: string | null;
  condition: string;
  image?: string;
  is_hazardous?: boolean;
  batch_name: string;
  batch_id: number;
  /** Clave del grupo cuando el servidor agrupa. */
  group_key?: string;
  /** Etiquetas asignadas a esta unidad puntual. */
  tags?: InventoryTagSummary[];
  /** Etiquetas asignadas al número de parte (aplican a todas sus unidades). */
  part_number_tags?: InventoryTagSummary[];
  min_quantity?: number | string;
  has_documentation?: boolean;
  aircraft?: AirlineAircraft;
  tool?: {
    status?: string | null;
    needs_calibration?: boolean | null;
    calibration_date?: string | null;
    next_calibration_date?: string | null;
    next_calibration?: number | string | null;
    model?: string | null;
  };
  component?: {
    expiration_date?: string | null;
    fabrication_date?: string | null;
  };
  consumable?: {
    expiration_date?: string | Date | null;
    shelf_life?: string | Date | null;
    unit?: Unit;
  };
  /** Perfil dimensional del consumible; ausente si no se mide por trazos. */
  dimension?: ArticleDimension | null;

  // ✅ grouping helpers
  __isGroup?: boolean;
  __groupCount?: number;
  /** Artículos del grupo que siguen en el almacén (disponibles). */
  __groupStock?: number;
  subRows?: IArticleSimple[];
}

export const getStatusBadge = (status: string | null | undefined) => {
  if (!status) {
    return (
      <Badge
        variant="outline"
        className="flex items-center gap-1 w-fit uppercase"
      >
        <XCircle className="h-3 w-3" />
      </Badge>
    );
  }

  const statusConfig: Record<
    string,
    {
      variant: "default" | "secondary" | "destructive" | "outline" | "warning";
      icon: any;
    }
  > = {
    STORED: { variant: "default", icon: CheckCircle2 },
    CHECKING: { variant: "warning", icon: Clock },
    QUARANTINE: { variant: "destructive", icon: Clock },
    PENDING_REINSPECTION: { variant: "warning", icon: Clock },
    INCOMING: { variant: "outline", icon: Clock },
    RECEPTION: { variant: "outline", icon: Clock },
    WAITING_FOR_FORMAT: { variant: "warning", icon: Clock },
    WAITING_TO_LOCATE: { variant: "warning", icon: Clock },
    TO_DETERMINATE: { variant: "warning", icon: Clock },
    RESERVED: { variant: "secondary", icon: Clock },
    INTOOLBOX: { variant: "secondary", icon: Clock },
    INUSE: { variant: "warning", icon: Clock },
    DISPATCHED: { variant: "secondary", icon: Clock },
    TRANSIT: { variant: "outline", icon: Clock },
    SHELTERED: { variant: "outline", icon: Clock },
    MAINTENANCE: { variant: "outline", icon: Clock },
  };

  const key = status.trim().toUpperCase();
  const config = statusConfig[key] ?? {
    variant: "outline" as const,
    icon: XCircle,
  };
  const Icon = config.icon;
  const label = formatStatusLabel(key);

  return (
    // uppercase por CSS: el estado viene crudo del backend, no es un
    // literal que se pueda escribir ya en mayúsculas.
    <Badge
      variant={config.variant}
      className="flex items-center gap-1 w-fit uppercase"
    >
      <Icon className="h-3 w-3" />
      {label}
    </Badge>
  );
};

/**
 * Filas del servidor a la forma de la tabla. El servidor ya las manda en el
 * orden final —y, si agrupa, con los grupos contiguos y completos—, así que
 * aquí no se reordena nada.
 */
export const flattenArticles = (
  rows: WarehouseInventoryArticle[],
): IArticleSimple[] =>
  rows.map((article) => ({
    id: article.id,
    part_number: article.part_number,
    alternative_part_number: article.alternative_part_number,
    is_pma: Boolean(article.is_pma),
    oem_part_number: article.oem_part_number ?? null,
    pma_part_numbers: article.pma_part_numbers ?? [],
    serial: article.serial ?? undefined,
    lot_number: article.lot_number ?? undefined,
    zone: article.zone ?? "",

    // No normalizar 0 -> 1: un consumible agotado es 0.
    quantity: Number(article.quantity ?? 0),
    stock: article.stock ?? undefined,

    status: article.status,
    status_since: article.status_since,
    condition: article.condition ?? "N/A",
    image: article.image ?? undefined,
    article_type: article.category,
    batch_name: article.batch_name ?? "",
    is_hazardous: article.is_hazardous,
    batch_id: article.batch_id,
    group_key: article.group_key ?? undefined,
    tags: article.tags ?? [],
    part_number_tags: article.part_number_tags ?? [],

    has_documentation: article.has_documentation,
    unit: (article.unit as Unit | null) ?? undefined,
    aircraft: (article.aircraft as AirlineAircraft | null) ?? undefined,
    tool: article.tool ?? undefined,

    component:
      (article.category === "COMPONENT" || article.category === "PART") &&
      article.expiration_date
        ? { expiration_date: article.expiration_date, fabrication_date: null }
        : undefined,

    dimension: article.dimension ?? undefined,

    consumable:
      article.category === "CONSUMABLE"
        ? {
            expiration_date: article.expiration_date,
            shelf_life: article.shelf_life,
            unit: (article.unit as Unit | null) ?? undefined,
          }
        : undefined,
  }));

/** Minúsculas y sin acentos: el almacén escribe indistintamente con y sin tilde. */
const normalizeText = (value: string) =>
  value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

// Helper parse local date
const parseDateLocal = (dateString: string): Date =>
  parseCalendarDate(dateString) ?? parseISO(dateString);

const toDate = (value: string | Date | null | undefined): Date | null => {
  if (!value) return null;
  const date = value instanceof Date ? value : parseDateLocal(value);
  return isNaN(date.getTime()) ? null : date;
};

// ✅ Columna cantidad (solo consumible y all)
// Un grupo no suma cantidades (pueden ser unidades distintas ni todo estar
// disponible): muestra AGRUPADO (n) y el detalle vive en el diálogo.
const quantityCol: AppColumnDef<IArticleSimple> = {
  accessorKey: "quantity",
  sortFn: numericSortingFn((row) =>
    row.__isGroup
      ? Number(row.__groupStock ?? 0)
      : row.stock != null
        ? Number(row.stock)
        : Number(row.quantity ?? 0),
  ),
  // El texto se compara contra la cantidad mostrada, que en un grupo es el conteo.
  filterFn: (row, _id, value) => {
    const raw = String(value ?? "").trim();
    if (!raw) return true;

    const shown = row.original.__isGroup
      ? Number(row.original.__groupStock ?? 0)
      : row.original.stock != null
        ? Number(row.original.stock)
        : Number(row.original.quantity ?? 0);

    const range = raw.match(/^(<=|>=|<|>)\s*(\d+(?:\.\d+)?)$/);
    if (range) {
      const n = Number(range[2]);
      if (range[1] === "<") return shown < n;
      if (range[1] === "<=") return shown <= n;
      if (range[1] === ">") return shown > n;
      return shown >= n;
    }

    return String(shown).includes(raw);
  },
  header: ({ column }) => (
    <DataTableColumnHeader filter column={column} title="Cantidad" />
  ),
  cell: ({ row }) => {
    if (row.original.__isGroup) {
      return (
        <div className="flex flex-col items-center gap-1">
          {(row.original.__groupStock ?? 0) > 0 ? (
            <Badge variant="outline" className="text-xs font-bold px-3 py-1">
              AGRUPADO ({row.original.__groupStock})
            </Badge>
          ) : (
            <Badge
              variant="destructive"
              className="text-xs font-bold px-3 py-1"
            >
              NO DISPONIBLE
            </Badge>
          )}
          <span className="text-[11px] text-muted-foreground tabular-nums">
            {row.original.__groupCount ?? 0} registrado
            {(row.original.__groupCount ?? 0) === 1 ? "" : "s"} en total
          </span>
        </div>
      );
    }

    const q =
      row.original.stock != null
        ? Number(row.original.stock)
        : Number(row.original.quantity ?? 0);

    const unit = row.original.unit?.value ?? "u";
    const dim = row.original.dimension;

    // Mismo criterio que el inventario general: en un artículo dimensionado
    // la cantidad son piezas, y lo que determina qué se puede cortar es el
    // saldo real.
    if (dim) {
      return (
        <div className="flex flex-col items-center gap-1">
          <Badge
            variant={q > 0 ? "default" : "destructive"}
            className="text-xs font-bold px-3 py-1 tabular-nums"
          >
            {q > 0 ? `${q} pza.` : "No Disponible"}
          </Badge>
          <span className="text-[11px] text-muted-foreground tabular-nums">
            {dim.total_remaining} {dim.magnitude_label} en{" "}
            {dim.available_pieces} pza.
          </span>
          <Badge
            variant="secondary"
            className="flex items-center gap-1 px-2 py-0.5 text-[11px]"
          >
            <Ruler className="h-3 w-3" />
            {dim.axes === 2
              ? `${dim.piece_length} × ${dim.piece_width} ${dim.measure_unit_label ?? ""}`
              : `${dim.piece_length} ${dim.measure_unit_label ?? ""}`}
          </Badge>
        </div>
      );
    }

    return (
      <div className="flex justify-center items-center">
        <Badge
          variant={q > 5 ? "default" : q > 0 ? "secondary" : "destructive"}
          className="text-xs font-bold px-3 py-1"
        >
          {q} {unit}
        </Badge>
      </div>
    );
  },
};

/**
 * Las cuatro categorías comparten la misma columna de acciones. El menú se
 * muestra en cualquier estado —el historial siempre se puede consultar— y es el
 * propio dropdown el que decide qué ítems ofrece según el estado y el rol.
 */
/** Menú de acciones para una fila agrupada por P/N (etiquetar todo el P/N). */
function GroupTagsDropdownAction({
  partNumber,
  tags,
}: {
  partNumber: string;
  tags: InventoryTagSummary[];
}) {
  const [openTags, setOpenTags] = useState(false);

  return (
    <div
      className="flex justify-center"
      onClick={(event) => event.stopPropagation()}
    >
      <TooltipProvider>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <span className="sr-only">Abrir menu</span>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="center"
            className="flex gap-2 justify-center"
          >
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuItem
                  className="cursor-pointer"
                  onSelect={() => setOpenTags(true)}
                >
                  <Tag className="size-5" />
                </DropdownMenuItem>
              </TooltipTrigger>
              <TooltipContent>Etiquetas del P/N</TooltipContent>
            </Tooltip>
          </DropdownMenuContent>
        </DropdownMenu>
      </TooltipProvider>

      <InventoryTagAssignDialog
        open={openTags}
        onOpenChange={setOpenTags}
        target={{
          type: "part_number",
          partNumber,
          label: `P/N ${partNumber}`,
        }}
        currentTags={tags}
      />
    </div>
  );
}

const buildActionsCol = (
  canManageTags = false,
): AppColumnDef<IArticleSimple> => ({
  id: "actions",
  // El sticky y el fondo los aplica la celda desde meta.sticky: repetirlos
  // aquí pintaba un bloque opaco que no seguía el hover de la fila.
  header: () => <div className="text-center">Acciones</div>,
  cell: ({ row }) => {
    const item = row.original;

    if (item.__isGroup) {
      if (!canManageTags || !item.part_number) return null;
      return (
        <GroupTagsDropdownAction
          partNumber={item.part_number}
          tags={item.part_number_tags ?? []}
        />
      );
    }

    return (
      <div
        className="flex justify-center"
        onClick={(event) => event.stopPropagation()}
      >
        <ArticleDropdownActions
          id={item.id}
          status={item.status}
          hasDocumentation={!!item.has_documentation}
          partNumber={item.part_number}
          tags={item.tags}
        />
      </div>
    );
  },
  meta: { sticky: "right" } as any,
});

/**
 * Lo que las columnas necesitan de la página: el filtro de estado, que viaja
 * al servidor por su propio parámetro, y las condiciones de la compañía para
 * las opciones del filtro de condición.
 */
export interface WarehouseColumnOptions {
  statusFilter?: string;
  onStatusFilterChange?: (value: string | undefined) => void;
  conditionOptions?: { value: string; label: string }[];
  canManageTags?: boolean;
}

const buildBaseCols = (
  {
    statusFilter,
    onStatusFilterChange,
    conditionOptions = [],
  }: WarehouseColumnOptions,
  showToolStatuses = false,
): AppColumnDef<IArticleSimple>[] => [
  {
    accessorKey: "part_number",
    sortFn: textSortingFn((row) => row.part_number),
    // El alterno cuenta como el mismo artículo, igual que en el backend.
    filterFn: (row, _id, value) => {
      const raw = String(value ?? "")
        .trim()
        .toLowerCase();
      if (!raw) return true;

      const matches = (article: IArticleSimple) =>
        [
          article.part_number,
          ...(article.alternative_part_number ?? []),
          article.oem_part_number,
          ...(article.pma_part_numbers ?? []),
        ]
          .filter(Boolean)
          .some((pn) => String(pn).toLowerCase().includes(raw));

      return row.original.__isGroup
        ? matches(row.original) || (row.original.subRows ?? []).some(matches)
        : matches(row.original);
    },
    header: ({ column }) => (
      <DataTableColumnHeader filter column={column} title="Part Number" />
    ),
    cell: ({ row }) => (
      <div className="flex flex-col items-center justify-center gap-1">
        <div className="flex items-center justify-center gap-1.5">
          <span className="font-bold text-base">
            {row.original.part_number}
          </span>
          {!row.original.__isGroup && row.original.is_pma && (
            <Badge
              variant="outline"
              className="h-4 border-blue-500/30 bg-blue-500/10 px-1.5 text-[10px] font-semibold text-blue-700 dark:text-blue-300"
            >
              PMA
            </Badge>
          )}
        </div>
        {!row.original.__isGroup &&
          row.original.is_pma &&
          row.original.oem_part_number && (
            <span className="text-[11px] text-muted-foreground">
              OEM: {row.original.oem_part_number}
            </span>
          )}
        <InventoryTagPills
          tags={row.original.tags}
          inheritedTags={row.original.part_number_tags}
        />
      </div>
    ),
  },
  {
    accessorKey: "serial",
    // La celda cae a lot_number cuando no hay serial; ordenar/filtrar sigue lo mostrado.
    sortFn: textSortingFn((row) => row.serial || row.lot_number),
    // La fila agrupada muestra "—", pero se queda si alguno de sus artículos
    // tiene el serial buscado.
    filterFn: (row, _id, value) => {
      const raw = String(value ?? "")
        .trim()
        .toLowerCase();
      if (!raw) return true;

      const matches = (article: IArticleSimple) =>
        (article.serial || article.lot_number || "")
          .toLowerCase()
          .includes(raw);

      return row.original.__isGroup
        ? (row.original.subRows ?? []).some(matches)
        : matches(row.original);
    },
    header: ({ column }) => (
      <DataTableColumnHeader filter column={column} title="Serial / Lote" />
    ),
    cell: ({ row }) => (
      <div className="text-center text-sm font-medium">
        {row.original.__isGroup ? (
          <span className="text-muted-foreground italic">—</span>
        ) : row.original.serial ? (
          row.original.serial
        ) : row.original.lot_number ? (
          row.original.lot_number
        ) : (
          <span className="text-muted-foreground italic">N/A</span>
        )}
      </div>
    ),
  },
  {
    accessorKey: "batch_name",
    sortFn: textSortingFn((row) => row.batch_name),
    // Acentos aparte: "DESCRIPCION" debe encontrar "Descripción".
    filterFn: (row, _id, value) => {
      const raw = normalizeText(String(value ?? ""));
      if (!raw) return true;

      const matches = (article: IArticleSimple) =>
        normalizeText(article.batch_name ?? "").includes(raw);

      return row.original.__isGroup
        ? matches(row.original) || (row.original.subRows ?? []).some(matches)
        : matches(row.original);
    },
    header: ({ column }) => (
      <DataTableColumnHeader filter column={column} title="Descripción" />
    ),
    cell: ({ row }) => (
      <div className="text-muted-foreground font-bold text-center max-w-xs mx-auto line-clamp-2">
        {row.original.__isGroup
          ? row.original.batch_name || "Grupo"
          : row.original.batch_name || "Sin descripción"}
      </div>
    ),
  },
  {
    id: "image",
    header: () => (
      <div className="flex justify-center">
        <span className="text-sm font-medium">Img.</span>
      </div>
    ),
    cell: ({ row }) =>
      // La fila de grupo no representa un artículo concreto.
      row.original.__isGroup ? null : (
        <ArticleImageCell
          image={row.original.image}
          alt={row.original.batch_name || row.original.part_number}
        />
      ),
    enableSorting: false,
    enableHiding: false,
    // Solo el icono más un respiro lateral: sin esto la columna se reparte
    // el ancho sobrante y queda desproporcionada para lo que muestra.
    meta: { className: "w-[64px] px-2" } as any,
  },
  {
    accessorKey: "condition",
    // Se muestra traducida: ordenar por el código crudo daría otro orden.
    sortFn: textSortingFn(
      (row) => formatCondition(row.condition)?.es ?? row.condition,
    ),
    // El valor del selector es el `conditions.name` crudo; un grupo calza si
    // alguno de sus artículos tiene la condición pedida.
    filterFn: (row, _id, value) => {
      const wanted = String(value ?? "")
        .trim()
        .toUpperCase();
      if (!wanted) return true;

      const matches = (article: IArticleSimple) =>
        String(article.condition ?? "")
          .trim()
          .toUpperCase() === wanted;

      return row.original.__isGroup
        ? (row.original.subRows ?? []).some(matches)
        : matches(row.original);
    },
    header: ({ column }) => (
      <DataTableColumnHeader
        column={column}
        title="Condición"
        filterOptions={conditionOptions}
      />
    ),
    cell: ({ row }) => {
      const condition = row.original.condition;

      if (row.original.__isGroup) {
        return (
          <div className="text-muted-foreground font-bold text-center max-w-xs mx-auto line-clamp-2">
            {"-"}
          </div>
        );
      }

      const c = formatCondition(condition);

      return (
        <div className="flex-col text-center max-w-xs mx-auto line-clamp-2 leading-tight">
          {c ? (
            <>
              <span className="font-bold text-foreground">{c.es}</span>{" "}
              <span className="text-xs text-muted-foreground italic">
                ({c.en})
              </span>
            </>
          ) : (
            <span className="text-muted-foreground font-bold">
              SIN CONDICIÓN
            </span>
          )}
          {(c?.en === "Safekeeping" || c?.en === "As Removed") && (
            <span className="text-xs text-muted-foreground italic">
              - {row.original.aircraft ? row.original.aircraft.acronym : "N/A"}
            </span>
          )}
        </div>
      );
    },
  },

  {
    accessorKey: "status",
    sortFn: textSortingFn((row) => formatStatusLabel(row.status ?? "")),
    // Un mismo filtro cubre dos campos: los subestados de calibración viven
    // en tools.status, el resto en articles.status.
    filterFn: (row, _id, value) => {
      const raw = String(value ?? "").trim();
      if (!raw) return true;

      const toolStatus = parseToolStatusFilter(raw);

      const matches = (article: IArticleSimple) =>
        toolStatus
          ? String(article.tool?.status ?? "")
              .trim()
              .toUpperCase() === toolStatus.toUpperCase()
          : String(article.status ?? "")
              .trim()
              .toUpperCase() === raw.toUpperCase();

      return row.original.__isGroup
        ? (row.original.subRows ?? []).some(matches)
        : matches(row.original);
    },
    header: ({ column }) => (
      <StatusColumnHeader
        column={column}
        value={statusFilter}
        onValueChange={onStatusFilterChange}
        showToolStatuses={showToolStatuses}
      />
    ),
    cell: ({ row }) => {
      if (row.original.__isGroup) {
        return (
          <div className="text-center">
            <span className="text-muted-foreground italic">—</span>
          </div>
        );
      }

      const calibrating = row.original.tool?.status === "IN_CALIBRATION";
      const status = row.original.status?.toUpperCase();
      const badge = getStatusBadge(status);

      return (
        <div className="flex flex-col justify-center items-center space-y-2">
          {!calibrating &&
            (tracksStatusSince(status) ? (
              <ArticleStatusSincePopover
                statusLabel={statusOptionLabel(status ?? "")}
                statusSince={row.original.status_since}
              >
                {badge}
              </ArticleStatusSincePopover>
            ) : (
              badge
            ))}

          {row.original.tool && <StatusCellWithPopover tool={row.original} />}
        </div>
      );
    },
  },
  {
    accessorKey: "zone",
    sortFn: textSortingFn((row) => row.zone),
    // La ubicación vive en el artículo, no en el grupo: la fila agrupada
    // muestra "—" pero debe quedarse si alguno de sus artículos calza.
    filterFn: (row, _id, value) => {
      const raw = String(value ?? "").trim();
      if (!raw) return true;

      return row.original.__isGroup
        ? (row.original.subRows ?? []).some((a) => zoneMatches(a.zone, raw))
        : zoneMatches(row.original.zone, raw);
    },
    header: ({ column }) => (
      <DataTableColumnHeader
        filter
        column={column}
        title="Ubicación"
        filterHint="Por tramo: C-1, A-2, A-2-1. También sirve 'C1' o 'a 2'."
      />
    ),
    cell: ({ row }) => (
      <div className="text-center font-medium text-sm">
        {row.original.__isGroup ? (
          <span className="text-muted-foreground italic">—</span>
        ) : row.original.zone ? (
          row.original.zone
        ) : (
          <span className="text-muted-foreground">Sin asignar</span>
        )}
      </div>
    ),
  },
];

// COMPONENTE / PARTE: la cantidad es el stock del número de parte.
export const buildComponenteCols = (
  options: WarehouseColumnOptions,
): AppColumnDef<IArticleSimple>[] => [
  ...buildBaseCols(options),
  quantityCol,
  buildActionsCol(options.canManageTags),
];

// CONSUMIBLE (con cantidad)
export const buildConsumibleCols = (
  options: WarehouseColumnOptions,
): AppColumnDef<IArticleSimple>[] => [
  ...buildBaseCols(options),
  quantityCol,
  {
    id: "expiration_date",
    sortFn: dateSortingFn((row) => toDate(row.consumable?.expiration_date)),
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Proximo Vencimiento" />
    ),
    cell: ({ row }) => {
      if (row.original.__isGroup) {
        return (
          <div className="text-center">
            <span className="text-muted-foreground italic">—</span>
          </div>
        );
      }

      const caducateDate = row.original.consumable?.expiration_date;
      if (!caducateDate) {
        return (
          <div className="text-center">
            <span className="text-muted-foreground italic">N/A</span>
          </div>
        );
      }

      const date =
        caducateDate instanceof Date
          ? caducateDate
          : typeof caducateDate === "string"
            ? parseDateLocal(caducateDate)
            : null;

      if (!date || isNaN(date.getTime())) {
        return (
          <div className="text-center">
            <span className="text-muted-foreground italic">N/A</span>
          </div>
        );
      }

      const today = companyNow();
      today.setHours(0, 0, 0, 0);
      date.setHours(0, 0, 0, 0);
      const daysUntilExpiry = Math.ceil(
        (date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
      );

      let variant: "default" | "secondary" | "destructive" | "outline" =
        "default";
      if (daysUntilExpiry < 0) variant = "destructive";
      else if (daysUntilExpiry <= 30) variant = "secondary";

      return (
        <div className="text-center">
          <Badge variant={variant} className="text-sm font-medium">
            {format(date, "dd/MM/yyyy") === "01/01/1900"
              ? "N/A"
              : format(date, "dd/MM/yyyy")}
          </Badge>
        </div>
      );
    },
  },
  {
    id: "shelf_life",
    sortFn: dateSortingFn((row) => toDate(row.consumable?.shelf_life)),
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Shelf Life" />
    ),
    cell: ({ row }) => {
      if (row.original.__isGroup) {
        return (
          <div className="text-center">
            <span className="text-muted-foreground italic">—</span>
          </div>
        );
      }

      const shelf_date = row.original.consumable?.shelf_life;
      if (!shelf_date) {
        return (
          <div className="text-center">
            <span className="text-muted-foreground italic">N/A</span>
          </div>
        );
      }

      const date =
        shelf_date instanceof Date
          ? shelf_date
          : typeof shelf_date === "string"
            ? parseDateLocal(shelf_date)
            : null;

      if (!date || isNaN(date.getTime())) {
        return (
          <div className="text-center">
            <span className="text-muted-foreground italic">N/A</span>
          </div>
        );
      }

      const today = companyNow();
      today.setHours(0, 0, 0, 0);
      date.setHours(0, 0, 0, 0);
      const daysUntilExpiry = Math.ceil(
        (date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
      );

      let variant: "default" | "secondary" | "destructive" | "outline" =
        "default";
      if (daysUntilExpiry < 0) variant = "destructive";
      else if (daysUntilExpiry <= 30) variant = "secondary";

      return (
        <div className="text-center">
          <Badge variant={variant} className="text-sm font-medium">
            {format(date, "dd/MM/yyyy") === "01/01/1900"
              ? "N/A"
              : format(date, "dd/MM/yyyy")}
          </Badge>
        </div>
      );
    },
  },
  buildActionsCol(options.canManageTags),
];

// HERRAMIENTA (sin cantidad)
export const buildHerramientaCols = (
  options: WarehouseColumnOptions,
): AppColumnDef<IArticleSimple>[] => [
  ...buildBaseCols(options, true),
  {
    id: "model",
    accessorFn: (row) => row.tool?.model ?? "",
    sortFn: textSortingFn((row) => row.tool?.model),
    header: ({ column }) => (
      <DataTableColumnHeader filter column={column} title="Modelo" />
    ),
    cell: ({ row }) => (
      <div className="text-center text-sm font-bold text-muted-foreground">
        {row.original.tool?.model ?? "N/A"}
      </div>
    ),
  },
  {
    id: "calibration_date",
    accessorFn: (row) => row.tool?.calibration_date ?? "",
    sortFn: dateSortingFn((row) =>
      row.tool?.calibration_date
        ? parseDateLocal(row.tool.calibration_date)
        : null,
    ),
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Fech. Calibración" />
    ),
    cell: ({ row }) => (
      <div className="text-center text-sm font-bold text-muted-foreground">
        {row.original.__isGroup
          ? "—"
          : row.original.tool?.calibration_date
            ? format(
                parseDateLocal(row.original.tool.calibration_date),
                "dd/MM/yyyy",
              )
            : "N/A"}
      </div>
    ),
  },
  {
    id: "next_calibration",
    sortFn: dateSortingFn((row) =>
      row.tool?.next_calibration && row.tool.calibration_date
        ? addDays(
            parseDateLocal(row.tool.calibration_date),
            Number(row.tool.next_calibration),
          )
        : null,
    ),
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Prox. Cal." />
    ),
    cell: ({ row }) => {
      if (row.original.__isGroup) {
        return (
          <div className="text-center text-sm font-bold text-muted-foreground">
            —
          </div>
        );
      }

      return (
        <div className="text-center text-sm font-bold text-muted-foreground">
          {row.original.tool?.next_calibration &&
          row.original.tool.calibration_date
            ? format(
                addDays(
                  parseDateLocal(row.original.tool.calibration_date),
                  Number(row.original.tool.next_calibration),
                ),
                "dd/MM/yyyy",
              )
            : "N/A"}
        </div>
      );
    },
  },
  buildActionsCol(options.canManageTags),
];

// ALL (con cantidad porque mezcla categorías)
export const buildAllCategoriesCols = (
  options: WarehouseColumnOptions,
): AppColumnDef<IArticleSimple>[] => [
  // "Todos" mezcla categorías, así que también trae herramientas: el selector
  // de estado necesita sus subestados de calibración.
  ...buildBaseCols(options, true),
  quantityCol,
  buildActionsCol(options.canManageTags),
];

export const getColumnsByCategory = (
  cat: "all" | "COMPONENT" | "PART" | "CONSUMABLE" | "TOOL",
  options: WarehouseColumnOptions = {},
): AppColumnDef<IArticleSimple>[] => {
  if (cat === "TOOL") return buildHerramientaCols(options);
  if (cat === "CONSUMABLE") return buildConsumibleCols(options);
  if (cat === "COMPONENT" || cat === "PART")
    return buildComponenteCols(options);
  return buildAllCategoriesCols(options);
};

/**
 * Si el artículo cuenta como stock disponible: solo lo que está en STORED, el
 * mismo criterio que `available_quantity`/`stored_count` de la consulta. Una
 * herramienta en caja (INTOOLBOX) está asignada, no disponible. Un consumible
 * agotado sigue en STORED con existencia cero y tampoco cuenta.
 */
export const isInWarehouseStock = (article: IArticleSimple): boolean => {
  if (
    (article.article_type ?? "").toUpperCase() === "CONSUMABLE" &&
    Number(article.stock ?? article.quantity ?? 0) <= 0
  )
    return false;

  return (article.status ?? "").toUpperCase() === "STORED";
};

/**
 * Agrupa artículos CONSECUTIVOS con la misma clave, respetando el orden en que
 * llegó la lista. El servidor manda cada grupo contiguo y completo.
 */
export function groupSequentially(
  list: IArticleSimple[],
  keyOf: (article: IArticleSimple) => string | number,
) {
  const result: IArticleSimple[] = [];
  let bucket: IArticleSimple[] = [];
  let currentKey: string | number | null = null;

  const flush = () => {
    if (!bucket.length) return;
    if (bucket.length === 1) {
      result.push(bucket[0]);
    } else {
      // Reunimos etiquetas únicas de las unidades del grupo para mostrarlas en la fila agrupada.
      const unitTagMap = new Map<number, InventoryTagSummary>();
      for (const item of bucket) {
        for (const tag of item.tags ?? []) {
          if (!unitTagMap.has(tag.id)) unitTagMap.set(tag.id, tag);
        }
      }

      result.push({
        ...bucket[0],
        __isGroup: true,
        __groupCount: bucket.length,
        __groupStock: bucket.filter(isInWarehouseStock).length,
        tags: [...unitTagMap.values()],
        subRows: bucket,
      });
    }
    bucket = [];
  };

  for (const item of list) {
    const key = keyOf(item);
    if (currentKey !== null && key !== currentKey) flush();
    currentKey = key;
    bucket.push(item);
  }

  flush();
  return result;
}
