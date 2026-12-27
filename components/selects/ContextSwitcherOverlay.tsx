"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
} from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Loader2,
  MapPin,
  X,
} from "lucide-react";

import { Company } from "@/types";
import {
  fetchUserLocations,
  UserLocation,
} from "@/hooks/sistema/usuario/useGetUserLocations";
import {
  readSessionSnapshot,
  writeSessionSnapshot,
} from "@/lib/session-snapshot";
import { useCompanyStore } from "@/stores/CompanyStore";
import { TagBadge } from "@/components/misc/TagBadge";
import { cn } from "@/lib/utils";

export type SwitcherInitialMode = "company" | "station";

interface ContextSwitcherOverlayProps {
  open: boolean;
  /** Identificador estable por apertura: evita desmontar el overlay al cambiar `currentCompany`. */
  sessionId: number;
  initialMode: SwitcherInitialMode;
  companies: Company[];
  currentCompany: Company | null;
  currentStationId: string;
  currentStations: UserLocation[];
  onClose: () => void;
}

type OverlayPhase =
  | { kind: "company" }
  | {
      kind: "station";
      targetCompany: Company;
      stations: UserLocation[];
      fromCompanyStep: boolean;
    }
  | {
      kind: "committing";
      originCompany: Company;
      originStation: UserLocation | null;
      targetCompany: Company;
      targetStation: UserLocation;
      isCompanyChange: boolean;
      targetPath: string | null;
      startedAt: number;
      landed: boolean;
    };

const HISTORY_KEY = "company-station-history";
const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
const CARD_SPRING = { type: "spring" as const, stiffness: 360, damping: 28 };
const MIN_FLIGHT_COMPANY_MS = 1050;
const MIN_FLIGHT_STATION_MS = 780;
const QUERY_SETTLE_GRACE_MS = 220;
const LANDED_HOLD_MS = 460;
const MAX_WAIT_COMPANY_MS = 3600;
const MAX_WAIT_STATION_MS = 2400;

