"use client";

import { type AppColumnDef } from "@/lib/table";
import { DataTableColumnHeader } from "@/components/tables/DataTableHeader";
import { Badge } from "@/components/ui/badge";
import { GeneralArticle, Unit } from "@/types";
import GeneralArticleDropDownActions from "@/components/dropdowns/mantenimiento/almacen/GeneralArticleDropDownActions";
import ArticleImageCell from "@/components/misc/ArticleImageCell";
import { InventoryTagPills } from "@/components/misc/InventoryTagPills";
import { numericSortingFn, textSortingFn } from "@/lib/warehouse/sorting";
import { formatQuantity } from "@/lib/utils";
import { Ruler } from "lucide-react";

/**
 * Un artículo con artículos individuales se muestra agrupado: su detalle
 * (los identificados y los sin identificar) vive en el diálogo de la fila.
 */
export const groupedIndividuals = (article: GeneralArticle) => {
  const total = article.individuals?.total ?? 0;
  if (total === 0 || article.dimension) return null;

  const stocked = article.individuals?.stocked ?? 0;
  const anonymous = Math.max(
    0,
    Math.floor(Number(article.quantity ?? 0)) - stocked,
  );

  return {
    total,
    anonymous,
    rows: total + (anonymous > 0 ? 1 : 0),
    /** Unidades que siguen en el almacén. */
    stock: stocked + anonymous,
    /** Todo lo registrado, incluido lo ya despachado o fuera del almacén. */
    registered: total + anonymous,
  };
};

