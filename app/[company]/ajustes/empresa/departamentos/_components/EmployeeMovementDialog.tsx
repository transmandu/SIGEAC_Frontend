"use client";

import { useMemo, useState } from "react";
import { ArrowRightLeft, Briefcase, Loader2 } from "lucide-react";

import {
  useChangeEmployeeAssignment,
  useTerminateEmployee,
} from "@/actions/ajustes/empleados/actions";
import {
  hintClass,
  selectTriggerClass,
  textareaClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { OptionCombobox } from "@/components/forms/general/OptionCombobox";
import { PanelSection, PanelStaticLabel } from "@/components/forms/PanelSection";
import { DateField } from "@/components/misc/DateField";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useGetJobTitles } from "@/hooks/ajustes/cargo/useGetJobTitles";
import { useGetLocationsByCompany } from "@/hooks/sistema/useGetLocationsByCompany";
import {
  CHANGE_TYPE_META,
  END_TYPE_META,
  END_TYPES_REQUIRING_REASON,
  REASON_MAX,
  SELECTABLE_CHANGE_TYPES,
  SELECTABLE_END_TYPES,
} from "@/lib/employee-lifecycle";
import { locationLabel } from "@/lib/locations";
import { useCompanyStore } from "@/stores/CompanyStore";
import type { AssignmentChangeType, Department, EmploymentEndType } from "@/types";
import { DialogShell } from "./DialogShell";

const KEEP = "keep";

export interface MovementEmployee {
  id: number;
  name: string;
  departmentId: number;
  jobTitleId: number | null;
  locationId: number | null;
}

interface Props {
  employee: MovementEmployee | null;
  departments: Department[];
  onClose: () => void;
}

type MovementAction = "change_assignment" | "terminate";

const ACTION_LABELS: Record<MovementAction, string> = {
  change_assignment: "Cambiar asignación (departamento, cargo o sede)",
  terminate: "Dar de baja de la empresa",
};

export function EmployeeMovementDialog({ employee, departments, onClose }: Props) {
  if (!employee) return null;

  return (
    <MovementForm
      key={employee.id}
      employee={employee}
      departments={departments}
      onClose={onClose}
    />
  );
}

