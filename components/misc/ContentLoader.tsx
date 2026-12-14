"use client";

import { useEffect, useRef } from "react";
import {
  AnimatePresence,
  motion,
  useIsPresent,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";

import { cn } from "@/lib/utils";

export interface ContentLoaderProps {
  /** Título de la pantalla que se está preparando (p. ej. "Manuales de mantenimiento"). */
  title?: string;
  /** Mensaje personalizado; si se omite se deriva de `title`. */
  label?: string;
  /** Progreso real de queries iniciales (`completed` de `total`). */
  progress?: {
    completed: number;
    total: number;
  };
  /** Al pasar a `true` (o al salir por `AnimatePresence`), completa al 100 % y dibuja el check. */
  done?: boolean;
  /** Variante compacta para diálogos o contenedores parciales (sin ocupar toda la altura del viewport). */
  compact?: boolean;
  className?: string;
}

const RING_SIZE = 64;
const RING_STROKE = 2.5;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/**
 * Cargador interno fluido para el área de contenido (`ContentLayout`,
 * `DashboardLayout` Suspense y `LoadingPage`):
 * - Sin caja ni bordes pesados: anillo SVG con halo suave + barra fina con brillo.
 * - Movimiento continuo (spring + avance asintótico real sobre hitos de queries)
 *   para que nunca avance a saltos ni se quede congelado.
 * - Al terminar la carga real, completa a 100 % en esmeralda y dibuja el check
 *   mientras cede paso al contenido ya armado.
 */
export function ContentLoader({
  title,
  label,
  progress,
  done = false,
  compact = false,
  className,
}: ContentLoaderProps) {
  const isPresent = useIsPresent();
  const prefersReducedMotion = useReducedMotion();
  const isDone = done || !isPresent;

  const percentRef = useRef<HTMLSpanElement>(null);
  const rawProgress = useMotionValue(10);
  const smoothProgress = useSpring(rawProgress, {
    stiffness: 110,
    damping: 24,
    mass: 0.65,
  });

  const barWidth = useTransform(
    smoothProgress,
    (v) => `${Math.min(100, Math.max(0, v))}%`,
  );
  const strokeDashoffset = useTransform(
    smoothProgress,
    (v) => RING_CIRCUMFERENCE * (1 - Math.min(100, Math.max(0, v)) / 100),
  );

  // Actualización a 60 fps directo en el DOM: evita re-renders de React en cada frame.
  useMotionValueEvent(smoothProgress, "change", (latest) => {
    if (percentRef.current) {
      percentRef.current.textContent = `${Math.round(Math.min(100, Math.max(0, latest)))}%`;
    }
  });

  const completed = progress?.completed ?? 0;
  const total = progress?.total ?? 0;

  useEffect(() => {
    if (isDone) {
      rawProgress.set(100);
      return;
    }

    // Hito real según queries completadas + techo asintótico (nunca llega a 100 %
    // hasta que el contenido real termine de cargar).
    const hasSteps = total > 0 && Number.isFinite(completed);
    const milestone = hasSteps
      ? Math.min(90, Math.max(14, Math.round((completed / total) * 88)))
      : 22;
    const ceiling = hasSteps ? Math.min(93, milestone + 14) : 90;

    if (rawProgress.get() < milestone) {
      rawProgress.set(milestone);
    }

    const timer = window.setInterval(() => {
      const current = rawProgress.get();
      if (current >= ceiling) {
        window.clearInterval(timer);
        return;
      }
      const step = Math.max(0.4, (ceiling - current) * 0.14);
      rawProgress.set(Math.min(ceiling, current + step));
    }, 120);

    return () => window.clearInterval(timer);
  }, [isDone, completed, total, rawProgress]);

  const displayLabel =
    label ?? (title ? `Cargando ${title.toLowerCase()}` : "Cargando vista");

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "relative flex w-full flex-col items-center justify-center px-4 select-none",
        compact ? "min-h-48 py-8" : "min-h-[calc(100dvh-11rem)] py-12",
        className,
      )}
    >
      {/* Halo ambiental sutil sin caja ni borde */}
      <motion.div
        aria-hidden
        className={cn(
          "pointer-events-none absolute size-44 rounded-full blur-3xl transition-colors duration-300",
          isDone ? "bg-emerald-500/14" : "bg-primary/10",
        )}
        animate={
          prefersReducedMotion
            ? { scale: 1, opacity: 0.75 }
            : isDone
              ? { scale: 1.15, opacity: 0.9 }
              : { scale: [0.95, 1.08, 0.95], opacity: [0.6, 0.9, 0.6] }
        }
        transition={
          prefersReducedMotion || isDone
            ? { duration: 0.25, ease: "easeOut" }
            : { duration: 2.6, repeat: Infinity, ease: "easeInOut" }
        }
      />

      <div className="relative flex w-full max-w-64 flex-col items-center gap-5">
        {/* Anillo de progreso circular con porcentaje en el centro → check al completar.
            Marcado aria-hidden para no inundar lectores de pantalla a 60 fps. */}
        <div
          aria-hidden="true"
          className="relative grid size-16 place-items-center"
        >
          <svg
            width={RING_SIZE}
            height={RING_SIZE}
            viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
            className="-rotate-90"
          >
            <circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              fill="none"
              strokeWidth={RING_STROKE}
              className="stroke-primary/12 dark:stroke-primary/18"
            />
            <motion.circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              fill="none"
              strokeWidth={RING_STROKE}
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              style={{ strokeDashoffset }}
              className={cn(
                "transition-colors duration-200",
                isDone ? "stroke-emerald-500" : "stroke-primary",
              )}
            />
          </svg>

          <div className="absolute inset-0 grid place-items-center">
            <AnimatePresence mode="wait" initial={false}>
              {isDone ? (
                <motion.svg
                  key="check"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="text-emerald-600 dark:text-emerald-400"
                  initial={{ scale: 0.75, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                >
                  <motion.path
                    d="M5 12.5L9.5 17L19 7.5"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: prefersReducedMotion ? 1 : 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  />
                </motion.svg>
              ) : (
                <motion.span
                  key="percent"
                  ref={percentRef}
                  initial={{ opacity: 0.8 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, scale: 0.75 }}
                  transition={{ duration: 0.12 }}
                  className="text-xs font-semibold tabular-nums text-foreground/85"
                >
                  10%
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Etiqueta + barra fina continua con brillo sutil */}
        <div className="flex w-full flex-col items-center gap-2.5">
          <p className="max-w-full truncate text-xs font-medium tracking-tight text-muted-foreground">
            {isDone ? "Contenido listo" : displayLabel}
          </p>

          <div
            aria-hidden="true"
            className="relative h-1 w-full overflow-hidden rounded-full bg-primary/12 dark:bg-primary/18"
          >
            <motion.div
              className={cn(
                "relative h-full overflow-hidden rounded-full transition-colors duration-200",
                isDone ? "bg-emerald-500" : "bg-primary",
              )}
              style={{ width: barWidth }}
            >
              {!isDone && !prefersReducedMotion && (
                <motion.span
                  aria-hidden
                  className="absolute inset-y-0 w-16 bg-linear-to-r from-transparent via-white/45 to-transparent"
                  initial={{ x: "-100%" }}
                  animate={{ x: "400%" }}
                  transition={{
                    duration: 1.25,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                />
              )}
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
