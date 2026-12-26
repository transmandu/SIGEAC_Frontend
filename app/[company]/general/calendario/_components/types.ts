import { CalendarEventDisplay } from "@/types";

// Forma que usa el calendario en memoria, mapeada desde CalendarEventDto
// (GET /calendar-events, ya filtrado por visibilidad en el backend).
// `editable` distingue eventos manuales (id "manual:{id}") que permiten
// arrastrar/editar/borrar; `draggable` habilita únicamente reprogramar por
// arrastre (ej. cursos abiertos para roles de Cursos) sin exponer edición ni
// borrado manual.
export interface LocalCalendarEvent {
  id: string;
  title: string;
  description?: string;
  start: Date;
  end: Date;
  sourceKey?: string | null;
  calendarEventTypeId?: number | null;
  editable?: boolean;
  draggable?: boolean;
  display?: CalendarEventDisplay;
  color?: string | null;
  url?: string | null;
  allDay?: boolean;
  notifyInApp?: boolean;
  notifySameDay?: boolean;
  notifyDaysBefore?: number | null;
}
