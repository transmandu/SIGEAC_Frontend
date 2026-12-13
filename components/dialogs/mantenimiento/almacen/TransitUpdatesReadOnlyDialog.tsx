"use client";

import { AlertTriangle, Globe, Inbox, MessageSquareText, Truck } from "lucide-react";

import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { PanelSection } from "@/components/forms/PanelSection";
import { DialogButton } from "@/components/misc/DialogButton";
import { EmptyState } from "@/components/misc/EmptyState";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import { useGetTransitUpdates } from "@/hooks/mantenimiento/compras/useGetTransitUpdates";
import { formatInstant } from "@/lib/date";

interface Props {
  articleId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Descripción del renglón, si quien abre la ficha ya la tiene a mano. */
  description?: string | null;
}

/**
 * Bitácora de tránsito de un artículo en solo consulta: la registra compras
 * mientras el envío está en camino y la consultan solicitantes y almacén.
 */
export function TransitUpdatesReadOnlyDialog({
  articleId,
  open,
  onOpenChange,
  description,
}: Props) {
  const timeZone = useCompanyTimezone();
  const { data, isLoading, isError, refetch } = useGetTransitUpdates(
    articleId,
    open,
  );

  const partNumber = data?.article.part_number;
  const orderNumber = data?.article.purchase_order_number;

  const tracking = [
    {
      label: "Tracking nacional",
      icon: Truck,
      value: data?.article.shipping_tracking,
    },
    {
      label: "Tracking internacional",
      icon: Globe,
      value: data?.article.international_shipping_tracking,
    },
  ].filter((item) => !!item.value);

  const subtitleParts = [
    description ?? "Novedades registradas durante el envío",
    orderNumber ? `Orden ${orderNumber}` : null,
  ].filter(Boolean);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <FormDialogContent
        className="sm:max-w-2xl"
        icon={Truck}
        title={partNumber ? `Bitácora de tránsito · ${partNumber}` : "Bitácora de tránsito"}
        description={subtitleParts.join(" · ")}
        lockOutside={false}
        footer={
          <DialogButton
            tone="secondary"
            onClick={() => onOpenChange(false)}
          >
            Cerrar
          </DialogButton>
        }
      >
        <div className="space-y-4">
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          ) : isError || !data ? (
            <EmptyState
              icon={AlertTriangle}
              tone="error"
              title="No se pudo cargar la bitácora"
              description="Ocurrió un inconveniente al consultar las novedades del envío."
              action={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => refetch()}
                >
                  Reintentar
                </Button>
              }
            />
          ) : (
            <>
              {tracking.length > 0 && (
                <PanelSection
                  compact
                  icon={Truck}
                  title="Seguimiento del envío"
                >
                  <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                    {tracking.map(({ label, icon: Icon, value }) => (
                      <div key={label} className="min-w-0">
                        <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                          <Icon className="size-3.5 shrink-0" />
                          {label}
                        </dt>
                        <dd className="mt-1 font-mono text-sm font-medium text-foreground wrap-anywhere">
                          {value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </PanelSection>
              )}

              <PanelSection
                compact
                icon={MessageSquareText}
                title={`Novedades (${data.data.length})`}
                hint="Registro de seguimiento anotado por compras mientras el artículo viene en camino."
              >
                {data.data.length === 0 ? (
                  <EmptyState
                    icon={Inbox}
                    title="Sin novedades registradas"
                    description="Compras no ha registrado novedades para este envío."
                    className="py-6"
                  />
                ) : (
                  <ol className="divide-y divide-border/60">
                    {data.data.map((update) => (
                      <li
                        key={update.id}
                        className="py-3 first:pt-0 last:pb-0"
                      >
                        <div className="border-l-2 border-primary/40 pl-3">
                          <p className="whitespace-pre-wrap text-sm leading-snug text-foreground wrap-anywhere">
                            {update.note}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            <span className="font-medium text-foreground/80">
                              {update.registered_by}
                            </span>
                            {" · "}
                            <span className="tabular-nums">
                              {formatInstant(
                                update.occurred_at,
                                timeZone,
                                "dateTime",
                              )}
                            </span>
                            {update.edited_at && " · Editada"}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </PanelSection>
            </>
          )}
        </div>
      </FormDialogContent>
    </Dialog>
  );
}
