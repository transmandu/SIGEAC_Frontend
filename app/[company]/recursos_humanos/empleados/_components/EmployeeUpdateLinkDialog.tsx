"use client";

import { useState } from "react";
import {
  ArrowLeft,
  Ban,
  Clock,
  Inbox,
  Link2,
  Loader2,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";

import {
  FormDialogContent,
  FormDialogFooter,
} from "@/components/dialogs/shared/FormDialogContent";
import { selectTriggerClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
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
import { Dialog } from "@/components/ui/dialog";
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

interface ActiveLinkView {
  id: number;
  url_path: string;
  expires_at: string | null;
}

interface Props {
  employee: Employee;
  company: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function EmployeeUpdateLinkBody({
  employee,
  company,
  onClose,
}: {
  employee: Employee;
  company: string;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"generate" | "history">("generate");
  const [hours, setHours] = useState("48");
  const [activeLink, setActiveLink] = useState<ActiveLinkView | null>(null);
  const [copied, setCopied] = useState(false);

  const createLink = useCreateEmployeeUpdateLink();
  const revokeLink = useRevokeEmployeeUpdateLink();
  const {
    data: links,
    isLoading: loadingLinks,
    isError: errorLinks,
    refetch: refetchLinks,
  } = useGetEmployeeUpdateLinks(company, Number(employee.id), true);

  const currentActiveLink =
    links?.find((item) => item.status === "ACTIVE") ?? null;

  const shareUrl =
    activeLink && typeof window !== "undefined"
      ? `${window.location.origin}${activeLink.url_path}`
      : "";

  const employeeDisplayName = fullName(employee);

  const handleGenerate = async () => {
    const result = await createLink.mutateAsync({
      company,
      employeeId: Number(employee.id),
      expiresInHours: Number(hours),
    });
    setActiveLink({
      id: result.link.id,
      url_path: result.url_path,
      expires_at: result.link.expires_at,
    });
    setCopied(false);
    setTab("history");
  };

  const handleViewLink = (item: EmployeeUpdateLinkRecord) => {
    if (!item.url_path) return;
    setActiveLink({
      id: item.id,
      url_path: item.url_path,
      expires_at: item.expires_at,
    });
    setCopied(false);
    setTab("history");
  };

  const handleRevoke = (linkId: number) => {
    revokeLink.mutate(
      {
        company,
        employeeId: Number(employee.id),
        linkId,
      },
      {
        onSuccess: () => {
          setActiveLink((prev) => (prev?.id === linkId ? null : prev));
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
          const nextTab = v as "generate" | "history";
          setTab(nextTab);
          if (nextTab === "generate") {
            setActiveLink(null);
          }
        }}
      >
        <SegmentedTabsList>
          <SegmentedTabsTrigger value="generate">
            Generar enlace
          </SegmentedTabsTrigger>
          <SegmentedTabsTrigger
            value="history"
            onClick={() => {
              if (tab === "history" && activeLink) {
                setActiveLink(null);
              }
            }}
          >
            Enlaces generados
          </SegmentedTabsTrigger>
        </SegmentedTabsList>
      </SegmentedTabs>

      {tab === "generate" ? (
        loadingLinks ? (
          <div className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700/60">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : currentActiveLink ? (
          <PanelSection
            icon={ShieldCheck}
            title="Ya existe un enlace vigente"
            hint="Solo puede haber un enlace activo por empleado a la vez. Revóquelo si desea generar uno nuevo."
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200/80 bg-emerald-50/50 px-3 py-2.5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <TagBadge tone="emerald">Vigente</TagBadge>
                    <span className="text-xs text-muted-foreground">
                      Por @{currentActiveLink.created_by}
                    </span>
                  </div>
                  {currentActiveLink.expires_at && (
                    <p className="text-xs text-muted-foreground tabular-nums">
                      Vence:{" "}
                      <FormattedInstant
                        value={currentActiveLink.expires_at}
                        format="dateTime"
                      />
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 flex-col gap-1.5">
                  {currentActiveLink.url_path && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 w-full justify-center gap-1.5 px-2.5 text-xs font-medium"
                      onClick={() => handleViewLink(currentActiveLink)}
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
                      revokeLink.variables?.linkId === currentActiveLink.id
                    }
                    className="h-7 w-full justify-center gap-1.5 border-rose-500/30 bg-rose-500/5 px-2.5 text-xs font-medium text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:border-rose-400/30 dark:text-rose-400 dark:hover:text-rose-300"
                    onClick={() => handleRevoke(currentActiveLink.id)}
                  >
                    {revokeLink.isPending &&
                    revokeLink.variables?.linkId === currentActiveLink.id ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Ban className="size-3.5" />
                    )}
                    Revocar
                  </Button>
                </div>
              </div>
            </div>
          </PanelSection>
        ) : (
          <PanelSection
            icon={ShieldCheck}
            title="Configuración del enlace"
            hint="Genere un enlace temporal de un solo uso con verificación de cédula."
          >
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
          </PanelSection>
        )
      ) : activeLink ? (
        <PanelSection
          icon={QrCode}
          title="Enlace listo para compartir"
          hint="Enlace de un solo uso con verificación de cédula."
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 gap-1.5 px-2.5 text-xs"
              onClick={() => setActiveLink(null)}
            >
              <ArrowLeft className="size-3.5" />
              Volver
            </Button>
          }
        >
          <div className="space-y-4">
            <ShareLinkResult
              url={shareUrl}
              title={`Actualizar datos - ${employeeDisplayName}`}
              message="Hola, le comparto su enlace personal para actualizar sus datos básicos en SIGEAC:"
              subject={`SIGEAC · Actualización de datos básicos (${employeeDisplayName})`}
              copied={copied}
              onCopy={handleCopy}
            />

            {activeLink.expires_at && (
              <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
                <Clock className="size-3.5 shrink-0" />
                <span>
                  Vence el{" "}
                  <FormattedInstant
                    value={activeLink.expires_at}
                    format="dateTime"
                  />{" "}
                  · Cédula requerida ({employee.dni_type}-{employee.dni}).
                </span>
              </p>
            )}
          </div>
        </PanelSection>
      ) : (
        <PanelSection
          icon={Link2}
          title="Enlaces recientes"
          hint="Puede volver a ver el QR o revocar enlaces vigentes antes de que sean utilizados."
          flush
        >
          {loadingLinks ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full rounded-lg" />
              ))}
            </div>
          ) : errorLinks ? (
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
                    onClick={() => refetchLinks()}
                  >
                    Reintentar
                  </Button>
                }
              />
            </div>
          ) : !links?.length ? (
            <div className="p-4">
              <EmptyState
                icon={Inbox}
                title="Sin enlaces generados"
                description="Aún no se han generado enlaces de actualización para este empleado."
              />
            </div>
          ) : (
            <ul className="divide-y divide-border/60">
              {links.map((item) => {
                const meta = STATUS_META[item.status];
                return (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <TagBadge tone={meta.tone}>{meta.label}</TagBadge>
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
                            onClick={() => handleViewLink(item)}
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
                          onClick={() => handleRevoke(item.id)}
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
          )}
        </PanelSection>
      )}

      {((tab === "generate" && !loadingLinks && !currentActiveLink) ||
        (tab === "history" && Boolean(activeLink))) && (
        <FormDialogFooter className="-mx-4 -mb-5 mt-4 sm:-mx-6">
          <DialogButton tone="secondary" onClick={onClose}>
            Cerrar
          </DialogButton>
          {tab === "generate" && !loadingLinks && !currentActiveLink && (
            <DialogButton
              tone="primary"
              icon={<QrCode />}
              busy={createLink.isPending}
              onClick={handleGenerate}
            >
              Generar enlace y QR
            </DialogButton>
          )}
          {tab === "history" && activeLink && (
            <DialogButton
              tone="danger"
              icon={<Ban />}
              busy={
                revokeLink.isPending &&
                revokeLink.variables?.linkId === activeLink.id
              }
              onClick={() => handleRevoke(activeLink.id)}
            >
              Revocar enlace
            </DialogButton>
          )}
        </FormDialogFooter>
      )}
    </div>
  );
}

export function EmployeeUpdateLinkDialog({
  employee,
  company,
  open,
  onOpenChange,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <FormDialogContent
        icon={QrCode}
        title="Enlace de actualización de datos"
        description={
          <>
            Genere un enlace único con código QR para{" "}
            <span className="font-medium text-foreground">
              {fullName(employee)}
            </span>
            .
          </>
        }
        className="sm:max-w-lg"
        lockOutside={false}
      >
        <EmployeeUpdateLinkBody
          employee={employee}
          company={company}
          onClose={() => onOpenChange(false)}
        />
      </FormDialogContent>
    </Dialog>
  );
}
