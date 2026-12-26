"use client";

import { useDeferredValue, useMemo, useState } from "react";

import { useGetSMSTrainingExpiring } from "@/hooks/sms/useGetSMSTrainingExpiring";
import { fullName } from "@/lib/person-name";
import { useCompanyStore } from "@/stores/CompanyStore";
import { CoursesDataTable } from "./CoursesDataTable";
import { CoursesToolbar } from "./CoursesToolbar";
import { columns } from "./por-expirar-columns";

/**
 * Pestaña «Por expirar» del bloque de Cursos.
 * Muestra el mismo universo que dispara las alertas de vencimiento de
 * capacitación.
 */
export function PorExpirarTab() {
  const { selectedCompany } = useCompanyStore();
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);

  const {
    data: expiring,
    isLoading,
    isError,
    refetch,
  } = useGetSMSTrainingExpiring(selectedCompany?.slug);

  const filteredExpiring = useMemo(() => {
    const list = expiring ?? [];
    const q = deferredSearch.trim().toLowerCase();
    if (!q) return list;

    return list.filter(
      (item) =>
        fullName(item.employee).toLowerCase().includes(q) ||
        item.employee_dni?.toLowerCase().includes(q) ||
        item.course?.name?.toLowerCase().includes(q),
    );
  }, [expiring, deferredSearch]);

  return (
    <div className="space-y-3">
      <CoursesToolbar
        search={{
          value: search,
          onChange: setSearch,
          placeholder: "Buscar por empleado, cédula o curso…",
        }}
        count={{
          value: expiring ? filteredExpiring.length : undefined,
          singular: "registro",
          plural: "registros",
        }}
      />

      <CoursesDataTable
        columns={columns}
        data={filteredExpiring}
        getRowId={(row) =>
          `${row.employee_dni}-${row.course?.id ?? "none"}-${row.expiration ?? ""}`
        }
        loading={isLoading}
        isError={isError}
        errorMessage="No se pudieron cargar las capacitaciones por expirar."
        onRetry={() => void refetch()}
        filtered={Boolean(deferredSearch.trim())}
        onClearExternalFilters={() => setSearch("")}
        emptyMessage="No hay capacitaciones próximas a vencer."
        initialSorting={[{ id: "days_left", desc: false }]}
      />
    </div>
  );
}
