"use client";

import {
  Ban,
  Check,
  ChevronsUpDown,
  Loader2,
  QrCode,
  ShieldCheck,
} from "lucide-react";

import { selectTriggerClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import {
  PanelSection,
  PanelStaticLabel,
} from "@/components/forms/PanelSection";
import FormattedInstant from "@/components/misc/FormattedInstant";
import { TagBadge } from "@/components/misc/TagBadge";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { EmployeeUpdateLinkRecord } from "@/hooks/recursos_humanos/useEmployeeUpdateLinks";
import { fullName } from "@/lib/person-name";
import { cn } from "@/lib/utils";
import type { Employee } from "@/types";

import { formatDocument } from "./UpdateLinkHistoryRow";

const EXPIRATION_OPTIONS = [
  { value: "24", label: "24 horas" },
  { value: "48", label: "48 horas (recomendado)" },
  { value: "72", label: "72 horas" },
  { value: "168", label: "7 días" },
];

interface GenerateUpdateLinkSectionProps {
  activeEmployees: Employee[];
  employeePickerOpen: boolean;
  onEmployeePickerOpenChange: (open: boolean) => void;
  selectedEmployeeId: number | null;
  selectedEmployee: Employee | null;
  onSelectEmployee: (employeeId: number) => void;
  loadingSelectedLinks: boolean;
  selectedEmployeeActiveLink: EmployeeUpdateLinkRecord | null;
  hours: string;
  onHoursChange: (hours: string) => void;
  revokingLinkId: number | null;
  onOpenQr: (
    item: EmployeeUpdateLinkRecord,
    fallbackEmployee: Employee,
  ) => void;
  onRevoke: (employeeId: number, linkId: number) => void;
}

export function GenerateUpdateLinkSection({
  activeEmployees,
  employeePickerOpen,
  onEmployeePickerOpenChange,
  selectedEmployeeId,
  selectedEmployee,
  onSelectEmployee,
  loadingSelectedLinks,
  selectedEmployeeActiveLink,
  hours,
  onHoursChange,
  revokingLinkId,
  onOpenQr,
  onRevoke,
}: GenerateUpdateLinkSectionProps) {
  return (
    <PanelSection
      icon={ShieldCheck}
      title="Nuevo enlace de actualización"
      hint="Seleccione un empleado activo y la vigencia del enlace temporal."
    >
      <div className="space-y-4">
        <div>
          <PanelStaticLabel>Empleado</PanelStaticLabel>
          <Popover
            open={employeePickerOpen}
            onOpenChange={onEmployeePickerOpenChange}
            modal
          >
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                role="combobox"
                aria-expanded={employeePickerOpen}
                className={cn(
                  selectTriggerClass,
                  "w-full justify-between font-normal",
                  !selectedEmployee && "text-muted-foreground",
                )}
              >
                <span className="min-w-0 truncate text-left">
                  {selectedEmployee
                    ? `${fullName(selectedEmployee)} (${formatDocument(selectedEmployee.dni_type, selectedEmployee.dni)})`
                    : "Seleccionar empleado activo..."}
                </span>
                <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              className="w-(--radix-popover-trigger-width) max-w-[calc(100vw-2rem)] overflow-hidden p-0"
              align="center"
              collisionPadding={12}
            >
              <Command>
                <CommandInput placeholder="Buscar por nombre o cédula..." />
                <CommandList className="max-h-60">
                  <CommandEmpty>
                    No se encontraron empleados activos.
                  </CommandEmpty>
                  <CommandGroup>
                    {activeEmployees.map((emp) => {
                      const empId = Number(emp.id);
                      const name = fullName(emp);
                      const doc = formatDocument(emp.dni_type, emp.dni);
                      const isSelected = selectedEmployeeId === empId;

                      return (
                        <CommandItem
                          key={empId}
                          value={`${name} ${doc}`}
                          onSelect={() => {
                            onSelectEmployee(empId);
                            onEmployeePickerOpenChange(false);
                          }}
                        >
                          <Check
                            className={cn(
                              "mr-2 size-4 shrink-0",
                              isSelected ? "opacity-100" : "opacity-0",
                            )}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm">{name}</p>
                            <p className="font-mono text-xs text-muted-foreground">
                              {doc}
                            </p>
                          </div>
                        </CommandItem>
                      );
                    })}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>

        {selectedEmployee && loadingSelectedLinks ? (
          <Skeleton className="h-14 w-full rounded-lg" />
        ) : selectedEmployee && selectedEmployeeActiveLink ? (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200/80 bg-emerald-50/50 px-3 py-2.5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <TagBadge tone="emerald">Ya tiene enlace vigente</TagBadge>
              </div>
              {selectedEmployeeActiveLink.expires_at && (
                <p className="text-xs text-muted-foreground tabular-nums">
                  Vence:{" "}
                  <FormattedInstant
                    value={selectedEmployeeActiveLink.expires_at}
                    format="dateTime"
                  />
                </p>
              )}
            </div>

            <div className="flex shrink-0 flex-col gap-1.5">
              {selectedEmployeeActiveLink.url_path && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 w-full justify-center gap-1.5 px-2.5 text-xs font-medium"
                  onClick={() =>
                    onOpenQr(selectedEmployeeActiveLink, selectedEmployee)
                  }
                >
                  <QrCode className="size-3.5" />
                  Ver QR
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={revokingLinkId === selectedEmployeeActiveLink.id}
                className="h-7 w-full justify-center gap-1.5 border-rose-500/30 bg-rose-500/5 px-2.5 text-xs font-medium text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:border-rose-400/30 dark:text-rose-400 dark:hover:text-rose-300"
                onClick={() =>
                  onRevoke(
                    Number(selectedEmployee.id),
                    selectedEmployeeActiveLink.id,
                  )
                }
              >
                {revokingLinkId === selectedEmployeeActiveLink.id ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Ban className="size-3.5" />
                )}
                Revocar
              </Button>
            </div>
          </div>
        ) : (
          <div>
            <PanelStaticLabel>Vigencia del enlace</PanelStaticLabel>
            <Select value={hours} onValueChange={onHoursChange}>
              <SelectTrigger className={cn(selectTriggerClass, "w-full")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {EXPIRATION_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>
    </PanelSection>
  );
}
