"use client";

import { useDeferredValue, useMemo, useState } from "react";
import {
  ArrowLeft,
  Ban,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Clock,
  Inbox,
  Link2,
  Loader2,
  QrCode,
  Search,
  ShieldCheck,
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
import {
  PanelSection,
  PanelStaticLabel,
} from "@/components/forms/PanelSection";
import { ShareLinkResult } from "@/components/library/ShareLinkResult";
import { DialogButton } from "@/components/misc/DialogButton";
import { EmptyState } from "@/components/misc/EmptyState";
import FormattedInstant from "@/components/misc/FormattedInstant";
import {
  SegmentedTabs,
  SegmentedTabsList,
  SegmentedTabsTrigger,
} from "@/components/misc/SegmentedTabs";
import { TagBadge, type TagTone } from "@/components/misc/TagBadge";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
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

const EXPIRATION_OPTIONS = [
  { value: "24", label: "24 horas" },
  { value: "48", label: "48 horas (recomendado)" },
  { value: "72", label: "72 horas" },
  { value: "168", label: "7 días" },
];

const STATUS_META: Record<
  EmployeeUpdateLinkStatus,
  { label: string; tone: TagTone }
> = {
  ACTIVE: { label: "Vigente", tone: "emerald" },
  USED: { label: "Utilizado", tone: "blue" },
  EXPIRED: { label: "Expirado", tone: "amber" },
  REVOKED: { label: "Revocado", tone: "rose" },
};

type StatusFilter = "ALL" | EmployeeUpdateLinkStatus;

interface SelectedQrView {
  id: number;
  employee_id: number;
  employee_name: string;
  employee_document: string;
  url_path: string;
  expires_at: string | null;
}

interface Props {
  company: string;
  activeEmployees: Employee[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const formatDocument = (dniType?: string | null, dni?: string | null) =>
  `${dniType ? `${dniType}-` : ""}${dni ?? ""}`.toUpperCase();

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
          <PanelSection
            icon={QrCode}
            title="Enlace listo para compartir"
            hint={`${selectedQr.employee_name}${selectedQr.employee_document ? ` · ${selectedQr.employee_document}` : ""}`}
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 gap-1.5 px-2.5 text-xs"
                onClick={() => setSelectedQr(null)}
              >
                <ArrowLeft className="size-3.5" />
                Volver
              </Button>
            }
          >
            <div className="space-y-4">
              <ShareLinkResult
                url={shareUrl}
                title={`Actualizar datos - ${selectedQr.employee_name}`}
                message="Hola, le comparto su enlace personal para actualizar sus datos básicos en SIGEAC:"
                subject={`SIGEAC · Actualización de datos básicos (${selectedQr.employee_name})`}
                copied={copied}
                onCopy={handleCopy}
              />

              {selectedQr.expires_at && (
                <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
                  <Clock className="size-3.5 shrink-0" />
                  <span>
                    Vence el{" "}
                    <FormattedInstant
                      value={selectedQr.expires_at}
                      format="dateTime"
                    />
                    {selectedQr.employee_document
                      ? ` · Cédula requerida (${selectedQr.employee_document}).`
                      : "."}
                  </span>
                </p>
              )}
            </div>
          </PanelSection>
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
                    {items.map((item) => {
                      const metaBadge = STATUS_META[item.status];
                      const empDoc = item.employee
                        ? formatDocument(
                            item.employee.dni_type,
                            item.employee.dni,
                          )
                        : null;

                      return (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-3 px-4 py-3"
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <span className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                                {item.employee?.full_name ?? "Empleado"}
                              </span>
                              {empDoc && (
                                <span className="font-mono text-xs text-muted-foreground">
                                  {empDoc}
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <TagBadge tone={metaBadge.tone}>
                                {metaBadge.label}
                              </TagBadge>
                              <span className="text-xs text-muted-foreground">
                                Por @{item.created_by}
                              </span>
                            </div>

                            <p className="text-xs text-muted-foreground tabular-nums">
                              Creado:{" "}
                              <FormattedInstant
                                value={item.created_at}
                                format="dateTime"
                              />{" "}
                              · Vence:{" "}
                              <FormattedInstant
                                value={item.expires_at}
                                format="dateTime"
                              />
                              {item.used_at && (
                                <>
                                  {" "}
                                  · Usado:{" "}
                                  <FormattedInstant
                                    value={item.used_at}
                                    format="dateTime"
                                  />
                                </>
                              )}
                            </p>
                          </div>

                          {item.status === "ACTIVE" && (
                            <div className="flex shrink-0 flex-col gap-1.5">
                              {item.url_path && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="h-7 w-full justify-center gap-1.5 px-2.5 text-xs font-medium"
                                  onClick={() => handleOpenQrFromRecord(item)}
                                >
                                  <QrCode className="size-3.5" />
                                  Ver QR
                                </Button>
                              )}
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={
                                  revokeLink.isPending &&
                                  revokeLink.variables?.linkId === item.id
                                }
                                className="h-7 w-full justify-center gap-1.5 border-rose-500/30 bg-rose-500/5 px-2.5 text-xs font-medium text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:border-rose-400/30 dark:text-rose-400 dark:hover:text-rose-300"
                                onClick={() =>
                                  handleRevoke(item.employee_id, item.id)
                                }
                              >
                                {revokeLink.isPending &&
                                revokeLink.variables?.linkId === item.id ? (
                                  <Loader2 className="size-3.5 animate-spin" />
                                ) : (
                                  <Ban className="size-3.5" />
                                )}
                                Revocar
                              </Button>
                            </div>
                          )}
                        </li>
                      );
                    })}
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
                onOpenChange={setEmployeePickerOpen}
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
                                setSelectedEmployeeId(empId);
                                setEmployeePickerOpen(false);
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
                        handleOpenQrFromRecord(
                          selectedEmployeeActiveLink,
                          selectedEmployee,
                        )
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
                    disabled={
                      revokeLink.isPending &&
                      revokeLink.variables?.linkId ===
                        selectedEmployeeActiveLink.id
                    }
                    className="h-7 w-full justify-center gap-1.5 border-rose-500/30 bg-rose-500/5 px-2.5 text-xs font-medium text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:border-rose-400/30 dark:text-rose-400 dark:hover:text-rose-300"
                    onClick={() =>
                      handleRevoke(
                        Number(selectedEmployee.id),
                        selectedEmployeeActiveLink.id,
                      )
                    }
                  >
                    {revokeLink.isPending &&
                    revokeLink.variables?.linkId ===
                      selectedEmployeeActiveLink.id ? (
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
                <Select value={hours} onValueChange={setHours}>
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
              busy={
                revokeLink.isPending &&
                revokeLink.variables?.linkId === selectedQr.id
              }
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
