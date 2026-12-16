"use client";

import { useMemo } from "react";
import { Boxes, Loader2, Save, TriangleAlert } from "lucide-react";

const REQUIRED_MODULE_VALUES = new Set(["human_resources"]);

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { DialogButton } from "@/components/misc/DialogButton";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";

import { useGetModules } from "@/hooks/sistema/useGetModules";
import { useSyncCompanyModules } from "@/actions/sistema/empresas/actions";
import { Company } from "@/types";
import { useResettingState } from "@/hooks/useResettingState";

interface Props {
  company: Company;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ManageCompanyModulesDialog = ({ company, open, onOpenChange }: Props) => {
  const { data: modules, isLoading, isError } = useGetModules();
  const { syncCompanyModules } = useSyncCompanyModules();

  const assignedIds = useMemo(
    () => (company.modules ?? []).map((m) => m.id),
    [company.modules],
  );

  const requiredIds = useMemo(
    () =>
      (modules ?? [])
        .filter((m) => REQUIRED_MODULE_VALUES.has(m.value.toLowerCase()))
        .map((m) => m.id),
    [modules],
  );

  const initialSelected = useMemo(
    () => Array.from(new Set([...assignedIds, ...requiredIds])),
    [assignedIds, requiredIds],
  );

  // Al reabrir, la selección parte de lo que la compañía tiene guardado más los
  // módulos obligatorios del sistema.
  const [selected, setSelected] = useResettingState<number[]>(initialSelected, [
    open,
    initialSelected,
  ]);

  const toggle = (id: number) => {
    if (requiredIds.includes(id)) return;

    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const isDirty =
    selected.length !== assignedIds.length ||
    selected.some((id) => !assignedIds.includes(id));

  const removed = useMemo(
    () => (company.modules ?? []).filter((m) => !selected.includes(m.id)),
    [company.modules, selected],
  );

  const handleSubmit = async () => {
    await syncCompanyModules.mutateAsync({
      slug: company.slug,
      module_ids: selected,
    });

    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Boxes className="size-5" />
            Módulos de {company.name}
          </DialogTitle>

          <DialogDescription>
            Seleccione los módulos habilitados para esta empresa.
          </DialogDescription>
        </DialogHeader>

        {removed.length > 0 && (
          <div className="flex gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2.5">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />

            <div className="flex flex-col gap-1 text-xs">
              <span className="font-medium text-amber-900 dark:text-amber-200">
                Va a quitar {removed.length}{" "}
                {removed.length === 1 ? "módulo" : "módulos"}
              </span>

              <span className="text-amber-800/90 dark:text-amber-200/80">
                Los usuarios perderán su acceso a{" "}
                {removed.map((m) => m.label).join(", ")} en esta empresa y habrá
                que reasignarlo a mano si lo vuelve a habilitar. Los datos ya
                registrados no se borran.
              </span>
            </div>
          </div>
        )}

        {isLoading && (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        )}

        {isError && (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Ha ocurrido un error al cargar los módulos.
          </p>
        )}

        {modules && (
          <ScrollArea className="max-h-72 pr-3">
            <div className="flex flex-col gap-1">
              {modules.map((module) => {
                const isRequired = REQUIRED_MODULE_VALUES.has(
                  module.value.toLowerCase(),
                );

                return (
                  <label
                    key={module.id}
                    htmlFor={`module-${module.id}`}
                    className={
                      isRequired
                        ? "flex cursor-not-allowed items-center gap-3 rounded-lg border border-transparent px-3 py-2.5 opacity-80"
                        : "flex cursor-pointer items-center gap-3 rounded-lg border border-transparent px-3 py-2.5 transition-colors hover:border-border/70 hover:bg-muted/40"
                    }
                  >
                    <Checkbox
                      id={`module-${module.id}`}
                      checked={isRequired || selected.includes(module.id)}
                      disabled={isRequired}
                      onCheckedChange={() => toggle(module.id)}
                    />

                    <div className="flex flex-1 flex-col leading-tight">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">
                          {module.label}
                        </span>
                        {isRequired && (
                          <span className="text-[11px] font-medium text-muted-foreground">
                            Obligatorio
                          </span>
                        )}
                      </div>

                      <span className="text-[11px] uppercase tracking-wide text-muted-foreground">
                        {module.value}
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>
          </ScrollArea>
        )}

        <DialogFooter>
          <DialogButton
            tone="cancel"
            onClick={() => onOpenChange(false)}
            disabled={syncCompanyModules.isPending}
          >
            Cancelar
          </DialogButton>

          <DialogButton
            onClick={handleSubmit}
            disabled={!isDirty}
            busy={syncCompanyModules.isPending}
            icon={<Save />}
          >
            Guardar
          </DialogButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ManageCompanyModulesDialog;
