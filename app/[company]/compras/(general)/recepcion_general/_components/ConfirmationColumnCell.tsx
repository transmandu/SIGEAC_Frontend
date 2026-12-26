"use client";

import { Building2, Handshake, User, UserCog, Warehouse } from "lucide-react";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import { formatInstant } from "@/lib/date";
import { fullName } from "@/lib/person-name";
import { type AppRow } from "@/lib/table";
import type { GeneralArticleIntake } from "@/types/purchase";
import { DeliveryNoteButton } from "./DeliveryNoteButton";

// Destino del intake, derivado de cuál referencia venga poblada (excluyentes
// entre sí): almacén para el flujo normal, o la entidad de una entrega directa.
const getDestination = (intake: GeneralArticleIntake) => {
  if (intake.warehouse) {
    return { label: intake.warehouse.name, type: "Almacén", Icon: Warehouse };
  }
  if (intake.department) {
    return {
      label: intake.department.name,
      type: "Departamento",
      Icon: Building2,
    };
  }
  if (intake.employee) {
    return {
      label: fullName(intake.employee),
      type: "Empleado",
      Icon: User,
    };
  }
  if (intake.authorized_employee) {
    return {
      label: intake.authorized_employee.full_name,
      type: "Solicitante externo",
      Icon: UserCog,
    };
  }
  if (intake.third_party) {
    return { label: intake.third_party.name, type: "Tercero", Icon: Handshake };
  }
  return null;
};

export const ConfirmationColumnCell = ({
  row,
}: {
  row: AppRow<GeneralArticleIntake>;
}) => {
  const timeZone = useCompanyTimezone();

  const {
    status,
    confirmed_by,
    confirmed_at,
    rejected_by,
    rejected_at,
    rejection_reason,
  } = row.original;

  if (status === "DELIVERED") {
    const destination = getDestination(row.original);

    return (
      <div className="flex flex-col items-center justify-center gap-1.5 w-full">
        <span className="text-xs text-slate-600 dark:text-slate-300 text-center leading-snug">
          Entrega directa
          <br />
          <span className="text-slate-500 dark:text-slate-400">
            {destination?.label ?? "Sin paso por almacén"}
          </span>
        </span>
        <DeliveryNoteButton intake={row.original} />
      </div>
    );
  }

  if (status === "PENDING") {
    return (
      <div className="flex justify-center w-full">
        <span className="text-muted-foreground/60 text-xs">—</span>
      </div>
    );
  }

  if (status === "REJECTED") {
    return (
      <div className="flex justify-center w-full">
        <span className="text-xs text-slate-600 dark:text-slate-300 text-center leading-snug">
          Rechazado por:
          <br />
          <span className=" font-medium">{rejected_by}</span>
          {rejected_at && (
            <>
              <br />
              El {formatInstant(rejected_at, timeZone, "dateTime")}
            </>
          )}
          {rejection_reason && (
            <>
              <br />
              <span className="italic text-red-700 dark:text-red-300">
                “{rejection_reason}”
              </span>
            </>
          )}
        </span>
      </div>
    );
  }

  return (
    <div className="flex justify-center w-full">
      <span className="text-xs text-slate-600 dark:text-slate-300 text-center leading-snug">
        Confirmado por:
        <br />
        <span className=" font-medium">{confirmed_by}</span>
        {confirmed_at && (
          <>
            <br />
            El {formatInstant(confirmed_at, timeZone, "dateTime")}
          </>
        )}
      </span>
    </div>
  );
};
