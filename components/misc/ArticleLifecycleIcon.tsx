"use client";

import {
  CheckCircle2,
  CreditCard,
  PackageCheck,
  PackageOpen,
  Truck,
} from "lucide-react";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import type { ArticleLifecycleStage } from "@/types/purchase";

const WAREHOUSE_RECEPTION_ROLES = [
  "SUPERUSER",
  "JEFE_ALMACEN",
  "ANALISTA_ALMACEN",
];

/**
 * El estado de compra del artículo se congela al aprobar la cotización, pero el
 * artículo sigue moviéndose: se paga la orden, nace físicamente, almacén lo
 * recibe. Quien creó la solicitud no ve nada de eso porque ocurre dentro del
 * módulo de compras, así que este icono le resume dónde va.
 */
const STAGE_CONFIG: Record<
  ArticleLifecycleStage,
  {
    Icon: typeof Truck;
    cls: string;
    getText: (canSeeWarehouseReception: boolean) => string;
  }
> = {
  APPROVED: {
    Icon: CreditCard,
    cls: "text-amber-600 dark:text-amber-400",
    getText: () =>
      "La orden de compra ya fue aprobada, a la espera de que Compras realice el pago. El artículo todavía no existe en el sistema.",
  },
  PAID: {
    Icon: PackageCheck,
    cls: "text-sky-600 dark:text-sky-400",
    getText: (canSeeWarehouseReception) =>
      canSeeWarehouseReception
        ? "La compra ya fue pagada. El artículo está pendiente de registrarse en la recepción de almacén."
        : "La compra ya fue pagada y el artículo está pendiente de entrega al almacén.",
  },
  TRANSIT: {
    Icon: Truck,
    cls: "text-blue-600 dark:text-blue-400",
    getText: (canSeeWarehouseReception) =>
      canSeeWarehouseReception
        ? "El artículo ya fue comprado y viene en camino. Puede seguirlo en Recepción de Artículos."
        : "El artículo ya fue comprado y viene en camino hacia el almacén.",
  },
  RECEPTION: {
    Icon: PackageOpen,
    cls: "text-indigo-600 dark:text-indigo-400",
    getText: () =>
      "El artículo ya llegó a almacén y está en proceso de recepción. Aún no es stock disponible.",
  },
  RECEIVED: {
    Icon: CheckCircle2,
    cls: "text-emerald-600 dark:text-emerald-400",
    getText: () => "El artículo ya llegó a almacén y cerró su ciclo de compra.",
  },
};

const ArticleLifecycleIcon = ({
  stage,
  className,
}: {
  stage?: ArticleLifecycleStage | null;
  className?: string;
}) => {
  const { user } = useAuth();

  if (!stage) return null;

  const config = STAGE_CONFIG[stage];

  if (!config) return null;

  const canSeeWarehouseReception =
    user?.roles?.some((role) =>
      WAREHOUSE_RECEPTION_ROLES.includes(role.name),
    ) ?? false;

  const { Icon, cls, getText } = config;
  const text = getText(canSeeWarehouseReception);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className={cn("flex shrink-0 items-center", className)}>
          <Icon className={cn("size-4", cls)} aria-label={text} />
        </span>
      </TooltipTrigger>

      <TooltipContent side="top" className="max-w-70 text-xs">
        {text}
      </TooltipContent>
    </Tooltip>
  );
};

export default ArticleLifecycleIcon;
