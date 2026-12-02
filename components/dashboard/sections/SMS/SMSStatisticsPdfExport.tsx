"use client";

import BarChartComponent from "@/components/charts/BarChartComponent";
import MultipleBarChartComponent from "@/components/charts/MultipleBarChartComponent";
import SimpleLineChart from "@/components/charts/SimpleLineChart";
import {
  PieChartComponent,
  DEFAULT_COLORS,
} from "@/components/charts/PieChartComponent";
import DataFilter from "@/components/misc/DataFilter";
import StatisticsReportPdf, {
  type PdfStatisticsChart,
  type PieLegendRow,
} from "@/components/pdf/sms/StatisticsReportPdf";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useGetCourseStats } from "@/hooks/curso/useGetCourseStats";
import { useGetSurveyStatisticsByDateRange } from "@/hooks/sms/survey/useGetSurveyStatisticsByDateRange";
import { useGetTotalDangerIdentificationsCountedByType } from "@/hooks/sms/useGetTotalDangerIdentificationsCountedByType";
import { useGetTotalIdentificationStatsBySourceName } from "@/hooks/sms/useGetTotalIdentificationStatsBySoruceName";
import { useGetTotalIdentificationStatsBySourceType } from "@/hooks/sms/useGetTotalIdentificationStatsBySoruceType";
import { useGetTotalPostRiskCountByDateRange } from "@/hooks/sms/useGetTotalPostRiskByDateRange";
import { useGetReportsNumberByMonth } from "@/hooks/sms/useGetReportsByMonth";
import { useGetTotalReportsCountedByArea } from "@/hooks/sms/useGetTotalReportsCountedByArea";
import { useGetTotalReportsStatsByYear } from "@/hooks/sms/useGetTotalReportsStatsByYear";
import { useGetTotalRiskCountByDateRange } from "@/hooks/sms/useGetTotalRiskByDateRange";
import { captureElementAsPng } from "@/lib/captureElement";
import { GeneralStats, pieChartData } from "@/types";
import { pdf } from "@react-pdf/renderer";
import { format, parseISO, startOfYear } from "date-fns";
import { FileBarChart2, FileDown, Loader2 } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import { companyNow } from "@/lib/date";

const FIXED_STATISTICS: { id: string; label: string }[] = [
  {
    id: "reports-month",
    label: "Reportes de Seguridad Operacional por Mes",
  },
  {
    id: "bar-chart",
    label: "Peligros Identificados vs Gestionados (números y %)",
  },
  {
    id: "bar-chart-pie",
    label: "Peligros Identificados vs Gestionados (%)",
  },
  { id: "type-chart", label: "Número de Reportes vs Tipo de Peligro" },
  { id: "area-chart", label: "Reportes vs Área de Identificación" },
  { id: "pre-risk-pie", label: "Índice de Riesgo Pre-Mitigación" },
  {
    id: "pre-risk-bar",
    label: "Número de Reportes por Índice de Riesgo (Pre)",
  },
  { id: "post-risk-pie", label: "Índice de Riesgo Post-Mitigación" },
  {
    id: "post-risk-bar",
    label: "Número de Reportes por Índice de Riesgo (Post)",
  },
  { id: "source-type", label: "Reportes vs Tipo de Fuente" },
  { id: "source-name", label: "Reportes vs Nombre de Fuente" },
];

const OPTIONAL_STATISTICS: { id: string; label: string }[] = [
  {
    id: "cursos",
    label: "Estadísticas de Cursos (Planificados vs Ejecutados)",
  },
  {
    id: "encuestas",
    label: "Estadísticas de Encuestas (respuestas del periodo)",
  },
];

const CAPTURE_WIDTH = 640;

interface ChartCardConfig {
  id: string;
  label: string;
  isLoading: boolean;
  isError: boolean;
  isEmpty: boolean;
  render: () => ReactNode;
}

const defaultRange = () => ({
  from: format(startOfYear(companyNow()), "yyyy-MM-dd"),
  to: format(companyNow(), "yyyy-MM-dd"),
});

const PIE_STAT_IDS = new Set([
  "bar-chart-pie",
  "pre-risk-pie",
  "post-risk-pie",
]);

