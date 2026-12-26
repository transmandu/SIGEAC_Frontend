"use client";

import { useDeferredValue, useMemo, useState } from "react";
import {
  Ban,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Link2,
  QrCode,
  Search,
} from "lucide-react";
import { toast } from "sonner";

import {
  FormDialogContent,
  FormDialogFooter,
} from "@/components/dialogs/shared/FormDialogContent";
import {
  fieldClass,
  selectTriggerClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { PanelSection } from "@/components/forms/PanelSection";
import { DialogButton } from "@/components/misc/DialogButton";
import { EmptyState } from "@/components/misc/EmptyState";
import {
  SegmentedTabs,
  SegmentedTabsList,
  SegmentedTabsTrigger,
} from "@/components/misc/SegmentedTabs";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useCreateEmployeeUpdateLink,
  useGetAllEmployeeUpdateLinks,
  useGetEmployeeUpdateLinks,
  useRevokeEmployeeUpdateLink,
  type EmployeeUpdateLinkRecord,
  type EmployeeUpdateLinkStatus,
} from "@/hooks/recursos_humanos/useEmployeeUpdateLinks";
import { fullName } from "@/lib/person-name";
import { cn } from "@/lib/utils";
import type { Employee } from "@/types";

import { GenerateUpdateLinkSection } from "./GenerateUpdateLinkSection";
import {
  formatDocument,
  UpdateLinkHistoryRow,
} from "./UpdateLinkHistoryRow";
import {
  UpdateLinkQrView,
  type SelectedQrView,
} from "./UpdateLinkQrView";

type StatusFilter = "ALL" | EmployeeUpdateLinkStatus;

