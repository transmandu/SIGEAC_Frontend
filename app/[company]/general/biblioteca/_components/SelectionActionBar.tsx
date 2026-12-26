"use client";

import { ArrowRightLeft, Copy, Star, Trash2, X } from "lucide-react";
import { StripButton } from "@/components/library/StripButton";

interface SelectionActionBarProps {
  count: number;
  allFavorite: boolean;
  onMove: () => void;
  onCopy: () => void;
  onToggleFavorite: () => void;
  onDelete: () => void;
  onClear: () => void;
}

export function SelectionActionBar({
  count,
  allFavorite,
  onMove,
  onCopy,
  onToggleFavorite,
  onDelete,
  onClear,
}: SelectionActionBarProps) {
  return (
    <div className="flex shrink-0 items-center gap-3 border-b bg-primary/5 px-4 py-2 max-sm:px-3">
      <span className="text-[13px] font-semibold text-primary">
        {count}{" "}
        {count === 1 ? "documento seleccionado" : "documentos seleccionados"}
      </span>
      <StripButton icon={ArrowRightLeft} onClick={onMove} className="ml-auto">
        Mover a...
      </StripButton>
      <StripButton icon={Copy} onClick={onCopy}>
        Copiar a...
      </StripButton>
      <StripButton icon={Star} onClick={onToggleFavorite}>
        {allFavorite ? "Quitar favoritos" : "Favoritos"}
      </StripButton>
      <StripButton icon={Trash2} danger onClick={onDelete}>
        Eliminar
      </StripButton>
      <button
        type="button"
        onClick={onClear}
        aria-label="Limpiar selección"
        className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted max-sm:size-10"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
