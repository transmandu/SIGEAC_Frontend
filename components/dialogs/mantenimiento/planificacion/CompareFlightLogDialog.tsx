"use client";

import {
  type FlightLogCompareDiscrepancy,
  type FlightLogCompareReport,
  type FlightLogDiscrepancyStatus,
  useCompareFlightLog,
  useFixFlightLog,
} from "@/actions/mantenimiento/planificacion/vuelos/compare";
import { type FlightLogRowError } from "@/actions/mantenimiento/planificacion/vuelos/import";
import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useActionDialog } from "@/hooks/helpers/use-action-dialog";
import { useGetMaintenanceAircrafts } from "@/hooks/mantenimiento/planificacion/useGetMaintenanceAircrafts";
import { formatNumber } from "@/lib/formatNumber";
import { notifyError } from "@/lib/notify-error";
import { formatDate } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import { isAxiosError } from "axios";
import {
  AlertTriangle,
  CheckCircle2,
  FileSearch,
  FileSpreadsheet,
  Loader2,
  Wrench,
} from "lucide-react";
import { Fragment, useState } from "react";
import { toast } from "sonner";

const fmt3 = (value: number | null | undefined) =>
  formatNumber(value, { minDecimals: 0, maxDecimals: 3, fallback: "—" });

const fmtDiff = (value: number) => {
  if (value === 0) return "0";
  return `${value > 0 ? "+" : ""}${fmt3(value)}`;
};

const STATUS_META: Record<
  FlightLogDiscrepancyStatus,
  { label: string; variant: "destructive" | "secondary" | "outline" }
> = {
  MISMATCH: { label: "Difiere", variant: "destructive" },
  MISSING_IN_SYSTEM: { label: "Falta en sistema", variant: "secondary" },
  ONLY_IN_SYSTEM: { label: "Solo en sistema", variant: "outline" },
};

interface ServerFailure {
  message: string;
  rows: FlightLogRowError[];
  total: number;
}

const readFailure = (error: unknown): ServerFailure | null => {
  if (!isAxiosError(error) || error.response?.status !== 422) return null;

  const data = error.response.data ?? {};
  const rows: FlightLogRowError[] = Array.isArray(data.errors)
    ? data.errors
    : [];
  const fileMessage: string | undefined =
    data.errors?.file?.[0] ?? (rows.length ? undefined : data.message);

  if (!rows.length && !fileMessage) return null;

  return {
    message: rows.length
      ? (data.message ?? "El archivo tiene filas con errores.")
      : fileMessage!,
    rows,
    total: data.errors_total ?? rows.length,
  };
};

interface CompareFlightLogDialogProps {
  defaultAircraftId?: string;
}

