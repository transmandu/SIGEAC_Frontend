"use client";

import { useState } from "react";
import { Check, Loader2, Pencil, Plus, Tag, Trash2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  useCreateInventoryTag,
  useDeleteInventoryTag,
  useInventoryTags,
  useUpdateInventoryTag,
} from "@/hooks/mantenimiento/almacen/inventario/useInventoryTags";
import { cn } from "@/lib/utils";
import {
  INVENTORY_TAG_COLORS,
  INVENTORY_TAG_STYLES,
  tagStyle,
  type InventoryTag,
  type InventoryTagColor,
} from "@/types/inventory/tags";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function ColorPicker({
  value,
  onChange,
  disabled,
}: {
  value: InventoryTagColor;
  onChange: (color: InventoryTagColor) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {INVENTORY_TAG_COLORS.map((color) => {
        const style = INVENTORY_TAG_STYLES[color];
        const selected = value === color;
        return (
          <button
            key={color}
            type="button"
            disabled={disabled}
            onClick={() => onChange(color)}
            title={style.label}
            aria-label={style.label}
            className={cn(
              "flex size-6 items-center justify-center rounded-full border transition-transform hover:scale-110",
              style.dot,
              selected
                ? "ring-2 ring-foreground ring-offset-2 ring-offset-background"
                : "border-transparent opacity-75 hover:opacity-100",
            )}
          >
            {selected && <Check className="size-3.5 text-white" />}
          </button>
        );
      })}
    </div>
  );
}

export function InventoryTagsManagerDialog({ open, onOpenChange }: Props) {
  const { data: tags = [], isLoading } = useInventoryTags(open);
  const createTag = useCreateInventoryTag();
  const updateTag = useUpdateInventoryTag();
  const deleteTag = useDeleteInventoryTag();

  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState<InventoryTagColor>("blue");
  const [editing, setEditing] = useState<{
    id: number;
    name: string;
    color: InventoryTagColor;
  } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;

    await createTag.mutateAsync({ name: trimmed, color: newColor });
    setNewName("");
  };

  const handleSaveEdit = async () => {
    if (!editing || !editing.name.trim()) return;
    await updateTag.mutateAsync({
      id: editing.id,
      name: editing.name.trim(),
      color: editing.color,
    });
    setEditing(null);
  };

  const handleDelete = async (id: number) => {
    await deleteTag.mutateAsync(id);
    setConfirmDeleteId(null);
  };

  const startEdit = (tag: InventoryTag) => {
    setConfirmDeleteId(null);
    setEditing({
      id: tag.id,
      name: tag.name,
      color: (INVENTORY_TAG_COLORS.includes(tag.color as InventoryTagColor)
        ? tag.color
        : "slate") as InventoryTagColor,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] flex flex-col sm:max-w-lg">
        <DialogHeader className="shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <Tag className="size-5" />
            Etiquetas de inventario
          </DialogTitle>
          <DialogDescription>
            Crea y organiza etiquetas para clasificar artículos y números de
            parte en esta sede.
          </DialogDescription>
        </DialogHeader>

        {/* Formulario de nueva etiqueta */}
        <form
          onSubmit={handleCreate}
          className="shrink-0 space-y-3 rounded-lg border bg-muted/30 p-3"
        >
          <div className="flex gap-2">
            <Input
              placeholder="Ej: YV2272, Crítico, Consumo rápido..."
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              maxLength={80}
              disabled={createTag.isPending}
              className="h-9"
            />
            <Button
              type="submit"
              size="sm"
              className="h-9 shrink-0 gap-1.5"
              disabled={!newName.trim() || createTag.isPending}
            >
              {createTag.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Plus className="size-4" />
              )}
              Crear
            </Button>
          </div>
          <ColorPicker
            value={newColor}
            onChange={setNewColor}
            disabled={createTag.isPending}
          />
        </form>

        {/* Lista de etiquetas existentes */}
        <div className="min-h-0 flex-1 overflow-y-auto space-y-2 pr-1">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : tags.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Aún no hay etiquetas creadas en esta sede.
            </p>
          ) : (
            tags.map((tag) => {
              const isEditingThis = editing?.id === tag.id;
              const isConfirmingDelete = confirmDeleteId === tag.id;
              const style = tagStyle(tag.color);

              if (isEditingThis) {
                return (
                  <div
                    key={tag.id}
                    className="space-y-2.5 rounded-lg border bg-muted/20 p-3"
                  >
                    <div className="flex items-center gap-2">
                      <Input
                        value={editing.name}
                        onChange={(e) =>
                          setEditing({ ...editing, name: e.target.value })
                        }
                        maxLength={80}
                        className="h-8 text-sm"
                        autoFocus
                      />
                      <Button
                        type="button"
                        size="icon"
                        variant="default"
                        className="size-8 shrink-0"
                        disabled={!editing.name.trim() || updateTag.isPending}
                        onClick={handleSaveEdit}
                        aria-label="Guardar cambios"
                      >
                        {updateTag.isPending ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <Check className="size-4" />
                        )}
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-8 shrink-0"
                        onClick={() => setEditing(null)}
                        aria-label="Cancelar"
                      >
                        <X className="size-4" />
                      </Button>
                    </div>
                    <ColorPicker
                      value={editing.color}
                      onChange={(color) => setEditing({ ...editing, color })}
                      disabled={updateTag.isPending}
                    />
                  </div>
                );
              }

              return (
                <div
                  key={tag.id}
                  className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
                        style.badge,
                      )}
                    >
                      <span
                        className={cn("size-1.5 rounded-full", style.dot)}
                      />
                      <span className="truncate">{tag.name}</span>
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {tag.items_count}{" "}
                      {tag.items_count === 1 ? "asignación" : "asignaciones"}
                    </span>
                  </div>

                  {isConfirmingDelete ? (
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        className="h-7 px-2 text-xs"
                        disabled={deleteTag.isPending}
                        onClick={() => handleDelete(tag.id)}
                      >
                        {deleteTag.isPending ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          "Eliminar"
                        )}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-xs"
                        onClick={() => setConfirmDeleteId(null)}
                      >
                        Cancelar
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-7"
                        onClick={() => startEdit(tag)}
                        aria-label={`Editar ${tag.name}`}
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-7 text-destructive hover:text-destructive"
                        onClick={() => {
                          setEditing(null);
                          setConfirmDeleteId(tag.id);
                        }}
                        aria-label={`Eliminar ${tag.name}`}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
