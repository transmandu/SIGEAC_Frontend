"use client";

import { useMemo, useState } from "react";
import { Building2, MapPin, Search, SearchX, X } from "lucide-react";

import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { fieldClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { EmptyState } from "@/components/misc/EmptyState";
import { TagBadge } from "@/components/misc/TagBadge";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDebounce } from "@/hooks/helpers/useDebounce";
import { useSearchAcrossLocations } from "@/hooks/mantenimiento/almacen/articulos/useSearchAcrossLocations";
import { cn } from "@/lib/utils";
import { AvailabilityDisplay } from "./AvailabilityDisplay";
import { ConditionDisplay } from "./ConditionDisplay";

interface SearchAcrossLocationsDialogProps {
  simpleAvailabilityOnly?: boolean;
}

export function SearchAcrossLocationsDialog({
  simpleAvailabilityOnly = false,
}: SearchAcrossLocationsDialogProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 350);

  const { data, isLoading, isFetching } = useSearchAcrossLocations(
    open ? debounced : "",
  );
  const items = useMemo(() => data?.aeronautical ?? [], [data?.aeronautical]);
  const hasQuery = debounced.trim().length >= 2;

  const uniqueLocationsCount = useMemo(
    () => new Set(items.map((item) => item.location)).size,
    [items],
  );

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setSearch("");
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <ActionTriggerButton
          type="button"
          size="sm"
          className="h-9 px-3.5 text-xs max-sm:h-10 max-sm:w-full"
        >
          <Building2 className="size-4" />
          <span>Consultar en otras sedes</span>
        </ActionTriggerButton>
      </DialogTrigger>

      <FormDialogContent
        lockOutside={false}
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="sm:max-w-4xl"
        icon={Building2}
        title="Consultar existencia en otras sedes"
        description="Busque por número de parte para verificar si existe en otras estaciones de la empresa."
      >
        <div className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Escriba al menos 2 caracteres del Nro. de parte..."
                aria-label="Buscar por número de parte en otras sedes"
                className={cn(fieldClass, "pr-9 pl-9")}
              />
              {search && (
                <button
                  type="button"
                  aria-label="Limpiar búsqueda"
                  onClick={() => setSearch("")}
                  className="absolute top-1/2 right-2.5 z-10 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground transition-colors hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>

            {hasQuery && !isLoading && !isFetching && items.length > 0 && (
              <span className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums">
                {items.length}{" "}
                {items.length === 1 ? "coincidencia" : "coincidencias"} en{" "}
                {uniqueLocationsCount}{" "}
                {uniqueLocationsCount === 1 ? "sede" : "sedes"}
              </span>
            )}
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60">
            {!hasQuery ? (
              <div className="p-8">
                <EmptyState
                  icon={Search}
                  title="Ingrese un número de parte"
                  description="Escriba al menos 2 caracteres para consultar existencias en otras sedes."
                />
              </div>
            ) : isLoading || isFetching ? (
              <div className="space-y-2.5 p-4">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <Skeleton key={idx} className="h-11 w-full rounded-lg" />
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="p-8">
                <EmptyState
                  icon={SearchX}
                  title="Sin resultados en otras sedes"
                  description="No se encontraron coincidencias para ese número de parte fuera de esta estación."
                />
              </div>
            ) : (
              <>
                {/* Escritorio (sm+) */}
                <div className="hidden overflow-x-auto sm:block">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50 hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-800">
                        <TableHead className="py-3 text-center text-[13px] font-medium">
                          Sede
                        </TableHead>
                        <TableHead className="py-3 text-center text-[13px] font-medium">
                          Nro. de parte
                        </TableHead>
                        <TableHead className="py-3 text-center text-[13px] font-medium">
                          Serial / Lote
                        </TableHead>
                        <TableHead className="py-3 text-center text-[13px] font-medium">
                          Condición
                        </TableHead>
                        <TableHead className="py-3 text-center text-[13px] font-medium">
                          Disponibilidad
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="divide-y divide-border/60">
                      {items.map((item) => (
                        <TableRow
                          key={item.id}
                          className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60"
                        >
                          <TableCell className="text-center">
                            <TagBadge
                              tone="blue"
                              icon={MapPin}
                              className="tabular-nums"
                            >
                              {item.location}
                            </TagBadge>
                          </TableCell>
                          <TableCell className="text-center">
                            <p className="text-sm font-semibold text-slate-700 tabular-nums wrap-anywhere dark:text-slate-200">
                              {item.part_number || "—"}
                            </p>
                            {item.description && (
                              <p className="mx-auto max-w-60 line-clamp-1 text-xs text-muted-foreground wrap-anywhere">
                                {item.description}
                              </p>
                            )}
                          </TableCell>
                          <TableCell className="text-center text-sm text-slate-600 tabular-nums wrap-anywhere dark:text-slate-300">
                            {item.serial || "—"}
                          </TableCell>
                          <TableCell className="text-center">
                            <ConditionDisplay condition={item.condition} />
                          </TableCell>
                          <TableCell className="text-center">
                            <AvailabilityDisplay
                              quantity={
                                item.status?.toUpperCase() === "STORED"
                                  ? item.quantity
                                  : 0
                              }
                              unit={item.unit}
                              status={item.status}
                              category={item.category}
                              simpleOnly={simpleAvailabilityOnly}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Móvil (< sm) */}
                <div className="divide-y divide-border/60 sm:hidden">
                  {items.map((item) => (
                    <div key={item.id} className="space-y-2.5 p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold tabular-nums wrap-anywhere">
                            {item.part_number || "—"}
                          </p>
                          {item.description && (
                            <p className="line-clamp-2 text-xs text-muted-foreground wrap-anywhere">
                              {item.description}
                            </p>
                          )}
                        </div>
                        <TagBadge
                          tone="blue"
                          icon={MapPin}
                          className="shrink-0 tabular-nums"
                        >
                          {item.location}
                        </TagBadge>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <p className="text-muted-foreground">Serial / Lote</p>
                          <p className="font-medium tabular-nums wrap-anywhere">
                            {item.serial || "—"}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Condición</p>
                          <div className="[&>div]:items-start">
                            <ConditionDisplay condition={item.condition} />
                          </div>
                        </div>
                      </div>

                      <div className="[&>div]:items-start [&>div]:justify-start">
                        <AvailabilityDisplay
                          quantity={
                            item.status?.toUpperCase() === "STORED"
                              ? item.quantity
                              : 0
                          }
                          unit={item.unit}
                          status={item.status}
                          category={item.category}
                          simpleOnly={simpleAvailabilityOnly}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </FormDialogContent>
    </Dialog>
  );
}