export function CompareFlightLogDialog({
  defaultAircraftId,
}: CompareFlightLogDialogProps) {
  const { selectedCompany } = useCompanyStore();
  const { data: aircrafts } = useGetMaintenanceAircrafts(selectedCompany?.slug);
  const { compareFlightLog } = useCompareFlightLog();
  const { fixFlightLog } = useFixFlightLog();

  const [aircraftId, setAircraftId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [report, setReport] = useState<FlightLogCompareReport | null>(null);
  const [failure, setFailure] = useState<ServerFailure | null>(null);
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [editReason, setEditReason] = useState("");

  const reset = () => {
    setAircraftId("");
    setFile(null);
    setReport(null);
    setFailure(null);
    setSelectedDates([]);
    setEditReason("");
  };

  const [open, setOpen] = useActionDialog("comparar-bitacora");

  const handleOpenChange = (next: boolean) => {
    if (!next) reset();
    setOpen(next);
  };

  const selectedAircraft = aircrafts?.find(
    (a) => String(a.id) === (aircraftId || defaultAircraftId),
  );
  const effectiveAircraftId = aircraftId || defaultAircraftId || "";
  const isBusy = compareFlightLog.isPending || fixFlightLog.isPending;

  const syncAutoFixSelection = (nextReport: FlightLogCompareReport) => {
    setSelectedDates(
      nextReport.discrepancies.filter((d) => d.can_auto_fix).map((d) => d.date),
    );
  };

  const handleCompare = async () => {
    if (!selectedCompany?.slug || !selectedAircraft || !file) return;

    setFailure(null);
    try {
      const res = await compareFlightLog.mutateAsync({
        company: selectedCompany.slug,
        acronym: selectedAircraft.acronym,
        file,
      });
      setReport(res.report);
      syncAutoFixSelection(res.report);
    } catch (error) {
      const parsed = readFailure(error);
      if (parsed) {
        setFailure(parsed);
        setReport(null);
      } else {
        notifyError(error, { action: "comparar el historial de vuelos" });
      }
    }
  };

  const handleApplyFixes = async () => {
    if (
      !selectedCompany?.slug ||
      !selectedAircraft ||
      !file ||
      !selectedDates.length
    ) {
      return;
    }

    try {
      const res = await fixFlightLog.mutateAsync({
        company: selectedCompany.slug,
        acronym: selectedAircraft.acronym,
        file,
        dates: selectedDates,
        editReason,
      });
      setReport(res.report);
      syncAutoFixSelection(res.report);
      toast.success(res.message);
    } catch (error) {
      notifyError(error, { action: "aplicar las correcciones de vuelos" });
    }
  };

  const toggleDate = (date: string, checked: boolean) => {
    setSelectedDates((prev) =>
      checked ? [...prev, date] : prev.filter((d) => d !== date),
    );
  };

  const autoFixableDates = (report?.discrepancies ?? [])
    .filter((d) => d.can_auto_fix)
    .map((d) => d.date);
  const allAutoFixSelected =
    autoFixableDates.length > 0 &&
    autoFixableDates.every((d) => selectedDates.includes(d));

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <ActionTriggerButton variant="outline" className="h-8 border-dashed">
          <FileSearch className="mr-2 h-4 w-4" />
          Comparar con Excel
        </ActionTriggerButton>
      </DialogTrigger>

      <FormDialogContent
        icon={FileSearch}
        title="Comparar vuelos con Excel"
        description="Verifica día a día si las horas y ciclos cargados en el sistema coinciden con el Excel (sumando vuelos múltiples del mismo día a 3 decimales)."
        className="sm:max-w-4xl"
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="compare-aircraft">Aeronave</Label>
              <Select
                value={effectiveAircraftId}
                onValueChange={(value) => {
                  setAircraftId(value);
                  setReport(null);
                  setFailure(null);
                }}
                disabled={isBusy}
              >
                <SelectTrigger id="compare-aircraft">
                  <SelectValue placeholder="Seleccione la aeronave..." />
                </SelectTrigger>
                <SelectContent>
                  {(aircrafts ?? []).map((aircraft) => (
                    <SelectItem key={aircraft.id} value={String(aircraft.id)}>
                      {aircraft.acronym}
                      {aircraft.model ? ` — ${aircraft.model}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="compare-file">Archivo Excel / CSV</Label>
              <Input
                id="compare-file"
                type="file"
                accept=".xlsx,.xls,.csv"
                disabled={isBusy}
                onChange={(e) => {
                  setFile(e.target.files?.[0] ?? null);
                  setReport(null);
                  setFailure(null);
                }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <FileSpreadsheet className="size-3.5 shrink-0" />
              Mismo formato que la importación: Fecha, Hora y Ciclo.
            </p>
            <Button
              type="button"
              onClick={handleCompare}
              disabled={!selectedAircraft || !file || isBusy}
            >
              {compareFlightLog.isPending ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Comparando...
                </>
              ) : (
                <>
                  <FileSearch className="mr-2 size-4" />
                  Comparar
                </>
              )}
            </Button>
          </div>

          {failure && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>{failure.message}</AlertTitle>
              {failure.rows.length > 0 && (
                <AlertDescription>
                  <ul className="mt-2 max-h-40 list-disc space-y-0.5 overflow-y-auto pl-5 text-xs">
                    {failure.rows.map((err, i) => (
                      <li key={i}>
                        Fila {err.row}: {err.message}
                      </li>
                    ))}
                  </ul>
                </AlertDescription>
              )}
            </Alert>
          )}

          {report && (
            <div className="space-y-4">
              <Alert variant={report.matches ? "default" : "destructive"}>
                {report.matches ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <AlertTriangle className="h-4 w-4" />
                )}
                <AlertTitle>
                  {report.matches
                    ? "Los valores del Excel coinciden con lo cargado"
                    : `Se encontraron ${report.summary.discrepancies_count} fecha(s) con diferencias`}
                </AlertTitle>
                <AlertDescription className="mt-1 space-y-1 text-xs">
                  <p>
                    Período analizado: {formatDate(report.range.from)} al{" "}
                    {formatDate(report.range.to)} ·{" "}
                    {report.summary.matched_dates} de{" "}
                    {report.summary.total_dates_compared} fechas coinciden.
                  </p>
                  <p>
                    Total período — Excel:{" "}
                    <strong>
                      {fmt3(report.summary.excel_total_hours)} hrs
                    </strong>{" "}
                    /{" "}
                    <strong>
                      {fmt3(report.summary.excel_total_cycles)} cyc
                    </strong>{" "}
                    · Sistema:{" "}
                    <strong>
                      {fmt3(report.summary.system_total_hours)} hrs
                    </strong>{" "}
                    /{" "}
                    <strong>
                      {fmt3(report.summary.system_total_cycles)} cyc
                    </strong>
                    {!report.matches && (
                      <>
                        {" "}
                        · Diferencia:{" "}
                        <strong>
                          {fmtDiff(report.summary.diff_total_hours)} hrs
                        </strong>{" "}
                        /{" "}
                        <strong>
                          {fmtDiff(report.summary.diff_total_cycles)} cyc
                        </strong>
                      </>
                    )}
                  </p>
                </AlertDescription>
              </Alert>

              {!report.matches && (
                <>
                  <div className="max-h-80 overflow-auto rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-10">
                            {autoFixableDates.length > 0 && (
                              <Checkbox
                                checked={allAutoFixSelected}
                                onCheckedChange={(checked) =>
                                  setSelectedDates(
                                    checked ? autoFixableDates : [],
                                  )
                                }
                                aria-label="Seleccionar todas las fechas autocorregibles"
                              />
                            )}
                          </TableHead>
                          <TableHead>Fecha</TableHead>
                          <TableHead>Estado</TableHead>
                          <TableHead className="text-right">Excel</TableHead>
                          <TableHead className="text-right">Sistema</TableHead>
                          <TableHead className="text-right">
                            Diferencia
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {report.discrepancies.map((item) => (
                          <DiscrepancyRows
                            key={item.date}
                            item={item}
                            selected={selectedDates.includes(item.date)}
                            onToggle={(checked) =>
                              toggleDate(item.date, checked)
                            }
                          />
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {autoFixableDates.length > 0 && (
                    <div className="flex flex-col gap-3 rounded-lg border bg-muted/30 p-3 sm:flex-row sm:items-end">
                      <div className="flex-1 space-y-1">
                        <Label htmlFor="compare-fix-reason" className="text-xs">
                          Motivo de corrección (auditoría, opcional)
                        </Label>
                        <Input
                          id="compare-fix-reason"
                          value={editReason}
                          onChange={(e) => setEditReason(e.target.value)}
                          placeholder="Ej: Ajuste de horas según bitácora oficial"
                          disabled={isBusy}
                        />
                      </div>
                      <Button
                        type="button"
                        onClick={handleApplyFixes}
                        disabled={!selectedDates.length || isBusy}
                      >
                        {fixFlightLog.isPending ? (
                          <>
                            <Loader2 className="mr-2 size-4 animate-spin" />
                            Corrigiendo...
                          </>
                        ) : (
                          <>
                            <Wrench className="mr-2 size-4" />
                            Corregir seleccionadas ({selectedDates.length})
                          </>
                        )}
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </FormDialogContent>
    </Dialog>
  );
}

function DiscrepancyRows({
  item,
  selected,
  onToggle,
}: {
  item: FlightLogCompareDiscrepancy;
  selected: boolean;
  onToggle: (checked: boolean) => void;
}) {
  const meta = STATUS_META[item.status];
  const hasDetail =
    Boolean(item.auto_fix_reason) || item.system_flights.length > 1;

  return (
    <Fragment>
      <TableRow>
        <TableCell>
          {item.can_auto_fix ? (
            <Checkbox
              checked={selected}
              onCheckedChange={(checked) => onToggle(Boolean(checked))}
              aria-label={`Seleccionar ${item.date}`}
            />
          ) : (
            <span className="text-xs text-muted-foreground">—</span>
          )}
        </TableCell>
        <TableCell className="font-medium whitespace-nowrap">
          {formatDate(item.date)}
        </TableCell>
        <TableCell>
          <Badge variant={meta.variant} className="text-[10px]">
            {meta.label}
          </Badge>
        </TableCell>
        <TableCell className="text-right whitespace-nowrap text-xs">
          {fmt3(item.excel_hours)} hrs / {fmt3(item.excel_cycles)} cyc
        </TableCell>
        <TableCell className="text-right whitespace-nowrap text-xs">
          {fmt3(item.system_hours)} hrs / {fmt3(item.system_cycles)} cyc
          {item.system_flights_count > 0 && (
            <span className="ml-1 text-muted-foreground">
              ({item.system_flights_count})
            </span>
          )}
        </TableCell>
        <TableCell className="text-right whitespace-nowrap text-xs font-medium">
          {fmtDiff(item.diff_hours)} hrs / {fmtDiff(item.diff_cycles)} cyc
        </TableCell>
      </TableRow>
      {hasDetail && (
        <TableRow className="bg-muted/20 hover:bg-muted/20">
          <TableCell />
          <TableCell colSpan={5} className="py-2 text-xs text-muted-foreground">
            {item.auto_fix_reason && (
              <p className="mb-1 text-amber-700 dark:text-amber-400">
                {item.auto_fix_reason}
              </p>
            )}
            {item.system_flights.length > 1 && (
              <ul className="space-y-0.5 pl-3 list-disc">
                {item.system_flights.map((f) => (
                  <li key={f.id}>
                    Vuelo {f.flight_number || `#${f.id}`}
                    {f.origin || f.destination
                      ? ` (${f.origin ?? "—"} → ${f.destination ?? "—"})`
                      : ""}
                    : {fmt3(f.flight_hours)} hrs / {fmt3(f.flight_cycles)} cyc
                  </li>
                ))}
              </ul>
            )}
          </TableCell>
        </TableRow>
      )}
    </Fragment>
  );
}