function MovementForm({
  employee,
  departments,
  onClose,
}: {
  employee: MovementEmployee;
  departments: Department[];
  onClose: () => void;
}) {
  const { selectedCompany } = useCompanyStore();
  const { data: jobTitles, isLoading: loadingTitles } = useGetJobTitles(selectedCompany?.slug);
  const { data: locations, isLoading: loadingLocations } = useGetLocationsByCompany(
    selectedCompany?.slug,
  );
  const changeAssignment = useChangeEmployeeAssignment();
  const terminateEmployee = useTerminateEmployee();

  const [action, setAction] = useState<MovementAction>("change_assignment");
  const [changeType, setChangeType] = useState<AssignmentChangeType>("LATERAL_MOVE");
  const [endType, setEndType] = useState<EmploymentEndType>("RESIGNATION");
  const [departmentId, setDepartmentId] = useState(KEEP);
  const [locationId, setLocationId] = useState(KEEP);
  const [jobTitleId, setJobTitleId] = useState(KEEP);
  const [effectiveDate, setEffectiveDate] = useState("");
  const [reason, setReason] = useState("");

  const departmentOptions = useMemo(
    () => [
      { id: KEEP, label: "Mantener el actual" },
      ...departments
        .filter((d) => d.is_active && d.id !== employee.departmentId)
        .map((d) => ({ id: String(d.id), label: d.full_name })),
    ],
    [departments, employee.departmentId],
  );
  const locationOptions = useMemo(
    () => [
      { id: KEEP, label: "Mantener la actual" },
      ...(locations ?? [])
        .filter((l) => l.id !== employee.locationId)
        .map((location) => ({
          id: String(location.id),
          label: locationLabel(location),
        })),
    ],
    [locations, employee.locationId],
  );
  const jobTitleOptions = useMemo(
    () => [
      { id: KEEP, label: "Mantener el actual" },
      ...(jobTitles ?? [])
        .filter((t) => t.id !== employee.jobTitleId)
        .map((title) => ({
          id: String(title.id),
          label: title.name,
        })),
    ],
    [jobTitles, employee.jobTitleId],
  );

  const isPending = changeAssignment.isPending || terminateEmployee.isPending;
  const hasAssignmentChange =
    departmentId !== KEEP || locationId !== KEEP || jobTitleId !== KEEP;
  const needsReason =
    action === "terminate"
      ? END_TYPES_REQUIRING_REASON.includes(endType)
      : changeType === "OTHER";

  const canSubmit =
    !isPending &&
    (!needsReason || reason.trim() !== "") &&
    (action === "terminate" || hasAssignmentChange);

  const submit = async () => {
    if (!selectedCompany?.slug || !canSubmit) return;

    try {
      if (action === "terminate") {
        await terminateEmployee.mutateAsync({
          company: selectedCompany.slug,
          id: employee.id,
          end_type: endType,
          end_reason: reason.trim() || undefined,
          end_date: effectiveDate || undefined,
        });
      } else {
        await changeAssignment.mutateAsync({
          company: selectedCompany.slug,
          id: employee.id,
          department_id: departmentId === KEEP ? undefined : Number(departmentId),
          location_id: locationId === KEEP ? undefined : Number(locationId),
          job_title_id: jobTitleId === KEEP ? undefined : Number(jobTitleId),
          change_type: changeType,
          reason: reason.trim() || undefined,
          effective_date: effectiveDate || undefined,
        });
      }
    } catch {
      return;
    }

    onClose();
  };

  return (
    <DialogShell
      open
      onOpenChange={(open) => !open && !isPending && onClose()}
      icon={ArrowRightLeft}
      title="Movimiento de personal"
      eyebrow={employee.name}
      description="Se registra en el historial laboral del empleado y en este departamento."
      footer={
        <>
          <Button type="button" variant="outline" disabled={isPending} onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="button"
            variant={action === "terminate" ? "destructive" : "default"}
            className="min-w-35"
            disabled={!canSubmit}
            onClick={submit}
          >
            {isPending ? <Loader2 className="size-4 animate-spin" /> : "Registrar"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <PanelSection
          icon={ArrowRightLeft}
          title="Movimiento"
          hint="Qué cambio laboral se registra para este empleado."
        >
          <div className="space-y-4">
            <div>
              <PanelStaticLabel>Acción</PanelStaticLabel>
              <Select
                value={action}
                onValueChange={(value) => setAction(value as MovementAction)}
              >
                <SelectTrigger className={selectTriggerClass}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(ACTION_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {action === "change_assignment" ? (
              <div>
                <PanelStaticLabel>Tipo de cambio</PanelStaticLabel>
                <Select
                  value={changeType}
                  onValueChange={(value) => setChangeType(value as AssignmentChangeType)}
                >
                  <SelectTrigger className={selectTriggerClass}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SELECTABLE_CHANGE_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {CHANGE_TYPE_META[type].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div>
                <PanelStaticLabel>Tipo de egreso</PanelStaticLabel>
                <Select
                  value={endType}
                  onValueChange={(value) => setEndType(value as EmploymentEndType)}
                >
                  <SelectTrigger className={selectTriggerClass}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SELECTABLE_END_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {END_TYPE_META[type].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </PanelSection>

        {action === "change_assignment" && (
          <PanelSection
            icon={Briefcase}
            title="Nueva asignación"
            hint="Cambie al menos un dato: departamento, sede o cargo."
          >
            <div className="space-y-4">
              <div>
                <PanelStaticLabel>Departamento</PanelStaticLabel>
                <OptionCombobox
                  value={departmentId}
                  onChange={setDepartmentId}
                  options={departmentOptions}
                  searchPlaceholder="Buscar departamento..."
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <PanelStaticLabel>Sede</PanelStaticLabel>
                  <OptionCombobox
                    value={locationId}
                    onChange={setLocationId}
                    options={locationOptions}
                    loading={loadingLocations}
                    searchPlaceholder="Buscar sede..."
                  />
                </div>

                <div>
                  <PanelStaticLabel>Cargo</PanelStaticLabel>
                  <OptionCombobox
                    value={jobTitleId}
                    onChange={setJobTitleId}
                    options={jobTitleOptions}
                    loading={loadingTitles}
                    searchPlaceholder="Buscar cargo..."
                  />
                </div>
              </div>
            </div>
          </PanelSection>
        )}

        <PanelSection icon={ArrowRightLeft} title="Registro" hint="Cuándo ocurrió y por qué.">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <PanelStaticLabel>Fecha efectiva (opcional)</PanelStaticLabel>
              <DateField
                value={effectiveDate}
                onChange={setEffectiveDate}
                clearable
              />
              <p className={hintClass}>Sin fecha se registra con el día de hoy.</p>
            </div>

            <div>
              <PanelStaticLabel>
                {needsReason ? "Motivo" : "Motivo (opcional)"}
              </PanelStaticLabel>
              <Textarea
                id="movement-reason"
                className={textareaClass}
                rows={3}
                maxLength={REASON_MAX}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
            </div>
          </div>
        </PanelSection>
      </div>
    </DialogShell>
  );
}
