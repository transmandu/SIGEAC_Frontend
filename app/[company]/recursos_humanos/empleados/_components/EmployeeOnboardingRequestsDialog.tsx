"use client";

import { useDeferredValue, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Inbox,
  Search,
  UserPlus,
  XCircle,
} from "lucide-react";

import { ConfirmActionDialog } from "@/components/dialogs/shared/ConfirmActionDialog";
import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import {
  fieldClass,
  selectTriggerClass,
  textareaClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import {
  PanelSection,
  PanelStaticLabel,
} from "@/components/forms/PanelSection";
import { EmptyState } from "@/components/misc/EmptyState";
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
import { Textarea } from "@/components/ui/textarea";
import {
  useGetEmployeeOnboardingRequests,
  useRejectEmployeeOnboardingRequest,
  type EmployeeOnboardingRequestRecord,
  type OnboardingRequestStatus,
} from "@/hooks/recursos_humanos/useEmployeeOnboarding";
import { cn } from "@/lib/utils";

import { OnboardingApprovalFlow } from "./OnboardingApprovalFlow";
import {
  formatDocument,
  OnboardingRequestCard,
} from "./OnboardingRequestCard";

type StatusFilter = "ALL" | OnboardingRequestStatus;

function EmployeeOnboardingRequestsBody({
  company,
  reviewing,
  setReviewing,
}: {
  company: string;
  reviewing: EmployeeOnboardingRequestRecord | null;
  setReviewing: (record: EmployeeOnboardingRequestRecord | null) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("PENDING");
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [page, setPage] = useState(1);

  const [rejecting, setRejecting] =
    useState<EmployeeOnboardingRequestRecord | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  const rejectRequest = useRejectEmployeeOnboardingRequest();

  const params = useMemo(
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
    isLoading,
    isError,
    refetch,
  } = useGetEmployeeOnboardingRequests(company, params, true);

  const counts = response?.counts;
  const items = response?.data ?? [];
  const meta = response?.meta;

  if (reviewing) {
    return (
      <OnboardingApprovalFlow
        key={reviewing.id}
        company={company}
        request={reviewing}
        onBack={() => setReviewing(null)}
        onCompleted={() => setReviewing(null)}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 z-10 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Buscar por nombre, cédula o correo..."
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
            <SelectItem value="PENDING">
              Pendientes{counts ? ` (${counts.pending})` : ""}
            </SelectItem>
            <SelectItem value="APPROVED">
              Aprobadas{counts ? ` (${counts.approved})` : ""}
            </SelectItem>
            <SelectItem value="REJECTED">
              Rechazadas{counts ? ` (${counts.rejected})` : ""}
            </SelectItem>
            <SelectItem value="ALL">
              Todas{counts ? ` (${counts.all})` : ""}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <PanelSection
        icon={UserPlus}
        title="Solicitudes recibidas"
        hint="Revise los datos enviados por nuevos ingresos para aprobarlos y completar su ficha laboral, o rechazarlos."
        flush
      >
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        ) : isError ? (
          <div className="p-4">
            <EmptyState
              tone="error"
              icon={UserPlus}
              title="No se pudieron cargar las solicitudes"
              action={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 gap-2"
                  onClick={() => refetch()}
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
              title="Sin solicitudes para mostrar"
              description={
                deferredSearch.trim() || statusFilter !== "ALL"
                  ? "No hay solicitudes que coincidan con el filtro aplicado."
                  : "Aún no se han recibido solicitudes de registro desde el enlace público."
              }
            />
          </div>
        ) : (
          <>
            <ul className="max-h-96 divide-y divide-border/60 overflow-y-auto">
              {items.map((item) => (
                <OnboardingRequestCard
                  key={item.id}
                  item={item}
                  onReview={setReviewing}
                  onReject={(record) => {
                    setRejectionReason("");
                    setRejecting(record);
                  }}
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

      <ConfirmActionDialog
        open={Boolean(rejecting)}
        onOpenChange={(open) => {
          if (!open) setRejecting(null);
        }}
        icon={XCircle}
        tone="amber"
        title="¿Rechazar solicitud de registro?"
        entityName={
          rejecting
            ? `${rejecting.full_name} (${formatDocument(rejecting.dni_type, rejecting.dni)})`
            : undefined
        }
        confirmLabel="Rechazar solicitud"
        isPending={rejectRequest.isPending}
        extra={
          <div className="space-y-1.5 text-left">
            <PanelStaticLabel>Motivo del rechazo (opcional)</PanelStaticLabel>
            <Textarea
              value={rejectionReason}
              onChange={(event) => setRejectionReason(event.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Ej: Datos incompletos o duplicados..."
              className={textareaClass}
            />
          </div>
        }
        onConfirm={async () => {
          if (!rejecting) return;
          await rejectRequest.mutateAsync({
            company,
            requestId: rejecting.id,
            rejectionReason,
          });
          setRejecting(null);
        }}
      >
        La solicitud quedará marcada como rechazada y no se creará ningún
        empleado.
      </ConfirmActionDialog>
    </div>
  );
}

export function EmployeeOnboardingRequestsDialog({
  company,
  open,
  onOpenChange,
}: {
  company: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [reviewing, setReviewing] =
    useState<EmployeeOnboardingRequestRecord | null>(null);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setReviewing(null);
    }
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <FormDialogContent
        icon={UserPlus}
        title="Solicitudes de registro"
        description="Revise y apruebe las fichas enviadas por nuevos ingresos desde el enlace público."
        className="sm:max-w-3xl"
        lockOutside={Boolean(reviewing)}
      >
        <EmployeeOnboardingRequestsBody
          company={company}
          reviewing={reviewing}
          setReviewing={setReviewing}
        />
      </FormDialogContent>
    </Dialog>
  );
}
