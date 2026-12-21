"use client";

import { useMemo, useState } from "react";
import { Check, Loader2, Search, Tag } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  useInventoryTags,
  useSyncInventoryTags,
  type SyncInventoryTagsPayload,
} from "@/hooks/mantenimiento/almacen/inventario/useInventoryTags";
import { cn } from "@/lib/utils";
import { tagStyle, type InventoryTagSummary } from "@/types/inventory/tags";

/** Pills compactos de solo lectura para mostrar etiquetas en tablas y diálogos. */
export function InventoryTagPills({
  tags,
  inheritedTags,
  maxVisible = 3,
  className,
}: {
  tags?: InventoryTagSummary[];
  /** Etiquetas heredadas del número de parte (se muestran con borde punteado). */
  inheritedTags?: InventoryTagSummary[];
  maxVisible?: number;
  className?: string;
}) {
  const combined = useMemo(() => {
    const seen = new Set<number>();
    const list: Array<InventoryTagSummary & { inherited: boolean }> = [];

    for (const tag of inheritedTags ?? []) {
      if (!seen.has(tag.id)) {
        seen.add(tag.id);
        list.push({ ...tag, inherited: true });
      }
    }
    for (const tag of tags ?? []) {
      if (!seen.has(tag.id)) {
        seen.add(tag.id);
        list.push({ ...tag, inherited: false });
      }
    }
    return list;
  }, [tags, inheritedTags]);

  if (combined.length === 0) return null;

  const visible = combined.slice(0, maxVisible);
  const hiddenCount = combined.length - visible.length;

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5",
        className,
      )}
    >
      {visible.map((tag) => {
        const style = tagStyle(tag.color);
        return (
          <span
            key={tag.id}
            title={
              tag.inherited
                ? `${tag.name} (etiqueta del número de parte)`
                : tag.name
            }
            className={cn(
              "inline-flex max-w-36 items-center gap-1 text-[11px] font-medium leading-tight",
              style.text,
            )}
          >
            <Tag className="size-3 shrink-0" />
            <span className="truncate">{tag.name}</span>
          </span>
        );
      })}
      {hiddenCount > 0 && (
        <span className="text-[11px] text-muted-foreground tabular-nums">
          +{hiddenCount}
        </span>
      )}
    </div>
  );
}

export type AssignTagTarget =
  | { type: "article"; id: number; label: string }
  | { type: "general_article"; id: number; label: string }
  | { type: "part_number"; partNumber: string; label: string };

/**
 * Diálogo controlado para asignar/quitar etiquetas desde un menú desplegable
 * (DropdownMenu), igual que Historial de estados o Documentación.
 */
