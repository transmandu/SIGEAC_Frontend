"use client";

import { useMemo } from "react";
import { useTheme } from "next-themes";
import { AlertTriangle, BarChart3, PieChart } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { PieChartComponent } from "@/components/charts/PieChartComponent";
import { EmptyState } from "@/components/misc/EmptyState";
import { TagBadge } from "@/components/misc/TagBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const OPEN_COLOR = "#10b981";
const CLOSED_COLOR = "#64748b";

const surfaceCardClass =
  "rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60";

interface CourseStatsChartsProps {
  openCount: number;
  closedCount: number;
  totalCount: number;
  openRate: number;
  closeRate: number;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

export function CourseStatsCharts({
  openCount,
  closedCount,
  totalCount,
  openRate,
  closeRate,
  isLoading,
  isError,
  onRetry,
}: CourseStatsChartsProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const axisColor = isDark ? "#94a3b8" : "#64748b";
  const gridColor = isDark ? "#334155" : "#e2e8f0";

  const barChartData = useMemo(
    () =>
      totalCount === 0
        ? []
        : [
            { name: "Abiertos", total: openCount, color: OPEN_COLOR },
            { name: "Cerrados", total: closedCount, color: CLOSED_COLOR },
          ],
    [openCount, closedCount, totalCount],
  );

  const pieChartData = useMemo(
    () =>
      totalCount === 0
        ? []
        : [
            { name: "Abiertos", value: openCount },
            { name: "Cerrados", value: closedCount },
          ],
    [openCount, closedCount, totalCount],
  );

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <section
        data-tour="estadisticas-barras"
        className={cn(surfaceCardClass, "flex flex-col overflow-hidden")}
      >
        <div className="flex items-center justify-between gap-2 border-b border-border/60 bg-muted/30 px-4 py-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="size-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold text-foreground">
              Comparativa por estado
            </h2>
          </div>
          {totalCount > 0 && (
            <TagBadge tone="slate" className="tabular-nums">
              {totalCount} {totalCount === 1 ? "curso" : "cursos"}
            </TagBadge>
          )}
        </div>

        <div className="flex flex-1 flex-col items-center justify-center p-5">
          {isLoading ? (
            <Skeleton className="h-60 w-full rounded-lg motion-reduce:animate-none" />
          ) : isError ? (
            <EmptyState
              icon={AlertTriangle}
              tone="error"
              title="Error al cargar estadísticas"
              description="No se pudieron obtener los indicadores del periodo seleccionado."
              className="py-8"
              action={
                <Button variant="outline" size="sm" onClick={onRetry}>
                  Reintentar
                </Button>
              }
            />
          ) : barChartData.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={barChartData}
                  margin={{ top: 12, right: 20, left: 0, bottom: 4 }}
                  barSize={56}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke={gridColor}
                  />
                  <XAxis
                    dataKey="name"
                    stroke={axisColor}
                    tick={{ fontSize: 12 }}
                    tickLine={false}
                    axisLine={{ stroke: gridColor }}
                  />
                  <YAxis
                    allowDecimals={false}
                    stroke={axisColor}
                    tick={{ fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                    width={36}
                  />
                  <Tooltip
                    cursor={{
                      fill: isDark
                        ? "rgba(148, 163, 184, 0.08)"
                        : "rgba(15, 23, 42, 0.04)",
                    }}
                    contentStyle={{
                      backgroundColor: isDark ? "#0f172a" : "#ffffff",
                      border: `1px solid ${gridColor}`,
                      borderRadius: "10px",
                      fontSize: "12px",
                      boxShadow: "0 8px 24px -8px rgba(0, 0, 0, 0.16)",
                    }}
                    formatter={(value) => [
                      `${value} ${Number(value) === 1 ? "curso" : "cursos"}`,
                      "Cantidad",
                    ]}
                  />
                  <Bar dataKey="total" radius={[8, 8, 0, 0]}>
                    {barChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={BarChart3}
              title="Sin datos en este periodo"
              description="No hay cursos registrados en el rango de fechas seleccionado."
              className="py-10"
            />
          )}
        </div>
      </section>

      <section
        data-tour="estadisticas-pastel"
        className={cn(surfaceCardClass, "flex flex-col overflow-hidden")}
      >
        <div className="flex items-center justify-between gap-2 border-b border-border/60 bg-muted/30 px-4 py-3">
          <div className="flex items-center gap-2">
            <PieChart className="size-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold text-foreground">
              Distribución porcentual
            </h2>
          </div>
          {totalCount > 0 && (
            <div className="flex items-center gap-3 text-xs tabular-nums text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-emerald-500" />
                {openRate}%
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-slate-500" />
                {closeRate}%
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col items-center justify-center p-5">
          {isLoading ? (
            <Skeleton className="h-60 w-full rounded-lg motion-reduce:animate-none" />
          ) : isError ? (
            <EmptyState
              icon={AlertTriangle}
              tone="error"
              title="Error al cargar distribución"
              description="No se pudieron obtener los porcentajes del periodo seleccionado."
              className="py-8"
              action={
                <Button variant="outline" size="sm" onClick={onRetry}>
                  Reintentar
                </Button>
              }
            />
          ) : pieChartData.length > 0 ? (
            <PieChartComponent
              data={pieChartData}
              title=""
              height={256}
              colors={[OPEN_COLOR, CLOSED_COLOR]}
            />
          ) : (
            <EmptyState
              icon={PieChart}
              title="Sin datos en este periodo"
              description="No hay cursos registrados en el rango de fechas seleccionado."
              className="py-10"
            />
          )}
        </div>
      </section>
    </div>
  );
}
