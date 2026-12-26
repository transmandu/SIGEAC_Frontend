"use client";

import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";

/** Pie de cada panel: siempre presente para que el panel no cambie de alto al editar. */
export function SaveRow({
  dirty,
  saving,
  onDiscard,
}: {
  dirty: boolean;
  saving: boolean;
  onDiscard: () => void;
}) {
  return (
    <div className="flex justify-end gap-2 border-t pt-4 max-sm:flex-col-reverse max-sm:[&>button]:w-full">
      <Button
        type="button"
        variant="outline"
        disabled={!dirty || saving}
        onClick={onDiscard}
      >
        Descartar
      </Button>
      <Button type="submit" disabled={!dirty || saving} className="min-w-35">
        {saving ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          "Guardar cambios"
        )}
      </Button>
    </div>
  );
}