function readStationHistory(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveStationHistory(companySlug: string, stationId: string) {
  if (typeof window === "undefined") return;
  try {
    const history = readStationHistory();
    history[companySlug] = stationId;
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch {
    // Almacenamiento bloqueado o lleno: no impide el cambio de contexto.
  }
}

function CompanyLogoEmblem({
  company,
  size = "lg",
}: {
  company: Company;
  size?: "sm" | "md" | "lg" | "responsive";
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(company.logo) && failedSrc !== company.logo;

  const boxSize =
    size === "responsive"
      ? "h-16 w-16 rounded-2xl max-md:h-11 max-md:w-11 max-md:rounded-xl"
      : size === "lg"
        ? "h-16 w-16 rounded-2xl"
        : size === "md"
          ? "h-13 w-13 rounded-2xl max-sm:h-11 max-sm:w-11 max-sm:rounded-xl"
          : "h-6 w-6 rounded-md";

  const iconSize =
    size === "responsive"
      ? "h-7 w-7 max-md:h-5 max-md:w-5"
      : size === "lg"
        ? "h-7 w-7"
        : size === "md"
          ? "h-5 w-5 max-sm:h-4.5 max-sm:w-4.5"
          : "h-3.5 w-3.5";

  const imgPadding =
    size === "responsive"
      ? "p-2 max-md:p-1.5"
      : size === "lg"
        ? "p-2"
        : size === "md"
          ? "p-1.5"
          : "p-0.5";
  const imgSizes =
    size === "responsive" || size === "lg"
      ? "64px"
      : size === "md"
        ? "52px"
        : "24px";

  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden border shadow-xs",
        showImage
          ? "border-slate-200/90 bg-white dark:border-white/25"
          : "border-border/75 bg-muted/80",
        boxSize,
      )}
    >
      {showImage ? (
        <Image
          src={company.logo!}
          alt=""
          fill
          unoptimized
          sizes={imgSizes}
          className={cn("object-contain", imgPadding)}
          onError={() => setFailedSrc(company.logo ?? null)}
        />
      ) : (
        <Building2
          className={cn("text-muted-foreground", iconSize)}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

export function ContextSwitcherOverlay({
  open,
  sessionId,
  initialMode,
  companies,
  currentCompany,
  currentStationId,
  currentStations,
  onClose,
}: ContextSwitcherOverlayProps) {
  const reducedMotion = useReducedMotion();

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && currentCompany ? (
        <OverlayStage
          key={sessionId}
          initialMode={initialMode}
          companies={companies}
          initialCompany={currentCompany}
          initialStationId={currentStationId}
          initialStations={currentStations}
          reducedMotion={Boolean(reducedMotion)}
          onClose={onClose}
        />
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}

interface OverlayStageProps {
  initialMode: SwitcherInitialMode;
  companies: Company[];
  initialCompany: Company;
  initialStationId: string;
  initialStations: UserLocation[];
  reducedMotion: boolean;
  onClose: () => void;
}

function OverlayStage({
  initialMode,
  companies,
  initialCompany,
  initialStationId,
  initialStations,
  reducedMotion,
  onClose,
}: OverlayStageProps) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const activeFetches = useIsFetching();
  const { setSelectedStation, setCompanyAndStation } = useCompanyStore();

  // Congelamos el origen al abrir el selector para que el orden de las cards
  // y el punto de partida del vuelo no salten cuando el store se actualiza.
  const [originCompany] = useState<Company>(initialCompany);
  const [originStationId] = useState<string>(initialStationId);
  const [originStation] = useState<UserLocation | null>(
    () =>
      initialStations.find((s) => s.id.toString() === initialStationId) ?? null,
  );

  const [phase, setPhase] = useState<OverlayPhase>(() =>
    initialMode === "station"
      ? {
          kind: "station",
          targetCompany: initialCompany,
          stations: initialStations,
          fromCompanyStep: false,
        }
      : { kind: "company" },
  );

  const [checkingCompanyId, setCheckingCompanyId] = useState<number | null>(
    null,
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [cachedLocationsBySlug, setCachedLocationsBySlug] = useState<
    Record<string, UserLocation[]>
  >(() => {
    const snapshot = readSessionSnapshot().locations;
    const initial: Record<string, UserLocation[]> = { ...snapshot };
    if (initialStations.length > 0) {
      initial[initialCompany.slug] = initialStations;
    }
    for (const company of companies) {
      const fromQuery = queryClient.getQueryData<UserLocation[]>([
        "user-locations",
        company.slug,
      ]);
      if (fromQuery) {
        initial[company.slug] = fromQuery;
      }
    }
    return initial;
  });

  const cardsRowRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef(false);
  const routeArrivedAtRef = useRef<number | null>(null);

  const safeClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    onClose();
  }, [onClose]);

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const previousHtmlOverflow = html.style.overflow;
    const previousHtmlScrollbarGutter = html.style.scrollbarGutter;
    const previousBodyOverflow = body.style.overflow;
    const previousBodyPaddingRight = body.style.paddingRight;

    const gutterWidth = window.innerWidth - html.clientWidth;

    html.style.overflow = "hidden";
    html.style.scrollbarGutter = "auto";
    body.style.overflow = "hidden";
    if (gutterWidth > 0) {
      const currentPaddingRight =
        Number.parseFloat(window.getComputedStyle(body).paddingRight) || 0;
      body.style.paddingRight = `${currentPaddingRight + gutterWidth}px`;
    }

    return () => {
      html.style.overflow = previousHtmlOverflow;
      html.style.scrollbarGutter = previousHtmlScrollbarGutter;
      body.style.overflow = previousBodyOverflow;
      body.style.paddingRight = previousBodyPaddingRight;
    };
  }, []);

  // Prefetch silencioso de estaciones de otras empresas para mostrar la pista en cada card.
  useEffect(() => {
    if (initialMode !== "company") return;
    let cancelled = false;

    const others = companies.filter((c) => c.slug !== originCompany.slug);
    others.forEach((company) => {
      if (
        queryClient.getQueryData<UserLocation[]>([
          "user-locations",
          company.slug,
        ])
      ) {
        return;
      }

      queryClient
        .fetchQuery({
          queryKey: ["user-locations", company.slug],
          queryFn: () => fetchUserLocations(company.slug),
          staleTime: 1000 * 60 * 5,
        })
        .then((locs) => {
          if (cancelled || !locs) return;
          writeSessionSnapshot({
            locationsOf: { company: company.slug, locations: locs },
          });
          setCachedLocationsBySlug((prev) => ({
            ...prev,
            [company.slug]: locs,
          }));
        })
        .catch(() => {
          // Si falla el prefetch, se reintentará al seleccionar la empresa.
        });
    });

    return () => {
      cancelled = true;
    };
  }, [companies, initialMode, originCompany.slug, queryClient]);

  // Cierre con Escape y navegación horizontal con flechas (bloqueados durante el vuelo).
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (phase.kind === "committing") {
        if (event.key === "Escape" || event.key === "Tab") {
          event.preventDefault();
        }
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        safeClose();
        return;
      }

      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        const container = cardsRowRef.current;
        if (!container) return;
        const buttons = Array.from(
          container.querySelectorAll<HTMLButtonElement>(
            "button[data-switcher-card='true']:not(:disabled)",
          ),
        );
        if (buttons.length === 0) return;

        const currentIndex = buttons.findIndex(
          (btn) => btn === document.activeElement,
        );
        const delta = event.key === "ArrowRight" ? 1 : -1;
        const nextIndex =
          currentIndex === -1
            ? 0
            : (currentIndex + delta + buttons.length) % buttons.length;

        event.preventDefault();
        buttons[nextIndex]?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [phase.kind, safeClose]);

  // Coordina el aterrizaje: espera ruta destino + consultas activas (con techo seguro).
  useEffect(() => {
    if (phase.kind !== "committing") return;

    if (phase.landed) {
      const closeTimer = window.setTimeout(
        safeClose,
        reducedMotion ? 140 : LANDED_HOLD_MS,
      );
      return () => window.clearTimeout(closeTimer);
    }

    const now = Date.now();
    const elapsed = now - phase.startedAt;
    const minFlight = reducedMotion
      ? 220
      : phase.isCompanyChange
        ? MIN_FLIGHT_COMPANY_MS
        : MIN_FLIGHT_STATION_MS;
    const maxWait = phase.isCompanyChange
      ? MAX_WAIT_COMPANY_MS
      : MAX_WAIT_STATION_MS;

    const markLanded = () => {
      setPhase((prev) =>
        prev.kind === "committing" && !prev.landed
          ? { ...prev, landed: true }
          : prev,
      );
    };

    const safetyTimer = window.setTimeout(
      markLanded,
      Math.max(0, maxWait - elapsed),
    );

    const routeReady =
      !phase.isCompanyChange ||
      (phase.targetPath !== null && pathname.startsWith(phase.targetPath));

    if (!routeReady) {
      return () => window.clearTimeout(safetyTimer);
    }

    if (routeArrivedAtRef.current === null) {
      routeArrivedAtRef.current = now;
    }

    const sinceRouteArrived = now - routeArrivedAtRef.current;
    const graceRemaining = Math.max(
      0,
      QUERY_SETTLE_GRACE_MS - sinceRouteArrived,
    );

    if (activeFetches > 0) {
      return () => window.clearTimeout(safetyTimer);
    }

    const waitMs = Math.max(minFlight - elapsed, graceRemaining, 0);
    const finishTimer = window.setTimeout(markLanded, waitMs);

    return () => {
      window.clearTimeout(safetyTimer);
      window.clearTimeout(finishTimer);
    };
  }, [activeFetches, pathname, phase, reducedMotion, safeClose]);

  const orderedCompanies = useMemo(() => {
    const current = companies.find((c) => c.slug === originCompany.slug);
    const others = companies.filter((c) => c.slug !== originCompany.slug);
    return current ? [current, ...others] : companies;
  }, [companies, originCompany.slug]);

  const orderedStations = useMemo(() => {
    if (phase.kind !== "station") return [];
    const list = phase.stations;

    if (!phase.fromCompanyStep) {
      const active = list.find((s) => s.id.toString() === originStationId);
      const rest = list.filter((s) => s.id.toString() !== originStationId);
      return active ? [active, ...rest] : list;
    }

    const history = readStationHistory();
    const preferredId = history[phase.targetCompany.slug];
    const preferred =
      list.find((s) => s.id.toString() === preferredId) ??
      list.find((s) => s.isMainBase);

    if (!preferred) return list;
    return [preferred, ...list.filter((s) => s.id !== preferred.id)];
  }, [originStationId, phase]);

  const commitSwitch = useCallback(
    (
      targetCompany: Company,
      targetStation: UserLocation,
      isCompanyChange: boolean,
    ) => {
      const stationId = targetStation.id.toString();
      const targetPath = isCompanyChange
        ? `/${targetCompany.slug}/dashboard`
        : null;

      routeArrivedAtRef.current = null;
      saveStationHistory(targetCompany.slug, stationId);

      setPhase({
        kind: "committing",
        originCompany,
        originStation,
        targetCompany,
        targetStation,
        isCompanyChange,
        targetPath,
        startedAt: Date.now(),
        landed: false,
      });

      if (isCompanyChange && targetPath) {
        setCompanyAndStation(targetCompany, stationId);
        router.replace(targetPath);
      } else {
        setSelectedStation(stationId);
      }
    },
    [
      originCompany,
      originStation,
      router,
      setCompanyAndStation,
      setSelectedStation,
    ],
  );

  const handleSelectCompany = useCallback(
    async (company: Company) => {
      if (checkingCompanyId !== null) return;
      setErrorMessage(null);

      if (company.slug === originCompany.slug) {
        safeClose();
        return;
      }

      setCheckingCompanyId(company.id);
      try {
        const locations = await queryClient.fetchQuery({
          queryKey: ["user-locations", company.slug],
          queryFn: () => fetchUserLocations(company.slug),
          staleTime: 1000 * 60 * 5,
        });

        writeSessionSnapshot({
          locationsOf: { company: company.slug, locations },
        });
        setCachedLocationsBySlug((prev) => ({
          ...prev,
          [company.slug]: locations,
        }));

        if (!locations || locations.length === 0) {
          setErrorMessage(
            `No dispone de estaciones habilitadas en ${company.name}.`,
          );
          return;
        }

        if (locations.length === 1) {
          commitSwitch(company, locations[0], true);
          return;
        }

        setPhase({
          kind: "station",
          targetCompany: company,
          stations: locations,
          fromCompanyStep: true,
        });
      } catch {
        setErrorMessage(
          `No fue posible consultar las estaciones de ${company.name}. Intente nuevamente.`,
        );
      } finally {
        setCheckingCompanyId(null);
      }
    },
    [
      checkingCompanyId,
      commitSwitch,
      originCompany.slug,
      queryClient,
      safeClose,
    ],
  );

  const handleSelectStation = useCallback(
    (station: UserLocation) => {
      if (phase.kind !== "station") return;

      if (!phase.fromCompanyStep && station.id.toString() === originStationId) {
        safeClose();
        return;
      }

      commitSwitch(phase.targetCompany, station, phase.fromCompanyStep);
    },
    [commitSwitch, originStationId, phase, safeClose],
  );

  const canDismiss = phase.kind !== "committing";

  const stageMotion = reducedMotion
    ? {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.14 },
      }
    : {
        initial: { opacity: 0, y: -20, scale: 0.97 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: -12, scale: 0.98 },
        transition: { duration: 0.28, ease: EASE_OUT },
      };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-busy={phase.kind === "committing"}
      aria-label={
        phase.kind === "company"
          ? "Selector de empresa"
          : phase.kind === "station"
            ? "Selector de estación"
            : "Cambiando de entorno"
      }
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reducedMotion ? 0.12 : 0.24, ease: EASE_OUT }}
      onClick={(e) => {
        if (canDismiss && e.target === e.currentTarget) {
          safeClose();
        }
      }}
      className="fixed inset-0 z-90 flex h-dvh select-none flex-col items-center justify-center overflow-hidden bg-slate-100/58 px-4 py-6 backdrop-blur-xl pb-[max(1.5rem,env(safe-area-inset-bottom))] dark:bg-slate-950/68 md:py-8"
    >
      {/* Velos atmosféricos suaves estilo nubes */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_70%_50%_at_20%_25%,rgba(255,255,255,0.55),transparent_65%),radial-gradient(ellipse_65%_50%_at_80%_75%,rgba(186,230,253,0.42),transparent_65%),radial-gradient(ellipse_55%_45%_at_50%_50%,rgba(255,255,255,0.35),transparent_70%)] dark:bg-[radial-gradient(ellipse_70%_50%_at_20%_25%,rgba(148,163,184,0.12),transparent_65%),radial-gradient(ellipse_65%_50%_at_80%_75%,rgba(56,189,248,0.11),transparent_65%)]"
      />

      {/* Botón de cierre flotante superior derecho */}
      {canDismiss && (
        <motion.button
          type="button"
          whileHover={reducedMotion ? undefined : { scale: 1.06 }}
          whileTap={reducedMotion ? undefined : { scale: 0.94 }}
          onClick={safeClose}
          aria-label="Cerrar selector"
          className="fixed right-4 top-4 z-20 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-slate-300/80 bg-white/85 text-slate-700 shadow-md backdrop-blur-xl transition-colors touch-manipulation hover:border-primary/50 hover:bg-white hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 dark:border-white/15 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:border-primary/50 dark:hover:bg-slate-900 dark:hover:text-white md:right-5 md:top-5 md:h-9 md:w-9"
        >
          <X className="h-4 w-4" />
        </motion.button>
      )}

      <motion.div
        {...stageMotion}
        className="relative z-10 flex max-h-full w-full max-w-6xl flex-col items-center"
      >
        <AnimatePresence mode="wait" initial={false}>
          {phase.kind === "company" && (
            <motion.div
              key="phase-company"
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -18 }}
              animate={reducedMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -18 }}
              transition={{
                duration: reducedMotion ? 0.12 : 0.22,
                ease: EASE_OUT,
              }}
              className="flex w-full flex-col items-center"
            >
              <div className="mb-4 flex shrink-0 flex-col items-center text-center md:mb-7">
                <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-slate-300/80 bg-white/85 px-3 py-1 text-xs font-medium text-slate-700 shadow-xs backdrop-blur-xl dark:border-white/15 dark:bg-slate-900/80 dark:text-slate-200 md:mb-2.5">
                  <Building2 className="h-3.5 w-3.5 text-primary" />
                  Entorno de trabajo
                </span>
                <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl md:text-2xl">
                  Seleccione una empresa
                </h2>
                <p className="mt-1 max-w-md text-xs text-slate-600 dark:text-slate-300 md:text-sm">
                  Elija la empresa a la que desea cambiar o mantenga su entorno
                  actual.
                </p>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="mb-3 max-w-md shrink-0 rounded-xl border border-destructive/35 bg-white/90 px-3.5 py-2 text-center text-xs font-medium text-destructive shadow-md backdrop-blur-xl dark:bg-slate-900/90 md:mb-4"
                >
                  {errorMessage}
                </div>
              )}

              {/* Escritorio y tablet >= 768px: fila horizontal centrada.
                  Móvil y tablet pequeña (< 768px): lista vertical compacta sin scroll horizontal. */}
              <div className="w-full overflow-x-auto pb-2 max-md:max-h-[calc(100dvh-13.5rem)] max-md:max-w-md max-md:overflow-x-visible max-md:overflow-y-auto max-md:overscroll-contain max-md:px-1 max-md:py-1 max-md:pb-1">
                <div
                  ref={cardsRowRef}
                  className="mx-auto flex w-max flex-row items-stretch gap-5 px-4 py-6 max-md:mx-0 max-md:w-full max-md:flex-col max-md:gap-3 max-md:px-0 max-md:py-0"
                >
                  {orderedCompanies.map((company, index) => {
                    const isCurrent = company.slug === originCompany.slug;
                    const isChecking = checkingCompanyId === company.id;
                    const cachedLocs = cachedLocationsBySlug[company.slug];
                    const singleStation =
                      cachedLocs && cachedLocs.length === 1
                        ? cachedLocs[0]
                        : null;

                    return (
                      <motion.button
                        key={company.id}
                        type="button"
                        data-switcher-card="true"
                        disabled={checkingCompanyId !== null}
                        onClick={() => void handleSelectCompany(company)}
                        initial={
                          reducedMotion
                            ? { opacity: isCurrent ? 1 : 0.85 }
                            : { opacity: 0, y: 14, scale: 0.97 }
                        }
                        animate={{
                          opacity: isCurrent || isChecking ? 1 : 0.84,
                          y: 0,
                          scale: 1,
                        }}
                        whileHover={
                          reducedMotion || checkingCompanyId !== null
                            ? undefined
                            : { y: -6, scale: 1.02, opacity: 1 }
                        }
                        whileTap={
                          reducedMotion || checkingCompanyId !== null
                            ? undefined
                            : { scale: 0.985 }
                        }
                        transition={{
                          ...CARD_SPRING,
                          opacity: { duration: 0.2, ease: EASE_OUT },
                          delay: reducedMotion
                            ? 0
                            : Math.min(index * 0.045, 0.2),
                        }}
                        className={cn(
                          "group relative flex w-56 shrink-0 cursor-pointer flex-col items-center justify-between rounded-3xl border px-5 py-6 text-center backdrop-blur-xl transition-[background-color,border-color,box-shadow] duration-200 touch-manipulation lg:w-60",
                          "max-md:w-full max-md:flex-row max-md:items-center max-md:gap-3.5 max-md:rounded-2xl max-md:px-4 max-md:py-3.5 max-md:text-left",
                          "focus-visible:outline-none focus-visible:opacity-100 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/35",
                          "disabled:cursor-wait",
                          isCurrent
                            ? "border-primary/75 bg-white/95 shadow-[0_20px_50px_-14px_rgba(37,99,235,0.28)] ring-2 ring-primary/25 dark:border-primary/70 dark:bg-slate-900/90 dark:ring-primary/30 md:-translate-y-1 max-md:shadow-[0_14px_34px_-14px_rgba(37,99,235,0.28)]"
                            : "border-slate-300/75 bg-white/75 shadow-[0_10px_30px_-14px_rgba(15,23,42,0.16)] hover:border-primary/65 hover:bg-white/95 hover:ring-2 hover:ring-primary/20 hover:shadow-[0_20px_48px_-14px_rgba(37,99,235,0.24)] dark:border-white/15 dark:bg-slate-900/70 dark:hover:border-primary/65 dark:hover:bg-slate-900/90 dark:hover:ring-primary/25 max-md:bg-white/85 max-md:dark:bg-slate-900/78",
                        )}
                      >
                        {/* Badge superior (solo escritorio/tablet grande) */}
                        <div className="mb-4 hidden min-h-6 w-full items-center justify-center md:flex">
                          {isCurrent ? (
                            <TagBadge tone="emerald" icon={Check}>
                              Actual
                            </TagBadge>
                          ) : company.acronym ? (
                            <TagBadge tone="slate">{company.acronym}</TagBadge>
                          ) : null}
                        </div>

                        {/* Logo + nombre (centrado en escritorio, horizontal en móvil) */}
                        <div className="flex flex-col items-center gap-3.5 max-md:min-w-0 max-md:flex-1 max-md:flex-row">
                          <CompanyLogoEmblem
                            company={company}
                            size="responsive"
                          />
                          <div className="space-y-1 max-md:min-w-0 max-md:flex-1">
                            <div className="flex items-center justify-center gap-2 max-md:justify-start">
                              <p className="line-clamp-2 text-sm font-semibold leading-snug text-foreground max-md:line-clamp-1">
                                {company.name}
                              </p>
                              <span className="shrink-0 md:hidden">
                                {isCurrent ? (
                                  <TagBadge tone="emerald" icon={Check}>
                                    Actual
                                  </TagBadge>
                                ) : company.acronym ? (
                                  <TagBadge tone="slate">
                                    {company.acronym}
                                  </TagBadge>
                                ) : null}
                              </span>
                            </div>

                            {isCurrent && company.acronym ? (
                              <p className="hidden text-xs text-muted-foreground md:block">
                                {company.acronym}
                              </p>
                            ) : null}

                            {/* Subtítulo de estación en móvil */}
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground md:hidden">
                              {isChecking ? (
                                <span className="inline-flex items-center gap-1.5 font-medium text-primary">
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  Consultando estaciones…
                                </span>
                              ) : singleStation ? (
                                <span className="inline-flex items-center gap-1 font-medium text-foreground/85">
                                  <MapPin className="h-3 w-3 shrink-0 text-primary" />
                                  Estación {singleStation.cod_iata}
                                </span>
                              ) : cachedLocs && cachedLocs.length > 1 ? (
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="h-3 w-3 shrink-0" />
                                  {cachedLocs.length} estaciones disponibles
                                </span>
                              ) : (
                                <span>
                                  {isCurrent
                                    ? "Entorno actual"
                                    : "Toque para cambiar"}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Indicador táctil derecho en móvil */}
                        <span className="flex shrink-0 items-center text-muted-foreground md:hidden">
                          {isChecking ? (
                            <Loader2 className="h-4 w-4 animate-spin text-primary" />
                          ) : isCurrent ? (
                            <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <ArrowRight className="h-4 w-4" />
                          )}
                        </span>

                        {/* Pie informativo (solo escritorio/tablet grande) */}
                        <div className="mt-5 hidden w-full flex-col items-center gap-2 pt-1 md:flex">
                          {isChecking ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Consultando estaciones…
                            </span>
                          ) : singleStation ? (
                            <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-border/60 bg-background/75 px-3 py-1 text-xs font-medium text-foreground shadow-2xs">
                              <MapPin className="h-3 w-3 shrink-0 text-primary" />
                              <span className="truncate">
                                Estación {singleStation.cod_iata}
                              </span>
                            </span>
                          ) : cachedLocs && cachedLocs.length > 1 ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-border/50 bg-background/60 px-3 py-1 text-xs text-muted-foreground transition-colors group-hover:border-primary/30 group-hover:text-foreground">
                              <MapPin className="h-3 w-3 shrink-0" />
                              {cachedLocs.length} estaciones
                              <ArrowRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors group-hover:text-foreground">
                              {isCurrent ? "Mantener entorno" : "Cambiar aquí"}
                              {!isCurrent && (
                                <ArrowRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
                              )}
                            </span>
                          )}
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              <p className="mt-2 hidden text-xs text-slate-600 dark:text-slate-300 pointer-fine:md:block">
                Use las flechas para recorrer o presione Esc para cancelar.
              </p>
            </motion.div>
          )}

          {phase.kind === "station" && (
            <motion.div
              key={`phase-station-${phase.targetCompany.slug}`}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 20 }}
              animate={reducedMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 20 }}
              transition={{
                duration: reducedMotion ? 0.12 : 0.22,
                ease: EASE_OUT,
              }}
              className="flex w-full flex-col items-center"
            >
              <div className="mb-4 flex shrink-0 flex-col items-center text-center md:mb-7">
                <div className="mb-2 flex flex-wrap items-center justify-center gap-2 md:mb-2.5">
                  {phase.fromCompanyStep && (
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMessage(null);
                        setPhase({ kind: "company" });
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-300/80 bg-white/85 px-3 py-1.5 text-xs font-medium text-slate-800 shadow-xs backdrop-blur-xl transition-colors touch-manipulation hover:border-primary/50 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 dark:border-white/15 dark:bg-slate-900/80 dark:text-slate-100 dark:hover:border-primary/50 dark:hover:bg-slate-900 md:py-1"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Empresas
                    </button>
                  )}

                  <span className="inline-flex items-center gap-2 rounded-full border border-slate-300/80 bg-white/85 py-1 pl-1.5 pr-3 text-xs font-medium text-slate-800 shadow-xs backdrop-blur-xl dark:border-white/15 dark:bg-slate-900/80 dark:text-slate-100">
                    <CompanyLogoEmblem
                      company={phase.targetCompany}
                      size="sm"
                    />
                    <span className="max-w-44 truncate sm:max-w-48">
                      {phase.targetCompany.name}
                    </span>
                  </span>
                </div>

                <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl md:text-2xl">
                  {phase.fromCompanyStep
                    ? "Seleccione una estación"
                    : "Cambiar estación"}
                </h2>
                <p className="mt-1 max-w-md text-xs text-slate-600 dark:text-slate-300 md:text-sm">
                  {phase.fromCompanyStep
                    ? "Elija la estación con la que desea ingresar en esta empresa."
                    : "Seleccione la estación activa para continuar trabajando."}
                </p>
              </div>

              <div className="w-full overflow-x-auto pb-2 max-md:max-h-[calc(100dvh-14.5rem)] max-md:max-w-md max-md:overflow-x-visible max-md:overflow-y-auto max-md:overscroll-contain max-md:px-1 max-md:py-1 max-md:pb-1">
                <div
                  ref={cardsRowRef}
                  className="mx-auto flex w-max flex-row items-stretch gap-5 px-4 py-6 max-md:mx-0 max-md:w-full max-md:flex-col max-md:gap-3 max-md:px-0 max-md:py-0"
                >
                  {orderedStations.map((station, index) => {
                    const isCurrentStation =
                      !phase.fromCompanyStep &&
                      station.id.toString() === originStationId;
                    const isHighlighted =
                      isCurrentStation ||
                      (phase.fromCompanyStep && index === 0);
                    const primaryLabel =
                      station.name?.trim() || station.address;
                    const secondaryLabel =
                      station.name?.trim() &&
                      station.address &&
                      station.address.trim() !== station.name.trim()
                        ? station.address
                        : null;

                    return (
                      <motion.button
                        key={station.id}
                        type="button"
                        data-switcher-card="true"
                        onClick={() => handleSelectStation(station)}
                        initial={
                          reducedMotion
                            ? { opacity: isHighlighted ? 1 : 0.85 }
                            : { opacity: 0, y: 14, scale: 0.97 }
                        }
                        animate={{
                          opacity: isHighlighted ? 1 : 0.84,
                          y: 0,
                          scale: 1,
                        }}
                        whileHover={
                          reducedMotion
                            ? undefined
                            : { y: -6, scale: 1.02, opacity: 1 }
                        }
                        whileTap={reducedMotion ? undefined : { scale: 0.985 }}
                        transition={{
                          ...CARD_SPRING,
                          opacity: { duration: 0.2, ease: EASE_OUT },
                          delay: reducedMotion
                            ? 0
                            : Math.min(index * 0.045, 0.2),
                        }}
                        className={cn(
                          "group relative flex w-56 shrink-0 cursor-pointer flex-col items-center justify-between rounded-3xl border px-5 py-6 text-center backdrop-blur-xl transition-[background-color,border-color,box-shadow] duration-200 touch-manipulation lg:w-60",
                          "max-md:w-full max-md:flex-row max-md:items-center max-md:gap-3.5 max-md:rounded-2xl max-md:px-4 max-md:py-3.5 max-md:text-left",
                          "focus-visible:outline-none focus-visible:opacity-100 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/35",
                          isCurrentStation
                            ? "border-primary/75 bg-white/95 shadow-[0_20px_50px_-14px_rgba(37,99,235,0.28)] ring-2 ring-primary/25 dark:border-primary/70 dark:bg-slate-900/90 dark:ring-primary/30 md:-translate-y-1 max-md:shadow-[0_14px_34px_-14px_rgba(37,99,235,0.28)]"
                            : isHighlighted
                              ? "border-primary/50 bg-white/88 shadow-[0_16px_42px_-14px_rgba(37,99,235,0.2)] ring-1 ring-primary/20 hover:border-primary/75 hover:bg-white/95 hover:ring-2 hover:ring-primary/25 dark:border-primary/45 dark:bg-slate-900/82 dark:hover:border-primary/70 dark:hover:bg-slate-900/90"
                              : "border-slate-300/75 bg-white/75 shadow-[0_10px_30px_-14px_rgba(15,23,42,0.16)] hover:border-primary/65 hover:bg-white/95 hover:ring-2 hover:ring-primary/20 hover:shadow-[0_20px_48px_-14px_rgba(37,99,235,0.24)] dark:border-white/15 dark:bg-slate-900/70 dark:hover:border-primary/65 dark:hover:bg-slate-900/90 dark:hover:ring-primary/25 max-md:bg-white/85 max-md:dark:bg-slate-900/78",
                        )}
                      >
                        {/* Badge superior (solo md+) */}
                        <div className="mb-4 hidden min-h-6 w-full items-center justify-center gap-1.5 md:flex">
                          {isCurrentStation ? (
                            <TagBadge tone="emerald" icon={Check}>
                              Actual
                            </TagBadge>
                          ) : station.isMainBase ? (
                            <TagBadge tone="sky">Base principal</TagBadge>
                          ) : null}
                        </div>

                        <div className="flex flex-col items-center gap-2.5 max-md:min-w-0 max-md:flex-1 max-md:flex-row max-md:gap-3.5">
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-border/60 bg-background/80 text-primary shadow-2xs max-md:h-11 max-md:w-11 max-md:rounded-xl">
                            <MapPin
                              className="h-6 w-6 max-md:h-5 max-md:w-5"
                              aria-hidden="true"
                            />
                          </div>

                          <div className="space-y-1 max-md:min-w-0 max-md:flex-1 max-md:space-y-0.5">
                            <div className="flex items-center justify-center gap-2 max-md:justify-start">
                              <p className="font-mono text-lg font-bold tracking-wider text-foreground max-md:text-base">
                                {station.cod_iata}
                              </p>
                              <span className="shrink-0 md:hidden">
                                {isCurrentStation ? (
                                  <TagBadge tone="emerald" icon={Check}>
                                    Actual
                                  </TagBadge>
                                ) : station.isMainBase ? (
                                  <TagBadge tone="sky">Base principal</TagBadge>
                                ) : null}
                              </span>
                            </div>
                            <p className="line-clamp-2 text-xs font-medium leading-snug text-foreground/90 max-md:line-clamp-1">
                              {primaryLabel}
                            </p>
                            {secondaryLabel ? (
                              <p className="hidden line-clamp-1 text-xs text-muted-foreground md:block">
                                {secondaryLabel}
                              </p>
                            ) : null}
                          </div>
                        </div>

                        {/* Indicador táctil derecho en móvil */}
                        <span className="flex shrink-0 items-center text-muted-foreground md:hidden">
                          {isCurrentStation ? (
                            <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <ArrowRight className="h-4 w-4" />
                          )}
                        </span>

                        {/* Pie informativo (solo md+) */}
                        <div className="mt-5 hidden w-full items-center justify-center pt-1 md:flex">
                          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors group-hover:text-foreground">
                            {isCurrentStation
                              ? "Mantener estación"
                              : phase.fromCompanyStep
                                ? "Ingresar aquí"
                                : "Cambiar a esta estación"}
                            {!isCurrentStation && (
                              <ArrowRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
                            )}
                          </span>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              <p className="mt-2 hidden text-xs text-slate-600 dark:text-slate-300 pointer-fine:md:block">
                Use las flechas para recorrer o presione Esc para cancelar.
              </p>
            </motion.div>
          )}

          {phase.kind === "committing" && (
            <FlightArcTransition phase={phase} reducedMotion={reducedMotion} />
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}

// Parámetros geométricos de la curva parabólica de vuelo (despegue -> crucero -> aterrizaje).
// M 20 68 Q 150 -8 280 68
const ARC_P0 = { x: 20, y: 68 };
const ARC_P1 = { x: 150, y: -8 };
const ARC_P2 = { x: 280, y: 68 };
const ARC_PATH = `M ${ARC_P0.x} ${ARC_P0.y} Q ${ARC_P1.x} ${ARC_P1.y} ${ARC_P2.x} ${ARC_P2.y}`;

interface ArcSample {
  s: number;
  x: number;
  y: number;
  angle: number;
}

// Tabla precalculada de longitud de arco (64 tramos): garantiza que el avión y
// la estela punteada avancen a velocidad lineal exacta y coincidan al píxel.
const { ARC_SAMPLES, ARC_TOTAL_LENGTH } = (() => {
  const steps = 64;
  const raw: { x: number; y: number; angle: number; dist: number }[] = [];
  let total = 0;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const x = u * u * ARC_P0.x + 2 * u * t * ARC_P1.x + t * t * ARC_P2.x;
    const y = u * u * ARC_P0.y + 2 * u * t * ARC_P1.y + t * t * ARC_P2.y;
    const dx = 2 * u * (ARC_P1.x - ARC_P0.x) + 2 * t * (ARC_P2.x - ARC_P1.x);
    const dy = 2 * u * (ARC_P1.y - ARC_P0.y) + 2 * t * (ARC_P2.y - ARC_P1.y);
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;

    if (i > 0) {
      const prev = raw[i - 1];
      total += Math.hypot(x - prev.x, y - prev.y);
    }
    raw.push({ x, y, angle, dist: total });
  }

  const samples: ArcSample[] = raw.map((p) => ({
    s: total > 0 ? p.dist / total : 0,
    x: p.x,
    y: p.y,
    angle: p.angle,
  }));

  return { ARC_SAMPLES: samples, ARC_TOTAL_LENGTH: total };
})();

/** Interpola posición y tangente exacta en función de la fracción real de recorrido `s ∈ [0, 1]`. */
function sampleArcAtFraction(s: number): {
  x: number;
  y: number;
  angle: number;
} {
  const clamped = Math.min(1, Math.max(0, s));
  let lo = 0;
  let hi = ARC_SAMPLES.length - 1;

  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (ARC_SAMPLES[mid].s <= clamped) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const a = ARC_SAMPLES[lo];
  const b = ARC_SAMPLES[hi];
  const span = b.s - a.s;
  const f = span > 0 ? (clamped - a.s) / span : 0;

  return {
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    angle: a.angle + (b.angle - a.angle) * f,
  };
}

/**
 * Transición de vuelo en arco estilo ruta aeronáutica: el avión despega desde
 * el origen, describe un arco dejando una estela punteada detrás y aterriza en
 * el destino cuando la nueva vista y sus datos están listos.
 */
function FlightArcTransition({
  phase,
  reducedMotion,
}: {
  phase: Extract<OverlayPhase, { kind: "committing" }>;
  reducedMotion: boolean;
}) {
  const {
    originCompany,
    originStation,
    targetCompany,
    targetStation,
    isCompanyChange,
    landed,
  } = phase;

  const maskId = useId();
  const planeGroupRef = useRef<SVGGElement>(null);
  const trailMaskPathRef = useRef<SVGPathElement>(null);

  const rawProgress = useMotionValue(0);
  const smoothProgress = useSpring(rawProgress, {
    stiffness: 62,
    damping: 20,
    mass: 0.8,
  });

  // Actualización directa en SVG a 60fps: 0 re-renders, rotación exacta sobre (0,0)
  // y sincronización exacta entre la cola del avión y la estela punteada.
  const applyFrame = useCallback((progress: number) => {
    const s = Math.min(1, Math.max(0, progress));
    const { x, y, angle } = sampleArcAtFraction(s);

    // La estela termina justo detrás de la cola del avión (evita sobresalir por la nariz).
    const trailFraction = s >= 0.98 ? 1 : Math.max(0, s - 0.032);
    if (trailMaskPathRef.current) {
      trailMaskPathRef.current.style.strokeDashoffset = `${ARC_TOTAL_LENGTH * (1 - trailFraction)}`;
    }

    // Aparición suave al despegar (0 -> 0.06) y repliegue al tocar el punto destino (0.94 -> 1).
    let opacity = 1;
    let scale = 1;
    if (s < 0.06) {
      const k = s / 0.06;
      opacity = k;
      scale = 0.78 + 0.22 * k;
    } else if (s > 0.94) {
      const k = (1 - s) / 0.06;
      opacity = k;
      scale = 0.74 + 0.26 * k;
    }

    if (planeGroupRef.current) {
      planeGroupRef.current.setAttribute(
        "transform",
        `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angle.toFixed(2)}) scale(${scale.toFixed(3)})`,
      );
      planeGroupRef.current.style.opacity = opacity.toFixed(3);
    }
  }, []);

  useMotionValueEvent(smoothProgress, "change", applyFrame);

  // Posiciona el primer frame antes de iniciar el vuelo.
  useEffect(() => {
    applyFrame(smoothProgress.get());
  }, [applyFrame, smoothProgress]);

  // Avance fluido asintótico durante el vuelo; al aterrizar completa suavemente hasta 1.
  useEffect(() => {
    if (reducedMotion) {
      const target = landed ? 1 : 0.55;
      rawProgress.jump(target);
      smoothProgress.jump(target);
      applyFrame(target);
      return;
    }

    if (landed) {
      rawProgress.set(1);
      return;
    }

    rawProgress.set(0.26);
    const timer = window.setInterval(() => {
      const current = rawProgress.get();
      if (current >= 0.84) {
        window.clearInterval(timer);
        return;
      }
      const step = Math.max(0.014, (0.86 - current) * 0.16);
      rawProgress.set(Math.min(0.84, current + step));
    }, 105);

    return () => window.clearInterval(timer);
  }, [applyFrame, landed, rawProgress, reducedMotion, smoothProgress]);

  const originCode = isCompanyChange
    ? originCompany.acronym || originCompany.name.slice(0, 3).toUpperCase()
    : originStation?.cod_iata || "---";

  const targetCode = isCompanyChange
    ? targetCompany.acronym || targetCompany.name.slice(0, 3).toUpperCase()
    : targetStation.cod_iata;

  return (
    <motion.div
      key="phase-committing"
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
      animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
      transition={{ duration: reducedMotion ? 0.14 : 0.26, ease: EASE_OUT }}
      className="flex w-full max-w-lg flex-col items-center rounded-3xl border border-slate-300/75 bg-white/88 px-4 py-6 text-center shadow-[0_24px_60px_-16px_rgba(15,23,42,0.25)] ring-1 ring-inset ring-white/75 backdrop-blur-xl sm:px-8 sm:py-7 dark:border-white/15 dark:bg-slate-900/85 dark:ring-white/10"
    >
      {/* Escena de ruta: origen + arco parabólico con avión y estela punteada + destino */}
      <div className="flex w-full items-center justify-between gap-1.5 sm:gap-3">
        {/* Nodo origen */}
        <div className="flex w-14 shrink-0 flex-col items-center gap-1.5 opacity-65 sm:w-22 sm:gap-2">
          {isCompanyChange ? (
            <CompanyLogoEmblem company={originCompany} size="md" />
          ) : (
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border/75 bg-card text-muted-foreground shadow-xs sm:h-13 sm:w-13 sm:rounded-2xl">
              <MapPin
                className="h-4.5 w-4.5 sm:h-5 sm:w-5"
                aria-hidden="true"
              />
            </div>
          )}
          <span className="max-w-full truncate font-mono text-xs font-semibold tracking-wider text-muted-foreground">
            {originCode}
          </span>
        </div>

        {/* Arco SVG con estela punteada y avión tangencial */}
        <div className="relative -mt-5 flex-1 sm:-mt-6">
          <svg
            viewBox="0 0 300 84"
            className="h-18 w-full overflow-visible sm:h-22"
            aria-hidden="true"
          >
            <defs>
              <mask id={maskId}>
                <path
                  ref={trailMaskPathRef}
                  d={ARC_PATH}
                  fill="none"
                  stroke="white"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={ARC_TOTAL_LENGTH}
                  strokeDashoffset={ARC_TOTAL_LENGTH}
                />
              </mask>
            </defs>

            {/* Ruta tenue anticipada */}
            <path
              d={ARC_PATH}
              fill="none"
              className="stroke-border"
              strokeWidth="1.5"
              strokeDasharray="3 7"
              strokeLinecap="round"
              strokeOpacity="0.6"
            />

            {/* Estela punteada que deja el avión a su paso */}
            <path
              d={ARC_PATH}
              fill="none"
              mask={`url(#${maskId})`}
              className={cn(
                "transition-colors duration-300",
                landed ? "stroke-emerald-500" : "stroke-primary",
              )}
              strokeWidth="2.25"
              strokeDasharray="5 6"
              strokeLinecap="round"
            />

            {/* Punto de despegue */}
            <circle
              cx={ARC_P0.x}
              cy={ARC_P0.y}
              r="3.5"
              className="fill-muted-foreground/45"
            />

            {/* Punto de aterrizaje */}
            <circle
              cx={ARC_P2.x}
              cy={ARC_P2.y}
              r={landed ? "4.5" : "3.5"}
              className={cn(
                "transition-all duration-300",
                landed ? "fill-emerald-500" : "fill-primary/40",
              )}
            />

            {/* Silueta de avión centrada en (0,0) y orientada a 0° siguiendo la tangente exacta */}
            <g
              ref={planeGroupRef}
              transform={`translate(${ARC_P0.x} ${ARC_P0.y})`}
              style={{ opacity: 0 }}
            >
              <path
                d="M 11 0 C 11 -1.1 9.6 -1.9 7.2 -1.9 L 2.2 -1.9 L -2.6 -9.4 L -5.0 -9.4 L -2.2 -1.9 L -6.8 -1.9 L -8.8 -4.8 L -10.5 -4.8 L -9.3 -0.9 L -10.2 0 L -9.3 0.9 L -10.5 4.8 L -8.8 4.8 L -6.8 1.9 L -2.2 1.9 L -5.0 9.4 L -2.6 9.4 L 2.2 1.9 L 7.2 1.9 C 9.6 1.9 11 1.1 11 0 Z"
                className={cn(
                  "transition-colors duration-300 drop-shadow-xs",
                  landed ? "fill-emerald-500" : "fill-primary",
                )}
              />
            </g>
          </svg>
        </div>

        {/* Nodo destino */}
        <div className="flex w-14 shrink-0 flex-col items-center gap-1.5 sm:w-22 sm:gap-2">
          <motion.div
            animate={landed ? { scale: [1, 1.07, 1] } : { scale: 1 }}
            transition={{ duration: 0.28, ease: EASE_OUT }}
            className={cn(
              "relative rounded-xl transition-all duration-300 sm:rounded-2xl",
              landed
                ? "ring-2 ring-emerald-500/50 shadow-lg shadow-emerald-500/15"
                : "ring-1 ring-primary/30 shadow-md shadow-primary/10",
            )}
          >
            {isCompanyChange ? (
              <CompanyLogoEmblem company={targetCompany} size="md" />
            ) : (
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary/40 bg-card text-primary shadow-xs sm:h-13 sm:w-13 sm:rounded-2xl">
                <MapPin
                  className="h-4.5 w-4.5 sm:h-5 sm:w-5"
                  aria-hidden="true"
                />
              </div>
            )}
          </motion.div>
          <span className="max-w-full truncate font-mono text-xs font-bold tracking-wider text-foreground">
            {targetCode}
          </span>
        </div>
      </div>

      {/* Destino y estación asignada */}
      <div className="mt-4 flex flex-col items-center">
        <p className="text-base font-semibold tracking-tight text-foreground">
          {targetCompany.name}
        </p>

        <span className="mt-1.5 inline-flex max-w-full items-center gap-1.5 rounded-full border border-border/80 bg-card px-3 py-1 text-xs font-medium text-foreground shadow-2xs">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span className="truncate">
            Estación {targetStation.cod_iata}
            {targetStation.name?.trim()
              ? ` · ${targetStation.name.trim()}`
              : ""}
          </span>
        </span>
      </div>

      {/* Estado sobrio sin barra de carga */}
      <div className="mt-4 flex min-h-5 items-center justify-center text-xs font-medium">
        <AnimatePresence mode="wait" initial={false}>
          {landed ? (
            <motion.span
              key="status-landed"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: EASE_OUT }}
              className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400"
            >
              <Check className="h-3.5 w-3.5" />
              Entorno listo
            </motion.span>
          ) : (
            <motion.span
              key="status-flying"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="text-muted-foreground"
            >
              {isCompanyChange
                ? "Preparando su panel en el nuevo entorno…"
                : "Actualizando estación activa…"}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
