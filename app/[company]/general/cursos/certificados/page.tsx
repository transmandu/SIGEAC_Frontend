"use client";

import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Plus } from "lucide-react";

import { CoursesDataTable } from "@/app/[company]/general/cursos/_components/CoursesDataTable";
import { CoursesPageHeader } from "@/app/[company]/general/cursos/_components/CoursesPageHeader";
import { CoursesToolbar } from "@/app/[company]/general/cursos/_components/CoursesToolbar";
import { ContentLayout } from "@/components/layout/ContentLayout";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { useTourContext } from "@/components/tour/TourProvider";
import { getCertificadosSteps } from "@/components/tour/steps/general/cursos/certificados/certificados";
import { certificadosCrearSteps } from "@/components/tour/steps/general/cursos/certificados/certificados-crear";
import { useAuth } from "@/contexts/AuthContext";
import { useActionDialog } from "@/hooks/helpers/use-action-dialog";
import { useCanManageCourses } from "@/hooks/helpers/useCanManageCourses";
import { useGetSMSCertificates } from "@/hooks/sms/useGetCertificates";
import { fullName } from "@/lib/person-name";
import { useCompanyStore } from "@/stores/CompanyStore";
import { EmployeeCertificatesSubRow } from "./_components/EmployeeCertificatesSubRow";
import {
  UploadCertificateDialog,
  type CertificateUploadMode,
} from "./_components/UploadCertificateDialog";
import {
  columns,
  type CertificateColumn,
  type CertificateGroup,
} from "./columns";