export function InventoryTagAssignDialog({
  open,
  onOpenChange,
  target,
  currentTags,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: AssignTagTarget;
  currentTags: InventoryTagSummary[];
}) {
  const [query, setQuery] = useState("");
  const [draftIds, setDraftIds] = useState<number[]>([]);
  const [wasOpen, setWasOpen] = useState(open);

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setDraftIds(currentTags.map((t) => t.id));
      setQuery("");
    }
  }

  const { data: allTags = [], isLoading } = useInventoryTags(open);
  const syncTags = useSyncInventoryTags();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allTags;
    return allTags.filter((t) => t.name.toLowerCase().includes(q));
  }, [allTags, query]);

  const toggle = (id: number) => {
    setDraftIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const hasChanges = useMemo(() => {
    const current = [...currentTags.map((t) => t.id)].sort((a, b) => a - b);
    const draft = [...draftIds].sort((a, b) => a - b);
    if (current.length !== draft.length) return true;
    return current.some((id, idx) => id !== draft[idx]);
  }, [currentTags, draftIds]);

  const handleSave = async () => {
    const payload: SyncInventoryTagsPayload =
      target.type === "part_number"
        ? {
            target_type: "part_number",
            part_number: target.partNumber,
            tag_ids: draftIds,
          }
        : {
            target_type: target.type,
            target_id: target.id,
            tag_ids: draftIds,
          };

    await syncTags.mutateAsync(payload);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Tag className="size-4" />
            Etiquetas — {target.label}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {target.type === "part_number"
              ? "Estas etiquetas se aplican a todas las unidades actuales y futuras de este número de parte en esta sede."
              : "Selecciona las etiquetas para clasificar este artículo."}
          </DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar etiqueta..."
            className="h-9 pl-8 text-sm"
          />
        </div>

        <div className="max-h-60 overflow-y-auto space-y-1 pr-1">
          {isLoading ? (
            <div className="flex justify-center py-6">
              <Loader2 className="size-5 animate-spin text-muted-foreground" />
            </div>
          ) : filtered.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {allTags.length === 0
                ? "No hay etiquetas creadas en esta sede."
                : "Sin coincidencias."}
            </p>
          ) : (
            filtered.map((tag) => {
              const checked = draftIds.includes(tag.id);
              const style = tagStyle(tag.color);

              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggle(tag.id)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-md border px-3 py-2 text-left text-sm transition-colors hover:bg-muted/60",
                    checked
                      ? "border-foreground/20 bg-muted/70 font-medium"
                      : "border-transparent",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={cn(
                        "size-2.5 shrink-0 rounded-full",
                        style.dot,
                      )}
                    />
                    <span className="truncate">{tag.name}</span>
                  </span>
                  {checked && (
                    <Check className="size-4 shrink-0 text-primary" />
                  )}
                </button>
              );
            })
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={!hasChanges || syncTags.isPending}
            onClick={handleSave}
          >
            {syncTags.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              "Guardar"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Popover compacto usado dentro de diálogos (como la cabecera de
 * PartNumberGroupDialog) para asignar etiquetas sin apilar otro modal encima.
 */
export function InventoryTagAssignPopover({
  target,
  currentTags,
  compact = false,
  buttonLabel,
}: {
  target: AssignTagTarget;
  currentTags: InventoryTagSummary[];
  compact?: boolean;
  buttonLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [draftIds, setDraftIds] = useState<number[]>([]);

  const { data: allTags = [], isLoading } = useInventoryTags(open);
  const syncTags = useSyncInventoryTags();

  const handleOpenChange = (next: boolean) => {
    if (next) {
      setDraftIds(currentTags.map((t) => t.id));
      setQuery("");
    }
    setOpen(next);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allTags;
    return allTags.filter((t) => t.name.toLowerCase().includes(q));
  }, [allTags, query]);

  const toggle = (id: number) => {
    setDraftIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const hasChanges = useMemo(() => {
    const current = [...currentTags.map((t) => t.id)].sort((a, b) => a - b);
    const draft = [...draftIds].sort((a, b) => a - b);
    if (current.length !== draft.length) return true;
    return current.some((id, idx) => id !== draft[idx]);
  }, [currentTags, draftIds]);

  const handleSave = async () => {
    const payload: SyncInventoryTagsPayload =
      target.type === "part_number"
        ? {
            target_type: "part_number",
            part_number: target.partNumber,
            tag_ids: draftIds,
          }
        : {
            target_type: target.type,
            target_id: target.id,
            tag_ids: draftIds,
          };

    await syncTags.mutateAsync(payload);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant={compact ? "ghost" : "outline"}
          size={compact ? "icon" : "sm"}
          onClick={(e) => e.stopPropagation()}
          title={`Etiquetar ${target.label}`}
          aria-label={`Etiquetar ${target.label}`}
          className={cn(
            compact
              ? "size-8 p-2 text-muted-foreground hover:text-foreground"
              : "h-8 gap-1.5 text-xs",
          )}
        >
          <Tag className="size-4" />
          {!compact && <span>{buttonLabel ?? "Etiquetas"}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-64 p-2.5"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="mb-2 truncate text-xs font-semibold text-foreground">
          {target.label}
        </p>

        <div className="relative mb-2">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar etiqueta..."
            className="h-8 pl-8 text-xs"
          />
        </div>

        <div className="max-h-48 overflow-y-auto space-y-0.5">
          {isLoading ? (
            <div className="flex justify-center py-4">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : filtered.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              {allTags.length === 0
                ? "Crea etiquetas desde el botón Etiquetas."
                : "Sin coincidencias."}
            </p>
          ) : (
            filtered.map((tag) => {
              const checked = draftIds.includes(tag.id);
              const style = tagStyle(tag.color);

              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggle(tag.id)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors hover:bg-muted",
                    checked && "bg-muted/70 font-medium",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className={cn("size-2 shrink-0 rounded-full", style.dot)}
                    />
                    <span className="truncate">{tag.name}</span>
                  </span>
                  {checked && (
                    <Check className="size-3.5 shrink-0 text-primary" />
                  )}
                </button>
              );
            })
          )}
        </div>

        <div className="mt-2 flex justify-end gap-1.5 border-t pt-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={() => setOpen(false)}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            size="sm"
            className="h-7 px-2.5 text-xs"
            disabled={!hasChanges || syncTags.isPending}
            onClick={handleSave}
          >
            {syncTags.isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              "Guardar"
            )}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