export const buildGeneralColumns = (
  unitOptions: { value: string; label: string }[] = [],
): AppColumnDef<GeneralArticle>[] => [
  {
    accessorKey: "description",
    sortFn: textSortingFn((row) => row.description),
    header: ({ column }) => (
      <div className="flex justify-center">
        <DataTableColumnHeader filter column={column} title="Descripción" />
      </div>
    ),
    cell: ({ row }) => {
      const value = row.original.description?.trim() || "N/A";

      return (
        <div className="flex justify-center">
          <div className="max-w-130 flex flex-col items-center gap-1">
            <p className="text-center font-bold text-sm" title={value}>
              {value}
            </p>
            <InventoryTagPills tags={row.original.tags} />
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "brand_model",
    sortFn: textSortingFn((row) => row.brand_model),
    header: ({ column }) => (
      <div className="flex justify-center">
        <DataTableColumnHeader filter column={column} title="Marca / Modelo" />
      </div>
    ),
    cell: ({ row }) => {
      const value = row.original.brand_model?.trim() || "N/A";

      return (
        <div className="flex justify-center">
          <div className="max-w-70">
            <p
              className="text-center text-sm text-muted-foreground font-medium  italic"
              title={value}
            >
              {value}
            </p>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "variant_type",
    sortFn: textSortingFn((row) => row.variant_type),
    header: ({ column }) => (
      <div className="flex justify-center">
        <DataTableColumnHeader
          filter
          column={column}
          title="Present. / Especif."
        />
      </div>
    ),
    cell: ({ row }) => {
      const value = row.original.variant_type?.trim() || "N/A";

      return (
        <div className="flex justify-center">
          <div className="max-w-60">
            <p className="text-center text-sm font-medium" title={value}>
              {value}
            </p>
          </div>
        </div>
      );
    },
  },
  {
    id: "image",
    header: () => (
      <div className="flex justify-center">
        <span className="text-sm font-medium">Img.</span>
      </div>
    ),
    cell: ({ row }) => (
      <ArticleImageCell
        image={row.original.image}
        alt={row.original.description}
      />
    ),
    enableSorting: false,
    // Solo el icono más un respiro lateral: sin esto la columna se reparte
    // el ancho sobrante y queda desproporcionada para lo que muestra.
    meta: { className: "w-[64px] px-2" } as any,
  },
  {
    accessorKey: "quantity",
    sortFn: numericSortingFn((row) => Number(row.quantity ?? 0)),
    filterFn: (row, _id, value) => {
      const raw = String(value ?? "").trim();
      if (!raw) return true;

      const qty = Number(row.original.quantity ?? 0);

      const range = raw.match(/^(<=|>=|<|>)\s*(\d+(?:\.\d+)?)$/);
      if (range) {
        const n = Number(range[2]);
        if (range[1] === "<") return qty < n;
        if (range[1] === "<=") return qty <= n;
        if (range[1] === ">") return qty > n;
        return qty >= n;
      }

      return String(qty).includes(raw);
    },
    header: ({ column }) => (
      <div className="flex justify-center">
        <DataTableColumnHeader filter column={column} title="Cantidad" />
      </div>
    ),
    cell: ({ row }) => {
      const qty = Number(row.original.quantity ?? 0);
      const isAvailable = qty > 0;
      const dim = row.original.dimension;
      const grouped = groupedIndividuals(row.original);

      if (grouped) {
        return (
          <div className="flex flex-col items-center gap-1">
            {grouped.stock > 0 ? (
              <Badge variant="outline" className="px-3 py-1 text-xs font-bold">
                AGRUPADO ({grouped.stock})
              </Badge>
            ) : (
              <Badge
                variant="destructive"
                className="px-3 py-1 text-xs font-bold"
              >
                NO DISPONIBLE
              </Badge>
            )}
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {grouped.registered} registrado
              {grouped.registered === 1 ? "" : "s"} en total
            </span>
          </div>
        );
      }

      // En un artículo dimensionado la cantidad son piezas equivalentes:
      // "4.5" no se entiende sin decir que son 4 hojas y media, ni sin el
      // saldo real, que es lo que determina qué se puede cortar.
      if (dim) {
        return (
          <div className="flex flex-col items-center gap-1">
            <Badge
              variant={isAvailable ? "default" : "destructive"}
              className="tabular-nums px-2 py-1 text-xs"
            >
              {isAvailable
                ? `${formatQuantity(qty)} pza. equiv.`
                : "No Disponible"}
            </Badge>
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {dim.total_remaining} {dim.magnitude_label} en{" "}
              {dim.available_pieces} pza.
            </span>
          </div>
        );
      }

      return (
        <div className="flex justify-center">
          <Badge
            variant={isAvailable ? "default" : "destructive"}
            className="tabular-nums px-2 py-1 text-xs"
          >
            {isAvailable ? formatQuantity(qty) : "No Disponible"}
          </Badge>
        </div>
      );
    },
  },
  {
    id: "unit",
    accessorFn: (row) => row.general_primary_unit?.label ?? "",
    filterFn: (row, id, value) => {
      const raw = String(value ?? "").trim();
      if (!raw) return true;
      return String(row.getValue(id) ?? "") === raw;
    },
    enableSorting: false,
    header: ({ column }) => (
      <div className="flex justify-center">
        <DataTableColumnHeader
          column={column}
          title="Unidad"
          filterOptions={unitOptions}
        />
      </div>
    ),
    cell: ({ row }) => {
      const unitLabel = row.original.general_primary_unit?.label?.trim();
      const dim = row.original.dimension;

      // La unidad base de un artículo dimensionado no describe cómo se
      // maneja: lo que importa es el tamaño de la pieza que se corta.
      if (dim) {
        return (
          <div className="flex justify-center">
            <Badge
              variant="secondary"
              className="flex items-center gap-1 px-2 py-1 text-xs"
            >
              <Ruler className="h-3 w-3" />
              {dim.axes === 2
                ? `${dim.piece_length} × ${dim.piece_width} ${dim.measure_unit_label ?? ""}`
                : `${dim.piece_length} ${dim.measure_unit_label ?? ""}`}
            </Badge>
          </div>
        );
      }

      if (!unitLabel) {
        return (
          <div className="flex justify-center">
            <span className="text-sm text-muted-foreground">N/A</span>
          </div>
        );
      }

      return (
        <div className="flex justify-center">
          <Badge variant="outline" className="px-2 py-1 text-xs">
            {unitLabel}
          </Badge>
        </div>
      );
    },
  },
  {
    id: "actions",
    header: ({ column }) => (
      <div className="flex justify-center">
        <DataTableColumnHeader column={column} title="Acciones" />
      </div>
    ),
    cell: ({ row }) => (
      // Las acciones y sus diálogos no deben abrir el detalle de la fila.
      <div
        className="flex justify-center"
        onClick={(event) => event.stopPropagation()}
      >
        <GeneralArticleDropDownActions article={row.original} />
      </div>
    ),
    enableSorting: false,
    enableHiding: false,
  },
];

export const columns = buildGeneralColumns();

/**
 * Opciones del filtro de unidad, del catálogo de unidades: con paginación por
 * cursor la página cargada no tiene todas las que existen en el inventario.
 */
export const getUnitOptions = (units: Pick<Unit, "label">[] | undefined) => {
  const labels = new Set<string>();

  for (const unit of units ?? []) {
    const label = unit.label?.trim();
    if (label) labels.add(label);
  }

  return Array.from(labels)
    .sort((a, b) => a.localeCompare(b))
    .map((label) => ({ value: label, label }));
};