const CertificatesPage = () => {
  const { selectedCompany } = useCompanyStore();
  const { user } = useAuth();
  const canManage = useCanManageCourses();

  const [quickSingleOpen, setQuickSingleOpen] =
    useActionDialog("cargar-certificado");
  const [quickBulkOpen, setQuickBulkOpen] = useActionDialog(
    "cargar-certificados-lote",
  );

  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [uploadMode, setUploadMode] = useState<CertificateUploadMode>("choose");
  const [bulkRunning, setBulkRunning] = useState(false);
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);

  const { registerTour, unregisterTour } = useTourContext();

  const isDialogOpen = uploadDialogOpen || quickSingleOpen || quickBulkOpen;
  const activeMode: CertificateUploadMode = quickBulkOpen
    ? "bulk"
    : quickSingleOpen
      ? "single"
      : uploadMode;

  const openChooseDialog = () => {
    setUploadMode("choose");
    setUploadDialogOpen(true);
  };

  const handleDialogOpenChange = useCallback(
    (next: boolean) => {
      if (!next && bulkRunning) return;
      if (!next) {
        setUploadDialogOpen(false);
        setQuickSingleOpen(false);
        setQuickBulkOpen(false);
        setUploadMode("choose");
      } else {
        setUploadDialogOpen(true);
      }
    },
    [bulkRunning, setQuickSingleOpen, setQuickBulkOpen],
  );

  const switchMode = (nextMode: CertificateUploadMode) => {
    setQuickSingleOpen(false);
    setQuickBulkOpen(false);
    setUploadDialogOpen(true);
    setUploadMode(nextMode);
  };

  const employeeDni = canManage
    ? undefined
    : user?.employee?.find(
        (emp: { company?: string; dni?: string }) =>
          emp.company?.toLowerCase() === selectedCompany?.slug?.toLowerCase(),
      )?.dni || user?.employee?.[0]?.dni;

  const {
    data: rawCertificates,
    isLoading,
    isError,
    refetch,
  } = useGetSMSCertificates(selectedCompany?.slug, employeeDni);

  const certificatesByEmployee = useMemo<CertificateGroup[]>(() => {
    const list: CertificateColumn[] = (rawCertificates ?? []).map(
      (cert: any) => ({
        ...cert,
        course: cert.course || { name: "Sin nombre" },
      }),
    );

    const groups = new Map<string, CertificateGroup>();

    for (const cert of list) {
      const dni = cert.employee?.dni;
      if (!dni || !cert.employee) continue;

      let group = groups.get(dni);
      if (!group) {
        group = {
          id: dni,
          employee: cert.employee,
          certificates: [],
          latestCompletionDate: "",
        };
        groups.set(dni, group);
      }

      group.certificates.push(cert);
      if (
        cert.completion_date &&
        cert.completion_date > group.latestCompletionDate
      ) {
        group.latestCompletionDate = cert.completion_date;
      }
    }

    return Array.from(groups.values())
      .map((group) => ({
        ...group,
        certificates: [...group.certificates].sort((a, b) =>
          (b.completion_date ?? "").localeCompare(a.completion_date ?? ""),
        ),
      }))
      .sort((a, b) =>
        fullName(a.employee).localeCompare(fullName(b.employee), "es"),
      );
  }, [rawCertificates]);

  const filteredGroups = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    if (!q) return certificatesByEmployee;

    return certificatesByEmployee.filter((group) => {
      const identity =
        `${fullName(group.employee)} ${group.employee.dni}`.toLowerCase();
      if (identity.includes(q)) return true;

      return group.certificates.some((cert) =>
        String(cert.course?.name ?? "")
          .toLowerCase()
          .includes(q),
      );
    });
  }, [certificatesByEmployee, deferredSearch]);

  const tourSteps = useMemo(
    () => getCertificadosSteps(certificatesByEmployee.length > 0),
    [certificatesByEmployee.length],
  );

  useEffect(() => {
    registerTour("certificados", "Certificados", tourSteps);
    return () => unregisterTour("certificados");
  }, [tourSteps, registerTour, unregisterTour]);

  useEffect(() => {
    if (isDialogOpen && activeMode === "single") {
      registerTour(
        "certificados-crear",
        "Certificados - Crear",
        certificadosCrearSteps,
      );
      return () => unregisterTour("certificados-crear");
    }
  }, [isDialogOpen, activeMode, registerTour, unregisterTour]);

  const initialLoading =
    !selectedCompany?.slug || (isLoading && !rawCertificates);

  return (
    <ContentLayout title="Certificados" loading={initialLoading}>
      <div className="flex flex-col gap-6">
        <div data-tour="cert-header">
          <CoursesPageHeader
            title="Certificados"
            description={
              canManage
                ? "Consulte, cargue y administre los certificados de capacitación del personal."
                : "Consulte y descargue sus certificados de capacitación registrados."
            }
          />
        </div>

        <div className="space-y-3">
          <CoursesToolbar
            search={{
              value: search,
              onChange: setSearch,
              placeholder: "Buscar por empleado, cédula o curso…",
            }}
            count={{
              value: rawCertificates ? filteredGroups.length : undefined,
              singular: "empleado",
              plural: "empleados",
            }}
          />

          <CoursesDataTable
            columns={columns}
            data={filteredGroups}
            loading={isLoading}
            isError={isError}
            errorMessage="No se pudieron cargar los certificados."
            onRetry={() => void refetch()}
            filtered={Boolean(deferredSearch.trim())}
            onClearExternalFilters={() => setSearch("")}
            emptyMessage={
              canManage
                ? "No hay certificados cargados en esta empresa."
                : "Aún no tiene certificados registrados."
            }
            getRowId={(row) => row.id}
            actions={
              canManage ? (
                <ActionTriggerButton type="button" onClick={openChooseDialog}>
                  <Plus className="size-4" />
                  Cargar certificado
                </ActionTriggerButton>
              ) : undefined
            }
            renderSubRow={(row) => (
              <EmployeeCertificatesSubRow
                group={row.original}
                companySlug={selectedCompany?.slug || ""}
              />
            )}
          />
        </div>
      </div>

      {canManage && (
        <UploadCertificateDialog
          open={isDialogOpen}
          mode={activeMode}
          bulkRunning={bulkRunning}
          onOpenChange={handleDialogOpenChange}
          onModeChange={switchMode}
          onBulkRunningChange={setBulkRunning}
        />
      )}
    </ContentLayout>
  );
};

export default CertificatesPage;
