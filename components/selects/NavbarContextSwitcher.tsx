"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Loader2 } from "lucide-react";

import { useAuth } from "@/contexts/AuthContext";
import { useCompanyStore } from "@/stores/CompanyStore";
import { useStoreHydrated } from "@/hooks/helpers/use-store";
import { useGetUserLocations } from "@/hooks/sistema/usuario/useGetUserLocations";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ContextSwitcherOverlay,
  SwitcherInitialMode,
} from "@/components/selects/ContextSwitcherOverlay";
import { cn } from "@/lib/utils";

interface NavbarContextSwitcherProps {
  /** Apila los selectores en vertical (usado dentro del SheetMenu móvil). */
  stacked?: boolean;
  /**
   * Si se pasa, delega la apertura del overlay al contenedor padre (útil
   * cuando el disparador vive dentro de un Sheet que se desmonta al cerrarse).
   */
  onRequestOpen?: (mode: SwitcherInitialMode) => void;
}

const PendingValue = () => (
  <Skeleton className="h-3.5 w-24 motion-reduce:animate-none" />
);

const LoadingValue = () => (
  <span className="flex items-center gap-2">
    <Loader2 className="h-3.5 w-3.5 animate-spin" />
    <span className="text-xs text-muted-foreground">Cargando</span>
  </span>
);

/**
 * Etiqueta con cruce suave al pasar el cursor o enfocar, igual que el
 * buscador de comandos (`SearchBarTitle`).
 */
function TriggerSwapLabel({
  label,
  hoverHint,
  interactive,
}: {
  label: string;
  hoverHint: string;
  interactive: boolean;
}) {
  if (!interactive) {
    return <span className="min-w-0 flex-1 truncate">{label}</span>;
  }

  return (
    <span className="grid min-w-0 flex-1 items-center">
      <span className="truncate transition-opacity duration-200 [grid-area:1/1] group-focus-visible:opacity-0 pointer-fine:group-hover:opacity-0">
        {label}
      </span>
      <span
        aria-hidden
        className="truncate text-muted-foreground opacity-0 transition-opacity duration-200 [grid-area:1/1] group-focus-visible:opacity-100 pointer-fine:group-hover:opacity-100"
      >
        {hoverHint}
      </span>
    </span>
  );
}

export function NavbarContextSwitcher({
  stacked = false,
  onRequestOpen,
}: NavbarContextSwitcherProps) {
  const { user, loading: userLoading } = useAuth();
  const { selectedCompany, selectedStation } = useCompanyStore();
  const hydrated = useStoreHydrated(useCompanyStore);

  const { data: locations, isLoading: locationsLoading } = useGetUserLocations(
    selectedCompany?.slug,
  );

  const [overlayState, setOverlayState] = useState<{
    open: boolean;
    mode: SwitcherInitialMode;
    sessionId: number;
  }>({
    open: false,
    mode: "company",
    sessionId: 0,
  });

  const companies = useMemo(() => user?.companies ?? [], [user?.companies]);
  const stationList = useMemo(() => locations ?? [], [locations]);

  const canSwitchCompany =
    hydrated && Boolean(selectedCompany) && companies.length > 1;
  const canSwitchStation =
    hydrated &&
    Boolean(selectedCompany) &&
    !locationsLoading &&
    stationList.length > 1;

  const activeStation = useMemo(
    () =>
      stationList.find((loc) => loc.id.toString() === selectedStation) ?? null,
    [stationList, selectedStation],
  );

  const companyLabel = selectedCompany?.name ?? "Empresa";
  const stationLabel = activeStation?.cod_iata ?? "Estación";

  const handleOpen = (mode: SwitcherInitialMode) => {
    if (mode === "company" && !canSwitchCompany) return;
    if (mode === "station" && !canSwitchStation) return;

    if (onRequestOpen) {
      onRequestOpen(mode);
      return;
    }

    setOverlayState((prev) => ({
      open: true,
      mode,
      sessionId: prev.sessionId + 1,
    }));
  };

  // Mismo lenguaje visual que `CompanySelect.tsx` (bootstrap), con ancho ligeramente más compacto.
  const triggerBase = cn(
    "group flex h-9 min-w-0 select-none items-center justify-between gap-2 rounded-lg px-3 text-left text-sm font-normal transition-all duration-200 touch-manipulation",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/20",
    stacked ? "mx-auto w-[88%] max-w-[220px]" : "w-[164px]",
  );

  const interactiveClasses = cn(
    "cursor-pointer",
    "bg-linear-to-br from-background/70 to-background/40",
    "backdrop-blur-md",
    "border border-slate-400/60 dark:border-slate-600/60",
    "shadow-xs",
    "text-slate-700 dark:text-slate-200",
    "hover:border-blue-400/30",
    "hover:shadow-md hover:shadow-blue-500/10",
    "active:scale-[0.99]",
  );

  const disabledClasses = cn(
    "cursor-not-allowed",
    "border border-border/55 bg-muted/45 text-muted-foreground opacity-70 shadow-none",
  );

  return (
    <>
      <div
        className={cn(
          "flex items-center justify-center gap-2",
          stacked ? "w-full flex-col items-stretch" : "w-full flex-row",
        )}
      >
        {/* Disparador de empresa */}
        <button
          type="button"
          disabled={!canSwitchCompany}
          aria-label={
            canSwitchCompany
              ? `Cambiar empresa (actual: ${companyLabel})`
              : `Empresa actual: ${companyLabel}`
          }
          onClick={() => handleOpen("company")}
          className={cn(
            triggerBase,
            canSwitchCompany ? interactiveClasses : disabledClasses,
          )}
        >
          {!hydrated ? (
            <PendingValue />
          ) : userLoading && !selectedCompany ? (
            <LoadingValue />
          ) : (
            <TriggerSwapLabel
              label={companyLabel}
              hoverHint="Cambiar empresa"
              interactive={canSwitchCompany}
            />
          )}

          {canSwitchCompany && (
            <ChevronDown
              className="h-4 w-4 shrink-0 opacity-50 transition-transform duration-200 group-hover:opacity-80"
              aria-hidden="true"
            />
          )}
        </button>

        {/* Disparador de estación */}
        <button
          type="button"
          disabled={!canSwitchStation}
          aria-label={
            canSwitchStation
              ? `Cambiar estación (actual: ${stationLabel})`
              : `Estación actual: ${stationLabel}`
          }
          onClick={() => handleOpen("station")}
          className={cn(
            triggerBase,
            canSwitchStation ? interactiveClasses : disabledClasses,
          )}
        >
          {!hydrated ? (
            <PendingValue />
          ) : locationsLoading && !activeStation ? (
            <LoadingValue />
          ) : (
            <TriggerSwapLabel
              label={stationLabel}
              hoverHint="Cambiar estación"
              interactive={canSwitchStation}
            />
          )}

          {canSwitchStation && (
            <ChevronDown
              className="h-4 w-4 shrink-0 opacity-50 transition-transform duration-200 group-hover:opacity-80"
              aria-hidden="true"
            />
          )}
        </button>
      </div>

      {/* Overlay gestionado localmente cuando no se delega al padre */}
      {!onRequestOpen && (
        <ContextSwitcherOverlay
          open={overlayState.open}
          sessionId={overlayState.sessionId}
          initialMode={overlayState.mode}
          companies={companies}
          currentCompany={selectedCompany}
          currentStationId={selectedStation}
          currentStations={stationList}
          onClose={() =>
            setOverlayState((prev) => ({ ...prev, open: false }))
          }
        />
      )}
    </>
  );
}
