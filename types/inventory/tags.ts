/** Paleta sobria de tonos técnicos para etiquetas de inventario. */
export const INVENTORY_TAG_COLORS = [
  "slate",
  "zinc",
  "blue",
  "emerald",
  "amber",
  "red",
] as const;

export type InventoryTagColor = (typeof INVENTORY_TAG_COLORS)[number];

/** Etiqueta ligera que viaja en cada fila del inventario. */
export interface InventoryTagSummary {
  id: number;
  name: string;
  color: InventoryTagColor | string;
}

/** Etiqueta del catálogo de la sede, con cuántas asignaciones tiene. */
export interface InventoryTag extends InventoryTagSummary {
  slug: string;
  items_count: number;
}

export const INVENTORY_TAG_STYLES: Record<
  InventoryTagColor,
  { badge: string; dot: string; text: string; label: string }
> = {
  slate: {
    badge:
      "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800/80 dark:text-slate-200 dark:border-slate-700",
    dot: "bg-slate-600",
    text: "text-slate-600 dark:text-slate-300",
    label: "Acero",
  },
  zinc: {
    badge:
      "bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-800/80 dark:text-zinc-200 dark:border-zinc-700",
    dot: "bg-zinc-600",
    text: "text-zinc-600 dark:text-zinc-300",
    label: "Grafito",
  },
  blue: {
    badge:
      "bg-slate-100 text-blue-900 border-blue-900/25 dark:bg-blue-950/50 dark:text-blue-200 dark:border-blue-800/70",
    dot: "bg-blue-800",
    text: "text-blue-800 dark:text-blue-300",
    label: "Azul marino",
  },
  emerald: {
    badge:
      "bg-emerald-950/5 text-emerald-900 border-emerald-800/25 dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-800/60",
    dot: "bg-emerald-700",
    text: "text-emerald-800 dark:text-emerald-300",
    label: "Verde técnico",
  },
  amber: {
    badge:
      "bg-amber-950/5 text-amber-900 border-amber-700/30 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-800/60",
    dot: "bg-amber-700",
    text: "text-amber-800 dark:text-amber-300",
    label: "Ámbar",
  },
  red: {
    badge:
      "bg-red-950/5 text-red-900 border-red-800/25 dark:bg-red-950/40 dark:text-red-200 dark:border-red-800/60",
    dot: "bg-red-800",
    text: "text-red-800 dark:text-red-300",
    label: "Rojo alerta",
  },
};

export function tagStyle(color?: string | null) {
  return (
    INVENTORY_TAG_STYLES[(color as InventoryTagColor) ?? "slate"] ??
    INVENTORY_TAG_STYLES.slate
  );
}