interface Props {
  company: string;
  activeEmployees: Employee[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function EmployeeUpdateLinksPanelBody({
  company,
  activeEmployees,
  onClose,
}: {
  company: string;
  activeEmployees: Employee[];
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"list" | "generate">("list");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [page, setPage] = useState(1);

  const [selectedQr, setSelectedQr] = useState<SelectedQrView | null>(null);
  const [copied, setCopied] = useState(false);

  // Estado del tab "Generar enlace"
  const [employeePickerOpen, setEmployeePickerOpen] = useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<number | null>(
    null,
  );
  const [hours, setHours] = useState("48");

  const createLink = useCreateEmployeeUpdateLink();
  const revokeLink = useRevokeEmployeeUpdateLink();

  const listParams = useMemo(
    () => ({
      status: statusFilter === "ALL" ? undefined : statusFilter,
      search: deferredSearch.trim() || undefined,
      page,
      per_page: 12,
    }),
    [statusFilter, deferredSearch, page],
  );

  const {
    data: response,
    isLoading: loadingList,
    isError: errorList,
    refetch: refetchList,
  } = useGetAllEmployeeUpdateLinks(company, listParams, true);

  const selectedEmployee = useMemo(
    () =>
      activeEmployees.find((emp) => Number(emp.id) === selectedEmployeeId) ??
      null,
    [activeEmployees, selectedEmployeeId],
  );

  const { data: selectedEmployeeLinks, isLoading: loadingSelectedLinks } =
    useGetEmployeeUpdateLinks(
      company,
      selectedEmployeeId ?? undefined,
      tab === "generate" && Boolean(selectedEmployeeId),
    );

  const selectedEmployeeActiveLink =
    selectedEmployeeLinks?.find((item) => item.status === "ACTIVE") ?? null;

  const shareUrl =
    selectedQr && typeof window !== "undefined"
      ? `${window.location.origin}${selectedQr.url_path}`
      : "";

  const counts = response?.counts;
  const items = response?.data ?? [];
  const meta = response?.meta;

  const revokingLinkId = revokeLink.isPending
    ? (revokeLink.variables?.linkId ?? null)
    : null;

  const handleOpenQrFromRecord = (
    item: EmployeeUpdateLinkRecord,
    fallbackEmployee?: Employee | null,
  ) => {
    if (!item.url_path) return;
    const empName =
      item.employee?.full_name ||
      (fallbackEmployee ? fullName(fallbackEmployee) : "Empleado");
    const empDoc = item.employee
      ? formatDocument(item.employee.dni_type, item.employee.dni)
      : fallbackEmployee
        ? formatDocument(fallbackEmployee.dni_type, fallbackEmployee.dni)
        : "";

    setSelectedQr({
      id: item.id,
      employee_id: item.employee_id,
      employee_name: empName,
      employee_document: empDoc,
      url_path: item.url_path,
      expires_at: item.expires_at,
    });
    setCopied(false);
    setTab("list");
  };

  const handleGenerate = async () => {
    if (!selectedEmployee) return;

    const result = await createLink.mutateAsync({
      company,
      employeeId: Number(selectedEmployee.id),
      expiresInHours: Number(hours),
    });

    setSelectedQr({
      id: result.link.id,
      employee_id: Number(selectedEmployee.id),
      employee_name: fullName(selectedEmployee),
      employee_document: formatDocument(
        selectedEmployee.dni_type,
        selectedEmployee.dni,
      ),
      url_path: result.url_path,
      expires_at: result.link.expires_at,
    });
    setCopied(false);
    setSelectedEmployeeId(null);
    setTab("list");
  };

  const handleRevoke = (employeeId: number, linkId: number) => {
    revokeLink.mutate(
      { company, employeeId, linkId },
      {
        onSuccess: () => {
          setSelectedQr((prev) => (prev?.id === linkId ? null : prev));
        },
      },
    );
  };

  const handleCopy = async (urlToCopy: string) => {
    if (!urlToCopy) return;
    try {
      await navigator.clipboard.writeText(urlToCopy);
      setCopied(true);
      toast.success("Enlace copiado al portapapeles.");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error("No se pudo copiar el enlace.");
    }
  };

  return (
    <div className="space-y-4">
      <SegmentedTabs
        value={tab}
        onValueChange={(v) => {
          const next = v as "list" | "generate";
          setTab(next);
          if (next === "generate") {
            setSelectedQr(null);
          }
        }}
      >
        <SegmentedTabsList>
          <SegmentedTabsTrigger
            value="list"
            onClick={() => {
              if (tab === "list" && selectedQr) {
                setSelectedQr(null);
              }
            }}
          >
            Enlaces{counts ? ` (${counts.all})` : ""}
          </SegmentedTabsTrigger>
          <SegmentedTabsTrigger value="generate">
            Generar enlace
          </SegmentedTabsTrigger>
        </SegmentedTabsList>
      </SegmentedTabs>

      {tab === "list" ? (
        selectedQr ? (
          <UpdateLinkQrView
            selectedQr={selectedQr}
            shareUrl={shareUrl}
            copied={copied}
            onBack={() => setSelectedQr(null)}
            onCopy={handleCopy}
          />
        ) : (
          <div className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 z-10 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Buscar por empleado, cédula o usuario..."
                  className={cn(
                    fieldClass,
                    "h-9 pl-8 text-xs max-sm:h-10 max-sm:text-base",
                  )}
                />
              </div>

              <Select
                value={statusFilter}
                onValueChange={(value) => {
                  setStatusFilter(value as StatusFilter);
                  setPage(1);
                }}
              >
                <SelectTrigger
                  className={cn(
                    selectTriggerClass,
                    "h-9 w-full text-xs sm:w-44 max-sm:h-10 max-sm:text-base",
                  )}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">
                    Todos{counts ? ` (${counts.all})` : ""}
                  </SelectItem>
                  <SelectItem value="ACTIVE">
                    Vigentes{counts ? ` (${counts.active})` : ""}
                  </SelectItem>
                  <SelectItem value="USED">
                    Utilizados{counts ? ` (${counts.used})` : ""}
                  </SelectItem>
                  <SelectItem value="EXPIRED">
                    Expirados{counts ? ` (${counts.expired})` : ""}
                  </SelectItem>
                  <SelectItem value="REVOKED">
                    Revocados{counts ? ` (${counts.revoked})` : ""}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <PanelSection
              icon={Link2}
              title="Historial de enlaces"
              hint="Consulte el estado de todos los enlaces o vuelva a compartir los que siguen vigentes."
              flush
            >
              {loadingList ? (
                <div className="space-y-2 p-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-14 w-full rounded-lg" />
                  ))}
                </div>
              ) : errorList ? (
                <div className="p-4">
                  <EmptyState
                    tone="error"
                    icon={Link2}
                    title="No se pudieron cargar los enlaces"
                    action={
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 gap-2"
                        onClick={() => refetchList()}
                      >
                        Reintentar
                      </Button>
                    }
                  />
                </div>
              ) : items.length === 0 ? (
                <div className="p-4">
                  <EmptyState
                    icon={Inbox}
                    title="Sin enlaces para mostrar"
                    description={
                      deferredSearch.trim() || statusFilter !== "ALL"
                        ? "No hay enlaces que coincidan con el filtro aplicado."
                        : "Aún no se han generado enlaces de actualización en esta empresa."
                    }
                  />
                </div>
              ) : (
                <>
                  <ul className="max-h-96 divide-y divide-border/60 overflow-y-auto">
                    {items.map((item) => (
                      <UpdateLinkHistoryRow
                        key={item.id}
                        item={item}
                        isRevoking={revokingLinkId === item.id}
                        onOpenQr={handleOpenQrFromRecord}
                        onRevoke={handleRevoke}
                      />
                    ))}
                  </ul>

                  {meta && meta.last_page > 1 && (
                    <div className="flex items-center justify-between border-t border-border/60 px-4 py-2.5 text-xs text-muted-foreground">
                      <span className="tabular-nums">
                        Página {meta.current_page} de {meta.last_page}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 px-2 text-xs"
                          disabled={meta.current_page <= 1}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                        >
                          <ChevronLeft className="mr-1 size-3.5" />
                          Anterior
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 px-2 text-xs"
                          disabled={meta.current_page >= meta.last_page}
                          onClick={() =>
                            setPage((p) => Math.min(meta.last_page, p + 1))
                          }
                        >
                          Siguiente
                          <ChevronRight className="ml-1 size-3.5" />
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </PanelSection>
          </div>
        )
      ) : (
        <GenerateUpdateLinkSection
          activeEmployees={activeEmployees}
          employeePickerOpen={employeePickerOpen}
          onEmployeePickerOpenChange={setEmployeePickerOpen}
          selectedEmployeeId={selectedEmployeeId}
          selectedEmployee={selectedEmployee}
          onSelectEmployee={setSelectedEmployeeId}
          loadingSelectedLinks={loadingSelectedLinks}
          selectedEmployeeActiveLink={selectedEmployeeActiveLink}
          hours={hours}
          onHoursChange={setHours}
          revokingLinkId={revokingLinkId}
          onOpenQr={handleOpenQrFromRecord}
          onRevoke={handleRevoke}
        />
      )}

      {((tab === "list" && Boolean(selectedQr)) ||
        (tab === "generate" &&
          Boolean(selectedEmployee) &&
          !loadingSelectedLinks &&
          !selectedEmployeeActiveLink)) && (
        <FormDialogFooter className="-mx-4 -mb-5 mt-4 sm:-mx-6">
          <DialogButton tone="secondary" onClick={onClose}>
            Cerrar
          </DialogButton>

          {tab === "list" && selectedQr && (
            <DialogButton
              tone="danger"
              icon={<Ban />}
              busy={revokingLinkId === selectedQr.id}
              onClick={() =>
                handleRevoke(selectedQr.employee_id, selectedQr.id)
              }
            >
              Revocar enlace
            </DialogButton>
          )}

          {tab === "generate" &&
            selectedEmployee &&
            !loadingSelectedLinks &&
            !selectedEmployeeActiveLink && (
              <DialogButton
                tone="primary"
                icon={<QrCode />}
                busy={createLink.isPending}
                onClick={handleGenerate}
              >
                Generar enlace y QR
              </DialogButton>
            )}
        </FormDialogFooter>
      )}
    </div>
  );
}

export function EmployeeUpdateLinksPanelDialog({
  company,
  activeEmployees,
  open,
  onOpenChange,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <FormDialogContent
        icon={Link2}
        title="Enlaces de actualización"
        description="Consulte todos los enlaces generados o genere uno nuevo para un empleado activo."
        className="sm:max-w-2xl"
        lockOutside={false}
      >
        <EmployeeUpdateLinksPanelBody
          company={company}
          activeEmployees={activeEmployees}
          onClose={() => onOpenChange(false)}
        />
      </FormDialogContent>
    </Dialog>
  );
}
