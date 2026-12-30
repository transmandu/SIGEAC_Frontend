"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AirportCombobox } from "@/components/selects/AirportCombobox";
import { ReasonConfirmDialog } from "@/components/dialogs/mantenimiento/planificacion/ReasonConfirmDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FlightDay } from "@/types";
import { Loader2, MoreHorizontal, Plus, SquarePen, Trash2 } from "lucide-react";
import { FormEvent, useState } from "react";
import CreateFlightControlForm from "@/components/forms/mantenimiento/ordenes_trabajo/CreateFlightControlForm";
import {
  useAddFlightLeg,
  useDeleteFlightControl,
} from "@/actions/mantenimiento/planificacion/vuelos/actions";
import { useCompanyStore } from "@/stores/CompanyStore";
import { formatDate } from "@/lib/utils";
import { formatNumber } from "@/lib/formatNumber";

interface FlightControlDropdownActionsProps {
  flightDay: FlightDay;
}

const FlightControlDropdownActions = ({
  flightDay,
}: FlightControlDropdownActionsProps) => {
  const [openEdit, setOpenEdit] = useState<boolean>(false);
  const [openAddLeg, setOpenAddLeg] = useState<boolean>(false);
  const [openDelete, setOpenDelete] = useState<boolean>(false);

  const [legNumber, setLegNumber] = useState("");
  const [legOrigin, setLegOrigin] = useState<string | null>(null);
  const [legDestination, setLegDestination] = useState<string | null>(null);
  const [legPilot, setLegPilot] = useState("");
  const [legHours, setLegHours] = useState("0");
  const [legCycles, setLegCycles] = useState("1");

  const { deleteFlightControl } = useDeleteFlightControl();
  const { addFlightLeg } = useAddFlightLeg();
  const { selectedCompany } = useCompanyStore();

  const resetLegForm = () => {
    setLegNumber("");
    setLegOrigin(null);
    setLegDestination(null);
    setLegPilot("");
    setLegHours("0");
    setLegCycles("1");
  };

  const handleAddLegSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedCompany) return;

    const hours = Number(legHours);
    const cycles = Number(legCycles);
    if (!Number.isFinite(hours) || hours < 0) return;
    if (!Number.isInteger(cycles) || cycles < 0) return;

    try {
      await addFlightLeg.mutateAsync({
        company: selectedCompany.slug,
        dayId: flightDay.id,
        data: {
          flight_number: legNumber.trim() || null,
          origin: legOrigin?.trim() || null,
          destination: legDestination?.trim() || null,
          aircraft_operator: legPilot.trim() || null,
          flight_hours: hours,
          flight_cycles: cycles,
        },
      });
      resetLegForm();
      setOpenAddLeg(false);
    } catch {
      // El toast de error ya lo muestra useAddFlightLeg
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <span className="sr-only">Abrir menú</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="center"
          className="flex-col gap-2 justify-center"
        >
          <DropdownMenuItem
            onClick={() => {
              resetLegForm();
              setOpenAddLeg(true);
            }}
          >
            <Plus className="size-4 text-primary" />
            <p className="pl-2">Agregar vuelo</p>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setOpenEdit(true)}>
            <SquarePen className="size-4" />
            <p className="pl-2">Editar día</p>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setOpenDelete(true)}>
            <Trash2 className="size-4 text-red-500" />
            <p className="pl-2">Eliminar día</p>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ReasonConfirmDialog
        open={openDelete}
        onOpenChange={setOpenDelete}
        title="Eliminar día de vuelo"
        description="Se restan sus horas y ciclos totales de la aeronave y de las partes instaladas, y se eliminan sus vuelos individuales e historial."
        confirmLabel="Eliminar"
        destructive
        onConfirm={(reason) =>
          deleteFlightControl.mutateAsync({
            id: flightDay.id,
            company: selectedCompany!.slug,
            reason,
          })
        }
      />

      {/* Diálogo rápido para agregar un vuelo individual sin exigir motivo de corrección */}
      <Dialog
        open={openAddLeg}
        onOpenChange={(next) => {
          setOpenAddLeg(next);
          if (!next) resetLegForm();
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              Agregar vuelo — {formatDate(flightDay.flight_date)}
            </DialogTitle>
            <DialogDescription>
              {flightDay.is_manual_total
                ? `Este día tiene un total manual fijado en ${formatNumber(flightDay.total_hours ?? 0, { minDecimals: 3, maxDecimals: 3 })} h / ${formatNumber(flightDay.total_cycles ?? 0)} ciclos. El vuelo se agregará como detalle sin alterar el total oficial.`
                : "El día calcula su total automáticamente: las horas y ciclos de este vuelo se sumarán al total del día y a la aeronave."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddLegSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="quick-leg-number">N° de Vuelo (opcional)</Label>
                <Input
                  id="quick-leg-number"
                  placeholder="Ej. 104"
                  value={legNumber}
                  onChange={(e) => setLegNumber(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="quick-leg-pilot">Piloto (opcional)</Label>
                <Input
                  id="quick-leg-pilot"
                  placeholder="Nombre del piloto..."
                  value={legPilot}
                  onChange={(e) => setLegPilot(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Salida</Label>
                <AirportCombobox
                  value={legOrigin}
                  onChange={setLegOrigin}
                  placeholder="Salida"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Destino</Label>
                <AirportCombobox
                  value={legDestination}
                  onChange={setLegDestination}
                  placeholder="Destino"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="quick-leg-hours">Horas</Label>
                <Input
                  id="quick-leg-hours"
                  type="number"
                  step="any"
                  min="0"
                  required
                  className="tabular-nums"
                  value={legHours}
                  onFocus={(e) => e.currentTarget.select()}
                  onChange={(e) => setLegHours(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="quick-leg-cycles">Ciclos</Label>
                <Input
                  id="quick-leg-cycles"
                  type="number"
                  step="1"
                  min="0"
                  required
                  className="tabular-nums"
                  value={legCycles}
                  onFocus={(e) => e.currentTarget.select()}
                  onChange={(e) => setLegCycles(e.target.value)}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpenAddLeg(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={addFlightLeg.isPending}>
                {addFlightLeg.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Agregar vuelo
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={openEdit} onOpenChange={setOpenEdit}>
        <DialogContent className="sm:max-w-150 md:max-w-225 max-h-[88vh] flex flex-col overflow-hidden">
          <DialogHeader className="shrink-0">
            <DialogTitle>Editar Día de Vuelo</DialogTitle>
            <DialogDescription>
              Modifique el total oficial del día o sus vuelos individuales.
            </DialogDescription>
          </DialogHeader>
          <div className="overflow-y-auto -mx-6 px-6">
            <CreateFlightControlForm
              onClose={() => setOpenEdit(false)}
              flightDay={flightDay}
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default FlightControlDropdownActions;