const toPieLegend = (data?: pieChartData[]): PieLegendRow[] | undefined =>
  data
    ? data.map((item, index) => {
        const color =
          DEFAULT_COLORS[index % DEFAULT_COLORS.length] || "#94a3b8";
        return {
          name: String(item.name),
          value: Number(item.value) || 0,
          color: color.length > 7 ? color.slice(0, 7) : color,
        };
      })
    : undefined;

const toQuestionChartData = (answers: Record<string, number>): pieChartData[] =>
  Object.entries(answers).map(([name, value]) => ({
    name,
    value: Number(value) || 0,
  }));

const downloadBlob = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

interface SMSStatisticsPdfExportProps {
  companySlug: string;
  locationId: string;
}

export default function SMSStatisticsPdfExport({
  companySlug,
  locationId,
}: SMSStatisticsPdfExportProps) {
  const timeZone = useCompanyTimezone();
  const [range, setRange] = useState(defaultRange);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedFixed, setSelectedFixed] = useState<string[]>(() =>
    FIXED_STATISTICS.map((stat) => stat.id),
  );
  const [selectedOptionals, setSelectedOptionals] = useState<string[]>([]);
  const previewRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const {
    data: barChartData,
    isLoading: isLoadingBarChart,
    isError: isErrorBarChart,
  } = useGetTotalReportsStatsByYear(range.from, range.to, companySlug);

  const {
    data: reportsNumberByMonth,
    isLoading: isLoadingReportsByMonth,
    isError: isErrorReportsByMonth,
  } = useGetReportsNumberByMonth(companySlug, range.from, range.to);

  const {
    data: totalIdentificationData,
    isLoading: isLoadingType,
    isError: isErrorType,
  } = useGetTotalDangerIdentificationsCountedByType(
    range.from,
    range.to,
    companySlug,
  );

  const {
    data: reportsByAreaData,
    isLoading: isLoadingArea,
    isError: isErrorArea,
  } = useGetTotalReportsCountedByArea(range.from, range.to, companySlug);

  const {
    data: totalRiskData,
    isLoading: isLoadingRisk,
    isError: isErrorRisk,
  } = useGetTotalRiskCountByDateRange(range.from, range.to, companySlug);

  const {
    data: totalPostRiskData,
    isLoading: isLoadingPostRisk,
    isError: isErrorPostRisk,
  } = useGetTotalPostRiskCountByDateRange(range.from, range.to, companySlug);

  const {
    data: reportSourceTypeData,
    isLoading: isLoadingSourceType,
    isError: isErrorSourceType,
  } = useGetTotalIdentificationStatsBySourceType(
    range.from,
    range.to,
    companySlug,
  );

  const {
    data: reportSourceNameData,
    isLoading: isLoadingSourceName,
    isError: isErrorSourceName,
  } = useGetTotalIdentificationStatsBySourceName(
    range.from,
    range.to,
    companySlug,
  );

  const {
    data: courseStatsData,
    isLoading: isLoadingCourseStats,
    isError: isErrorCourseStats,
  } = useGetCourseStats(range.from, range.to, locationId, companySlug);

  const surveysSelected = selectedOptionals.includes("encuestas");
  const {
    data: surveyStatsData,
    isLoading: isLoadingSurveyStats,
    isError: isErrorSurveyStats,
  } = useGetSurveyStatisticsByDateRange({
    company: companySlug,
    locationId,
    from: range.from,
    to: range.to,
    enabled: surveysSelected,
  });
  const surveyStats = surveyStatsData?.surveys ?? [];

  const generalStatsEmpty = (data?: GeneralStats) =>
    !!data && !data.open && !data.closed;
  const arrayEmpty = (data?: pieChartData[]) => !data || data.length === 0;

  const identificationPieData =
    barChartData && (barChartData.open || barChartData.closed)
      ? [
          {
            name: "Identificados",
            value:
              barChartData.open_percentage ??
              (barChartData.total > 0
                ? (barChartData.open * 100) / barChartData.total
                : 0),
          },
          {
            name: "Gestionados",
            value:
              barChartData.closed_percentage ??
              (barChartData.total > 0
                ? (barChartData.closed * 100) / barChartData.total
                : 0),
          },
        ]
      : [];

  // Conteos reales (enteros) para la tabla del PDF
  const identificationCountsData =
    barChartData && (barChartData.open || barChartData.closed)
      ? [
          { name: "Identificados", value: barChartData.open },
          { name: "Gestionados", value: barChartData.closed },
        ]
      : [];

  // Filas + total del gráfico mensual (para el % de la tabla del PDF)
  const reportsByMonthRows = (reportsNumberByMonth || []).map((item) => ({
    label: String(item.name),
    value: Number(item.value) || 0,
  }));
  const reportsByMonthTotal = reportsByMonthRows.reduce(
    (acc, row) => acc + row.value,
    0,
  );

  const coursesSelected = selectedOptionals.includes("cursos");

  const coursePieData =
    courseStatsData && (courseStatsData.open || courseStatsData.closed)
      ? [
          { name: "Planificados", value: courseStatsData.open },
          { name: "Ejecutados", value: courseStatsData.closed },
        ]
      : [];

  const toggleFixed = (id: string) => {
    setSelectedFixed((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleOptional = (id: string) => {
    setSelectedOptionals((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const cards: ChartCardConfig[] = [
    {
      id: "reports-month",
      label: "Reportes de Seguridad Operacional por Mes",
      isLoading: isLoadingReportsByMonth,
      isError: isErrorReportsByMonth,
      isEmpty: arrayEmpty(reportsNumberByMonth),
      render: () =>
        reportsNumberByMonth ? (
          <SimpleLineChart
            data={reportsNumberByMonth}
            height={280}
            title="Reportes de Seguridad Operacional"
            lineColor="#0891b2"
            strokeWidth={2}
            lineName="Reportes"
          />
        ) : null,
    },
    {
      id: "bar-chart",
      label: "Peligros Identificados vs Gestionados (números y %)",
      isLoading: isLoadingBarChart,
      isError: isErrorBarChart,
      isEmpty: generalStatsEmpty(barChartData),
      render: () =>
        barChartData ? (
          <BarChartComponent
            data={barChartData}
            title="Peligros Identificados vs Gestionados"
            bar_first_name="Identificados"
            bar_second_name="Gestionados"
            showValueLabels
            forceLight
          />
        ) : null,
    },
    {
      id: "bar-chart-pie",
      label: "Peligros Identificados vs Gestionados (%)",
      isLoading: isLoadingBarChart,
      isError: isErrorBarChart,
      isEmpty: identificationPieData.length === 0,
      render: () =>
        identificationPieData.length > 0 ? (
          <PieChartComponent
            data={identificationPieData}
            title="Peligros Identificados vs Gestionados (%)"
          />
        ) : null,
    },
    {
      id: "type-chart",
      label: "Número de Reportes vs Tipo de Peligro",
      isLoading: isLoadingType,
      isError: isErrorType,
      isEmpty: arrayEmpty(totalIdentificationData),
      render: () =>
        totalIdentificationData ? (
          <MultipleBarChartComponent
            data={totalIdentificationData}
            title="Número de Reportes vs Tipo de Peligro"
            forceLight
          />
        ) : null,
    },
    {
      id: "area-chart",
      label: "Reportes vs Área de Identificación",
      isLoading: isLoadingArea,
      isError: isErrorArea,
      isEmpty: arrayEmpty(reportsByAreaData),
      render: () =>
        reportsByAreaData ? (
          <MultipleBarChartComponent
            data={reportsByAreaData}
            title="Reportes vs Área de Identificación"
            forceLight
          />
        ) : null,
    },
    {
      id: "pre-risk-pie",
      label: "Índice de Riesgo Pre-Mitigación",
      isLoading: isLoadingRisk,
      isError: isErrorRisk,
      isEmpty: arrayEmpty(totalRiskData),
      render: () =>
        totalRiskData ? (
          <PieChartComponent
            data={totalRiskData}
            title="Índice de Riesgo Pre-Mitigación"
          />
        ) : null,
    },
    {
      id: "pre-risk-bar",
      label: "Número de Reportes por Índice de Riesgo (Pre)",
      isLoading: isLoadingRisk,
      isError: isErrorRisk,
      isEmpty: arrayEmpty(totalRiskData),
      render: () =>
        totalRiskData ? (
          <MultipleBarChartComponent
            data={totalRiskData}
            title="Número de Reportes por Índice de Riesgo (Pre)"
            forceLight
          />
        ) : null,
    },
    {
      id: "post-risk-pie",
      label: "Índice de Riesgo Post-Mitigación",
      isLoading: isLoadingPostRisk,
      isError: isErrorPostRisk,
      isEmpty: arrayEmpty(totalPostRiskData),
      render: () =>
        totalPostRiskData ? (
          <PieChartComponent
            data={totalPostRiskData}
            title="Índice de Riesgo Post-Mitigación"
          />
        ) : null,
    },
    {
      id: "post-risk-bar",
      label: "Número de Reportes por Índice de Riesgo (Post)",
      isLoading: isLoadingPostRisk,
      isError: isErrorPostRisk,
      isEmpty: arrayEmpty(totalPostRiskData),
      render: () =>
        totalPostRiskData ? (
          <MultipleBarChartComponent
            data={totalPostRiskData}
            title="Número de Reportes por Índice de Riesgo (Post)"
            forceLight
          />
        ) : null,
    },
    {
      id: "source-type",
      label: "Reportes vs Tipo de Fuente",
      isLoading: isLoadingSourceType,
      isError: isErrorSourceType,
      isEmpty: arrayEmpty(reportSourceTypeData),
      render: () =>
        reportSourceTypeData ? (
          <MultipleBarChartComponent
            data={reportSourceTypeData}
            title="Reportes vs Tipo de Fuente"
            forceLight
          />
        ) : null,
    },
    {
      id: "source-name",
      label: "Reportes vs Nombre de Fuente",
      isLoading: isLoadingSourceName,
      isError: isErrorSourceName,
      isEmpty: arrayEmpty(reportSourceNameData),
      render: () =>
        reportSourceNameData ? (
          <MultipleBarChartComponent
            data={reportSourceNameData}
            title="Reportes vs Nombre de Fuente"
            forceLight
          />
        ) : null,
    },
  ];

  const cardsById = Object.fromEntries(
    cards.map((card) => [card.id, card]),
  ) as Record<string, ChartCardConfig>;

  const selectedCards = cards.filter((card) => selectedFixed.includes(card.id));
  const anyLoading =
    selectedCards.some((card) => card.isLoading) ||
    (coursesSelected && isLoadingCourseStats) ||
    (surveysSelected && isLoadingSurveyStats);
  const anyError =
    selectedCards.some((card) => card.isError) ||
    (coursesSelected && isErrorCourseStats) ||
    (surveysSelected && isErrorSurveyStats);
  const hasSelection = selectedFixed.length > 0 || selectedOptionals.length > 0;
  const canOpen = !anyLoading && !anyError && !isGenerating;
  const canDownload = !anyLoading && !anyError && !isGenerating && hasSelection;

  const handleDateChange = (dateRange?: { from: Date; to: Date }) => {
    if (!dateRange?.from || !dateRange?.to) return;
    setRange({
      from: format(dateRange.from, "yyyy-MM-dd"),
      to: format(dateRange.to, "yyyy-MM-dd"),
    });
  };

  const handleReset = () => setRange(defaultRange());

  const handleDownload = async () => {
    if (isGenerating) return;

    setIsGenerating(true);
    try {
      const charts: PdfStatisticsChart[] = [];
      for (const stat of FIXED_STATISTICS) {
        if (!selectedFixed.includes(stat.id)) continue;
        const element = previewRefs.current[stat.id];
        if (!element) continue;
        const captured = await captureElementAsPng(element);
        let legend: PieLegendRow[] | undefined;
        if (PIE_STAT_IDS.has(stat.id)) {
          if (stat.id === "bar-chart-pie") {
            legend = toPieLegend(identificationCountsData);
          } else if (stat.id === "pre-risk-pie") {
            legend = toPieLegend(totalRiskData);
          } else if (stat.id === "post-risk-pie") {
            legend = toPieLegend(totalPostRiskData);
          }
        }
        charts.push({
          id: stat.id,
          label: stat.label,
          image: captured.dataUrl,
          imageSize: { width: captured.width, height: captured.height },
          stats: stat.id === "bar-chart" ? barChartData : undefined,
          statsRows:
            stat.id === "reports-month" ? reportsByMonthRows : undefined,
          total: stat.id === "reports-month" ? reportsByMonthTotal : undefined,
          legend,
        });
      }
      if (coursesSelected) {
        const courseBarElement = previewRefs.current["cursos-bar"];
        if (courseBarElement && courseStatsData) {
          const captured = await captureElementAsPng(courseBarElement);
          charts.push({
            id: "cursos-bar",
            label: "Planificados vs Ejecutados (Cursos)",
            image: captured.dataUrl,
            imageSize: { width: captured.width, height: captured.height },
            stats: courseStatsData,
            statsRows: [
              { label: "Planificados", value: courseStatsData.open },
              { label: "Ejecutados", value: courseStatsData.closed },
              { label: "Total", value: courseStatsData.total },
            ],
          });
        }
        if (coursePieData.length > 0) {
          const coursePieElement = previewRefs.current["cursos-pie"];
          if (coursePieElement) {
            const captured = await captureElementAsPng(coursePieElement);
            charts.push({
              id: "cursos-pie",
              label: "Porcentaje cursos planificados y ejecutados",
              image: captured.dataUrl,
              imageSize: {
                width: captured.width,
                height: captured.height,
              },
              legend: toPieLegend(coursePieData),
            });
          }
        }
      }

      if (surveysSelected) {
        for (const survey of surveyStats) {
          const surveyLabel = `${survey.survey_number} · ${survey.title}`;

          charts.push({
            id: `survey-${survey.id}-summary`,
            label: `${surveyLabel} (${
              survey.type === "QUIZ" ? "Trivia" : "Encuesta"
            })`,
            summaryRows: [
              {
                label: "Personas que respondieron",
                value: survey.total_respondents,
              },
              {
                label: "Respuestas registradas",
                value: survey.total_answers,
              },
              {
                label: "Preguntas de selección incluidas",
                value: survey.selection_questions,
              },
            ],
            showPercent: false,
          });

          for (const [questionIndex, question] of survey.statistics.entries()) {
            const chartData = toQuestionChartData(question.answers);
            const questionLabel = `${survey.survey_number} · Pregunta ${
              questionIndex + 1
            }: ${question.question}`;

            const barElement =
              previewRefs.current[
                `survey-${survey.id}-q${question.question_id}-bar`
              ];
            if (barElement) {
              const captured = await captureElementAsPng(barElement);
              charts.push({
                id: `survey-${survey.id}-q${question.question_id}-bar`,
                label: questionLabel,
                image: captured.dataUrl,
                imageSize: {
                  width: captured.width,
                  height: captured.height,
                },
                statsRows: chartData.map((item) => ({
                  label: String(item.name),
                  value: Number(item.value) || 0,
                })),
                total: question.total_responses,
              });
            }

            const pieElement =
              previewRefs.current[
                `survey-${survey.id}-q${question.question_id}-pie`
              ];
            if (pieElement) {
              const captured = await captureElementAsPng(pieElement);
              charts.push({
                id: `survey-${survey.id}-q${question.question_id}-pie`,
                label: `${questionLabel} (%)`,
                image: captured.dataUrl,
                imageSize: {
                  width: captured.width,
                  height: captured.height,
                },
                legend: toPieLegend(chartData),
              });
            }
          }
        }
      }

      if (charts.length === 0) return;

      const blob = await pdf(
        <StatisticsReportPdf
          company={companySlug}
          from={range.from}
          to={range.to}
          charts={charts}
          timeZone={timeZone}
        />,
      ).toBlob();
      downloadBlob(
        blob,
        `reporte_estadisticas_sms_${companySlug}_${range.from}_${range.to}.pdf`,
      );
      setDialogOpen(false);
    } finally {
      setIsGenerating(false);
    }
  };

  const periodText = `${format(parseISO(range.from), "dd/MM/yyyy")} - ${format(
    parseISO(range.to),
    "dd/MM/yyyy",
  )}`;

  return (
    <div className="space-y-5">
      {/* Fechas */}
      <div className="flex flex-col items-start gap-1.5">
        <Label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Rango de fechas a consultar
        </Label>
        <DataFilter
          onDateChange={handleDateChange}
          onReset={handleReset}
          initialDate={range}
        />
      </div>

      {/* Acción de reporte */}
      <div className="border border-border/60 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
        <div className="flex items-start gap-3">
          <div className="flex items-center justify-center h-9 w-9 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-500 shrink-0">
            <FileBarChart2 className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold leading-tight">
              Reporte estadístico SMS
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Elegí qué estadísticas incluir en un único PDF para el periodo{" "}
              {periodText}. Las estadísticas opcionales se agregan al final
              desde el diálogo.
            </p>
          </div>
        </div>
        <Button
          onClick={() => setDialogOpen(true)}
          disabled={!canOpen}
          className="gap-2 shrink-0"
        >
          {anyLoading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <FileDown className="size-4" />
          )}
          Generar reporte PDF
        </Button>
      </div>

      {/* Dialog de configuración de descarga */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-130">
          <DialogHeader className="pb-2 border-b border-border/60">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center h-9 w-9 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-500 shrink-0">
                <FileBarChart2 className="h-4 w-4" />
              </div>
              <div>
                <DialogTitle className="text-base font-semibold leading-tight">
                  Descargar reporte estadístico
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  {companySlug} · Periodo {periodText}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-5 py-4 max-h-[420px] overflow-y-auto pr-1">
            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Estadísticas del reporte
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={() =>
                      setSelectedFixed(FIXED_STATISTICS.map((stat) => stat.id))
                    }
                    disabled={isGenerating}
                  >
                    Todas
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={() => setSelectedFixed([])}
                    disabled={isGenerating}
                  >
                    Ninguna
                  </Button>
                </div>
              </div>
              <div className="border border-border/40 rounded-lg divide-y divide-border/30">
                {FIXED_STATISTICS.map((stat) => (
                  <div
                    key={stat.id}
                    className="flex items-center gap-3 px-3 py-2.5"
                  >
                    <Checkbox
                      checked={selectedFixed.includes(stat.id)}
                      onCheckedChange={() => toggleFixed(stat.id)}
                      disabled={isGenerating}
                      aria-label={stat.label}
                    />
                    <span className="text-sm">{stat.label}</span>
                  </div>
                ))}
              </div>
              {selectedFixed.length === 0 && (
                <p className="text-xs text-muted-foreground px-1">
                  No hay estadísticas fijas seleccionadas. El PDF incluirá solo
                  las estadísticas opcionales que marques.
                </p>
              )}
            </section>

            <section className="space-y-2">
              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Otras estadísticas (opcional)
              </span>
              <div className="border border-border/40 rounded-lg divide-y divide-border/30">
                {OPTIONAL_STATISTICS.map((stat) => (
                  <div
                    key={stat.id}
                    className="flex items-center gap-3 px-3 py-2.5"
                  >
                    <Checkbox
                      checked={selectedOptionals.includes(stat.id)}
                      onCheckedChange={() => toggleOptional(stat.id)}
                      disabled={isGenerating}
                      aria-label={stat.label}
                    />
                    <span className="text-sm">{stat.label}</span>
                  </div>
                ))}
              </div>

              {surveysSelected && (
                <div className="rounded-lg border border-border/40 bg-muted/20 px-3 py-2.5 text-xs">
                  {isLoadingSurveyStats ? (
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <Loader2 className="size-3.5 animate-spin" />
                      Buscando encuestas del periodo...
                    </span>
                  ) : isErrorSurveyStats ? (
                    <span className="text-muted-foreground">
                      No se pudieron cargar las encuestas del periodo.
                    </span>
                  ) : surveyStats.length === 0 ? (
                    <span className="text-muted-foreground">
                      No hay encuestas con respuestas en este periodo.
                    </span>
                  ) : (
                    <>
                      <p className="font-medium">
                        {surveyStats.length} encuesta(s) con respuestas en el
                        periodo:
                      </p>
                      <ul className="mt-1 space-y-0.5 text-muted-foreground">
                        {surveyStats.map((survey) => (
                          <li key={survey.id}>
                            {survey.survey_number} · {survey.title} (
                            {survey.total_respondents} respondientes)
                          </li>
                        ))}
                      </ul>
                      <p className="mt-1 text-muted-foreground">
                        Cada encuesta agrega un resumen y dos páginas por
                        pregunta de selección.
                      </p>
                    </>
                  )}
                </div>
              )}

              <p className="text-xs text-muted-foreground px-1">
                Al seleccionar una estadística opcional, las páginas respectivas
                se agregan al final del PDF.
              </p>
            </section>
          </div>

          <div className="flex justify-end gap-3 pt-1 border-t border-border/60">
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
              disabled={isGenerating}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleDownload}
              disabled={!canDownload}
              className="gap-2"
            >
              {isGenerating ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <FileDown className="size-4" />
              )}
              {isGenerating ? "Generando..." : "Descargar PDF"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Contenedor oculto para capturar los gráficos */}
      <div
        className="fixed -top-[9999px] -left-[9999px] pointer-events-none"
        aria-hidden="true"
      >
        <div style={{ width: CAPTURE_WIDTH }} className="space-y-4">
          {FIXED_STATISTICS.map((stat) => {
            const card = cardsById[stat.id];
            const ready =
              card && !card.isLoading && !card.isError && !card.isEmpty;
            return (
              <div
                key={stat.id}
                ref={(element) => {
                  previewRefs.current[stat.id] = element;
                }}
                className="bg-white"
              >
                {ready ? (
                  card.render()
                ) : (
                  <div className="h-70 flex items-center justify-center">
                    <p className="text-sm text-slate-500">
                      {card?.isError
                        ? "No se pudieron cargar los datos."
                        : "No hay datos para mostrar."}
                    </p>
                  </div>
                )}
              </div>
            );
          })}

          {coursesSelected && (
            <>
              <div
                ref={(element) => {
                  previewRefs.current["cursos-bar"] = element;
                }}
                className="bg-white"
              >
                {!isLoadingCourseStats &&
                !isErrorCourseStats &&
                courseStatsData ? (
                  <BarChartComponent
                    data={courseStatsData}
                    title="Planificados vs Ejecutados"
                    bar_first_name="Planificados"
                    bar_second_name="Ejecutados"
                    showValueLabels
                    forceLight
                  />
                ) : (
                  <div className="h-70 flex items-center justify-center">
                    <p className="text-sm text-slate-500">
                      {isErrorCourseStats
                        ? "No se pudieron cargar los datos."
                        : "No hay datos para mostrar."}
                    </p>
                  </div>
                )}
              </div>
              <div
                ref={(element) => {
                  previewRefs.current["cursos-pie"] = element;
                }}
                className="bg-white"
              >
                {coursePieData.length > 0 ? (
                  <PieChartComponent
                    data={coursePieData}
                    title="Porcentaje cursos planificados y ejecutados"
                  />
                ) : (
                  <div className="h-70 flex items-center justify-center">
                    <p className="text-sm text-slate-500">
                      No hay datos para mostrar.
                    </p>
                  </div>
                )}
              </div>
            </>
          )}

          {surveysSelected &&
            !isLoadingSurveyStats &&
            !isErrorSurveyStats &&
            surveyStats.map((survey) => (
              <div key={survey.id}>
                {survey.statistics.map((question) => {
                  const chartData = toQuestionChartData(question.answers);

                  return (
                    <div key={question.question_id}>
                      <div
                        ref={(element) => {
                          previewRefs.current[
                            `survey-${survey.id}-q${question.question_id}-bar`
                          ] = element;
                        }}
                        className="bg-white"
                      >
                        <MultipleBarChartComponent
                          data={chartData}
                          title={question.question}
                          forceLight
                        />
                      </div>
                      <div
                        ref={(element) => {
                          previewRefs.current[
                            `survey-${survey.id}-q${question.question_id}-pie`
                          ] = element;
                        }}
                        className="bg-white"
                      >
                        <PieChartComponent
                          data={chartData}
                          title={question.question}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
