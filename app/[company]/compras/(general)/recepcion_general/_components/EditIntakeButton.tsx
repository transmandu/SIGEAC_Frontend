"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAuth } from "@/contexts/AuthContext";
import type { GeneralArticleIntake } from "@/types/purchase";
import EditIntakeDialog from "./EditIntakeDialog";

// Corrección administrativa del registro (fechas mal cargadas, sobre todo).
// Solo SUPERUSER, pero para él aparece en TODA fila: cualquier estado, almacén
// o entrega directa. El backend repite el gate en la ruta.
export const EditIntakeButton = ({
  intake,
}: {
  intake: GeneralArticleIntake;
}) => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  const isSuperUser = (user?.roles?.map((role) => role.name) || []).includes(
    "SUPERUSER",
  );

  if (!isSuperUser) return null;

  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setOpen(true)}
            className="
              size-8 rounded-lg
              border-amber-500/30 bg-amber-500/10 text-amber-700
              hover:bg-amber-500/20 hover:text-amber-800
              dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300
              dark:hover:bg-amber-400/20 dark:hover:text-amber-200
            "
          >
            <Pencil className="size-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Corregir recepción</TooltipContent>
      </Tooltip>

      {open && (
        <EditIntakeDialog intake={intake} open={open} onOpenChange={setOpen} />
      )}
    </>
  );
};
