"use client";

import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type ElementRef,
} from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

/**
 * Pestañas del sistema: una barra centrada con píldora blanca deslizante con
 * borde del color primario bajo la pestaña activa.
 *
 * Dos niveles: `md` para las pestañas principales de una pantalla o diálogo y
 * `sm` para un segundo nivel (filtros de estado/categoría). En escritorio
 * ancho (`lg:`) mantiene la escalera de anchos (`85%` → `91%`); en pantallas
 * medianas y móviles aprovecha todo el ancho en una sola línea deslizable con
 * degradado y flechas laterales cuando las opciones desbordan, sin partirse en
 * sub-filas irregulares.
 */

const SegmentedContext = createContext<string>("");

interface ListContextValue {
  size: "md" | "sm";
}

const ListContext = createContext<ListContextValue>({ size: "md" });

type TabsRootProps = ComponentPropsWithoutRef<typeof Tabs>;

export function SegmentedTabs({
  value,
  defaultValue,
  onValueChange,
  className,
  ...props
}: TabsRootProps) {
  const [inner, setInner] = useState(defaultValue ?? "");
  const current = value ?? inner;

  return (
    <SegmentedContext.Provider value={current}>
      <Tabs
        value={current}
        onValueChange={(next) => {
          setInner(next);
          onValueChange?.(next);
        }}
        className={cn("w-full", className)}
        {...props}
      />
    </SegmentedContext.Provider>
  );
}

interface IndicatorBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface OverflowState {
  hasOverflow: boolean;
  canScrollLeft: boolean;
  canScrollRight: boolean;
}

const NO_OVERFLOW: OverflowState = {
  hasOverflow: false,
  canScrollLeft: false,
  canScrollRight: false,
};

/**
 * Separa márgenes externos (`m-*`, `mt-*`, `mb-*`, `my-*`) que pertenecen al
 * riel exterior de las clases internas del flex (`max-sm:flex-col`, etc.).
 */
function splitOuterMargins(className?: string): {
  outer: string;
  inner: string;
} {
  if (!className) return { outer: "", inner: "" };
  const outer: string[] = [];
  const inner: string[] = [];

  for (const token of className.split(/\s+/)) {
    if (!token) continue;
    if (/^(?:[a-z-]+:)?-?m[tbxy]?-/.test(token)) {
      outer.push(token);
    } else {
      inner.push(token);
    }
  }

  return { outer: outer.join(" "), inner: inner.join(" ") };
}

interface SegmentedTabsListProps extends ComponentPropsWithoutRef<
  typeof TabsList
> {
  size?: "md" | "sm";
}

export const SegmentedTabsList = forwardRef<
  ElementRef<typeof TabsList>,
  SegmentedTabsListProps
>(({ className, size = "md", children, ...props }, ref) => {
  const listRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => listRef.current as HTMLDivElement);

  const current = useContext(SegmentedContext);
  const reduceMotion = useReducedMotion();
  const [box, setBox] = useState<IndicatorBox | null>(null);
  const [snap, setSnap] = useState(true);
  const [overflow, setOverflow] = useState<OverflowState>(NO_OVERFLOW);

  const { outer: outerMarginClass, inner: innerClass } =
    splitOuterMargins(className);

  const updateOverflow = useCallback(() => {
    const list = listRef.current;
    if (!list) return;

    const maxScroll = list.scrollWidth - list.clientWidth;
    const hasOverflow = maxScroll > 2;
    const canScrollLeft = hasOverflow && list.scrollLeft > 2;
    const canScrollRight = hasOverflow && list.scrollLeft < maxScroll - 2;

    setOverflow((prev) =>
      prev.hasOverflow === hasOverflow &&
      prev.canScrollLeft === canScrollLeft &&
      prev.canScrollRight === canScrollRight
        ? prev
        : { hasOverflow, canScrollLeft, canScrollRight },
    );
  }, []);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const measure = (instant: boolean) => {
      const active = list.querySelector<HTMLElement>(
        '[role="tab"][data-state="active"]',
      );
      setSnap(instant);
      setBox(
        active
          ? {
              x: active.offsetLeft,
              y: active.offsetTop,
              width: active.offsetWidth,
              height: active.offsetHeight,
            }
          : null,
      );
      updateOverflow();
    };

    measure(false);

    // Si hay desbordamiento horizontal, trae la pestaña activa al centro del
    // carril para que el usuario siempre vea su selección y las vecinas.
    if (list.scrollWidth - list.clientWidth > 2) {
      const active = list.querySelector<HTMLElement>(
        '[role="tab"][data-state="active"]',
      );
      active?.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        inline: "center",
        block: "nearest",
      });
    }

    const observer = new ResizeObserver(() => measure(true));
    observer.observe(list);
    return () => observer.disconnect();
  }, [current, children, reduceMotion, updateOverflow]);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;

    list.addEventListener("scroll", updateOverflow, { passive: true });
    return () => list.removeEventListener("scroll", updateOverflow);
  }, [updateOverflow]);

  const scrollRail = (direction: -1 | 1) => {
    const list = listRef.current;
    if (!list) return;
    const distance = Math.max(Math.round(list.clientWidth * 0.65), 160);
    list.scrollBy({
      left: direction * distance,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  return (
    <ListContext.Provider value={{ size }}>
      <div
        className={cn(
          "relative mx-auto w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100/60 dark:border-slate-700/60 dark:bg-slate-800/50",
          // Escalera hacia abajo en pantallas amplias; en tablet/móvil ocupa el
          // 100% para evitar recortar espacio útil antes de necesitar scroll.
          size === "md" ? "lg:w-[85%]" : "lg:w-[91%]",
          outerMarginClass,
        )}
      >
        <TabsList
          ref={listRef}
          className={cn(
            "relative flex h-auto w-full flex-nowrap items-center gap-2 overflow-x-auto rounded-none border-0 bg-transparent p-1 text-muted-foreground shadow-none touch-pan-x scrollbar-none [&::-webkit-scrollbar]:hidden",
            overflow.hasOverflow ? "justify-start" : "justify-center",
            innerClass,
          )}
          {...props}
        >
          {box && (
            <motion.span
              aria-hidden
              initial={{ ...box, opacity: 0 }}
              animate={{
                x: box.x,
                y: box.y,
                width: box.width,
                height: box.height,
                opacity: 1,
              }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : {
                      x: snap
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 520, damping: 46 },
                      y: snap
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 520, damping: 46 },
                      width: snap
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 520, damping: 46 },
                      height: { duration: 0 },
                      opacity: { duration: 0.25, ease: "easeOut" },
                    }
              }
              className="pointer-events-none absolute top-0 left-0 rounded-lg border border-primary/30 bg-background shadow-xs dark:bg-slate-900"
            />
          )}
          {children}
        </TabsList>

        {/* Indicadores visuales de desplazamiento: solo aparecen cuando hay
            pestañas ocultas en esa dirección, avisando sin texto que el riel
            se puede deslizar o pulsar. */}
        {overflow.canScrollLeft && (
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center bg-linear-to-r from-slate-100 via-slate-100/90 to-transparent pr-3 pl-1 dark:from-slate-800 dark:via-slate-800/90">
            <button
              type="button"
              tabIndex={-1}
              aria-label="Ver pestañas anteriores"
              onClick={() => scrollRail(-1)}
              className="pointer-events-auto flex size-6 items-center justify-center rounded-md border border-slate-200/80 bg-background/90 text-muted-foreground shadow-xs transition-colors hover:text-foreground active:scale-95 dark:border-slate-700 dark:bg-slate-900/90"
            >
              <ChevronLeft className="size-3.5" />
            </button>
          </div>
        )}

        {overflow.canScrollRight && (
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 flex items-center bg-linear-to-l from-slate-100 via-slate-100/90 to-transparent pr-1 pl-3 dark:from-slate-800 dark:via-slate-800/90">
            <button
              type="button"
              tabIndex={-1}
              aria-label="Ver más pestañas"
              onClick={() => scrollRail(1)}
              className="pointer-events-auto flex size-6 items-center justify-center rounded-md border border-slate-200/80 bg-background/90 text-muted-foreground shadow-xs transition-colors hover:text-foreground active:scale-95 dark:border-slate-700 dark:bg-slate-900/90"
            >
              <ChevronRight className="size-3.5" />
            </button>
          </div>
        )}
      </div>
    </ListContext.Provider>
  );
});
SegmentedTabsList.displayName = "SegmentedTabsList";

export const SegmentedTabsTrigger = forwardRef<
  ElementRef<typeof TabsTrigger>,
  ComponentPropsWithoutRef<typeof TabsTrigger>
>(({ className, children, ...props }, ref) => {
  const { size } = useContext(ListContext);

  return (
    <TabsTrigger
      ref={ref}
      className={cn(
        "relative shrink-0 gap-2 whitespace-nowrap rounded-lg border border-slate-300/50 py-0 text-sm font-medium text-muted-foreground shadow-none transition-colors duration-300 ease-out hover:border-slate-300 hover:text-foreground data-[state=active]:border-transparent data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:shadow-none dark:border-slate-600/40 dark:hover:border-slate-500/60",
        "h-7 max-sm:h-9",
        size === "md" ? "px-4" : "px-3.5",
        className,
      )}
      {...props}
    >
      {children}
    </TabsTrigger>
  );
});
SegmentedTabsTrigger.displayName = "SegmentedTabsTrigger";

export { TabsContent as SegmentedTabsContent };
