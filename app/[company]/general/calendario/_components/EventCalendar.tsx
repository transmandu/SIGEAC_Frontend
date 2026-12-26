"use client";

import { useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  addDays,
  differenceInCalendarDays,
  endOfMonth,
  endOfWeek,
  format,
  getHours,
  getMinutes,
  setHours,
  setMinutes,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { AlertTriangle, GraduationCap } from "lucide-react";
import { useRouter } from "next/navigation";

import {
  useDeleteCalendarEvent,
  useUpdateCalendarEvent,
} from "@/actions/general/calendario/actions";
import { useUpdateCourseCalendar } from "@/actions/general/cursos/actions";
import { ManualEventDialog } from "@/app/[company]/general/calendario/administrar/_components/ManualEventDialog";
import { ConfirmDeleteDialog } from "@/components/dialogs/shared/ConfirmDeleteDialog";
import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { CreateCourseForm } from "@/components/forms/aerolinea/sms/CreateCourseForm";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { EmptyState } from "@/components/misc/EmptyState";
import { Dialog } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetCalendarEventSources } from "@/hooks/general/calendario/useGetCalendarEventSources";
import { useGetCalendarEvents } from "@/hooks/general/calendario/useGetCalendarEvents";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import { useCanManageCourses } from "@/hooks/helpers/useCanManageCourses";
import { useIsSuperuser } from "@/hooks/helpers/useIsSuperuser";
import { companyNow, toZonedWallClock } from "@/lib/date";
import { useCompanyStore } from "@/stores/CompanyStore";
import { CalendarAgendaSidebar } from "./CalendarAgendaSidebar";
import { CalendarHeaderToolbar } from "./CalendarHeaderToolbar";
import {
  parseDayKey,
  parseIsoDateLocal,
  toBackendDate,
} from "./calendar-date-helpers";
import { EventDetailDialog } from "./EventDetailDialog";
import { EventPill } from "./EventPill";
import { dayKeyOf, MonthGrid } from "./MonthGrid";
import { LocalCalendarEvent } from "./types";

const MANUAL_SOURCE_KEY = "manual";
const COURSE_SOURCE_KEY = "sms_course";

export function EventCalendar() {
  const router = useRouter();
  const timeZone = useCompanyTimezone();
  const { selectedCompany } = useCompanyStore();
  const companySlug = selectedCompany?.slug;
  const isSuperuser = useIsSuperuser();
  const hasCourseRole = useCanManageCourses();

  const today = companyNow();
  const [currentMonth, setCurrentMonth] = useState(() => startOfMonth(today));
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);

  const [manualDialogOpen, setManualDialogOpen] = useState(false);
  const [courseDialogOpen, setCourseDialogOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<
    LocalCalendarEvent | undefined
  >();
  const [deletingEvent, setDeletingEvent] = useState<
    LocalCalendarEvent | undefined
  >();
  const [detailEvent, setDetailEvent] = useState<
    LocalCalendarEvent | undefined
  >();
  const [hiddenSourceKeys, setHiddenSourceKeys] = useState<Set<string>>(
    new Set(),
  );
  const [activeDrag, setActiveDrag] = useState<
    { kind: "move" | "resize"; event: LocalCalendarEvent } | undefined
  >();

  // El rango pedido al servidor cubre los días visibles de meses adyacentes en
  // la grilla (lunes inicial a domingo final), evitando celdas vacías en bordes.
  const monthRange = useMemo(
    () => ({
      start: startOfMonth(currentMonth),
      end: endOfMonth(currentMonth),
      gridStart: startOfWeek(startOfMonth(currentMonth), { weekStartsOn: 1 }),
      gridEnd: endOfWeek(endOfMonth(currentMonth), { weekStartsOn: 1 }),
    }),
    [currentMonth],
  );

  const {
    data: eventDtos = [],
    isLoading: isLoadingEvents,
    isError: isErrorEvents,
    refetch: refetchEvents,
  } = useGetCalendarEvents(
    companySlug,
    format(monthRange.gridStart, "yyyy-MM-dd"),
    format(monthRange.gridEnd, "yyyy-MM-dd"),
  );

  const { data: sources = [], isPending: isPendingSources } =
    useGetCalendarEventSources(companySlug);
  const isLoadingSources = isPendingSources && !!companySlug;

  const hasCourseSource = useMemo(
    () => sources.some((source) => source.key === COURSE_SOURCE_KEY),
    [sources],
  );
  const canManageCourses = hasCourseRole && hasCourseSource;

  const { updateCalendarEvent } = useUpdateCalendarEvent();
  const { deleteCalendarEvent } = useDeleteCalendarEvent();
  const { updateCourseCalendar } = useUpdateCourseCalendar();

  const events = useMemo<LocalCalendarEvent[]>(
    () =>
      eventDtos.map((dto) => ({
        id: dto.id,
        title: dto.title,
        description: dto.description ?? undefined,
        start: dto.all_day
          ? parseIsoDateLocal(dto.start)
          : (toZonedWallClock(dto.start, timeZone) ?? new Date(dto.start)),
        end: dto.all_day
          ? parseIsoDateLocal(dto.end)
          : (toZonedWallClock(dto.end, timeZone) ?? new Date(dto.end)),
        sourceKey: dto.source_key,
        calendarEventTypeId: dto.calendar_event_type_id ?? null,
        editable: dto.editable,
        draggable:
          dto.source_key === COURSE_SOURCE_KEY
            ? canManageCourses && Boolean(dto.draggable)
            : false,
        display: dto.display,
        color: dto.color,
        url:
          dto.source_key === COURSE_SOURCE_KEY && !canManageCourses
            ? null
            : dto.url,
        allDay: dto.all_day,
        notifyInApp: dto.notify_in_app ?? false,
        notifySameDay: dto.notify_same_day ?? true,
        notifyDaysBefore: dto.notify_days_before ?? null,
      })),
    [eventDtos, timeZone, canManageCourses],
  );

  const sourceLabels = useMemo(() => {
    const labels: Record<string, string> = {
      [MANUAL_SOURCE_KEY]: "Eventos manuales",
    };
    for (const source of sources) labels[source.key] = source.label;
    return labels;
  }, [sources]);

  const shortLabels = useMemo<Record<string, string>>(() => {
    const labels: Record<string, string> = {};
    for (const source of sources) labels[source.key] = source.short_label;
    return labels;
  }, [sources]);

  const openEventUrl = (url: string) => {
    if (!companySlug) return;
    router.push(`/${companySlug}${url}`);
  };

  const availableFilterKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const event of events) keys.add(event.sourceKey ?? MANUAL_SOURCE_KEY);
    return Array.from(keys);
  }, [events]);

  const toggleFilter = (key: string) => {
    setHiddenSourceKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const visibleEvents = useMemo(
    () =>
      isLoadingSources
        ? []
        : events.filter(
            (event) =>
              !hiddenSourceKeys.has(event.sourceKey ?? MANUAL_SOURCE_KEY),
          ),
    [events, hiddenSourceKeys, isLoadingSources],
  );

  const selectedDayDate = selectedDayKey ? parseDayKey(selectedDayKey) : null;

  const eventsInView = useMemo(() => {
    const rangeStart = selectedDayDate
      ? startOfDay(selectedDayDate)
      : monthRange.start;
    const rangeEnd = selectedDayDate
      ? new Date(
          selectedDayDate.getFullYear(),
          selectedDayDate.getMonth(),
          selectedDayDate.getDate(),
          23,
          59,
          59,
          999,
        )
      : monthRange.end;

    return visibleEvents
      .filter((event) => event.start <= rangeEnd && event.end >= rangeStart)
      .sort((a, b) => a.start.getTime() - b.start.getTime());
  }, [visibleEvents, monthRange, selectedDayDate]);

  const openCreateDialog = () => {
    setEditingEvent(undefined);
    setManualDialogOpen(true);
  };

  const openEditDialog = (event: LocalCalendarEvent) => {
    if (!event.editable) return;
    setEditingEvent(event);
    setManualDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingEvent || !companySlug) return;
    await deleteCalendarEvent.mutateAsync({
      id: deletingEvent.id,
      company: companySlug,
    });
    setDeletingEvent(undefined);
  };

  const persistShift = (event: LocalCalendarEvent, start: Date, end: Date) => {
    if (!companySlug) return;

    if (event.sourceKey === COURSE_SOURCE_KEY) {
      if (!canManageCourses || !event.draggable) return;
      const courseId = event.id.replace(/^sms_course:/, "");
      if (!courseId) return;

      updateCourseCalendar.mutate({
        company: companySlug,
        id: courseId,
        data: {
          start_date: format(start, "yyyy-MM-dd"),
          end_date: format(end, "yyyy-MM-dd"),
          start_time: format(start, "HH:mm"),
          end_time: event.allDay ? "23:59" : format(end, "HH:mm"),
        },
      });
      return;
    }

    if (!event.editable) return;

    updateCalendarEvent.mutate({
      id: event.id,
      company: companySlug,
      data: {
        calendar_event_type_id: event.calendarEventTypeId ?? null,
        title: event.title,
        description: event.description,
        start_at: toBackendDate(start, event.allDay ?? false, timeZone),
        end_at: toBackendDate(end, event.allDay ?? false, timeZone),
        all_day: event.allDay ?? false,
        notify_in_app: event.notifyInApp ?? false,
        notify_same_day: event.notifySameDay ?? true,
        notify_days_before: event.notifyDaysBefore ?? null,
      },
    });
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  );

  const handleDragStart = (e: DragStartEvent) => {
    const data = e.active.data.current as
      | { kind: "move" | "resize"; event: LocalCalendarEvent }
      | undefined;
    if (data) setActiveDrag(data);
  };

  const handleDragEnd = (e: DragEndEvent) => {
    setActiveDrag(undefined);
    const data = e.active.data.current as
      | { kind: "move" | "resize"; event: LocalCalendarEvent }
      | undefined;
    const targetDayKey = e.over?.id as string | undefined;
    if (!data || !targetDayKey || !companySlug) return;

    const { kind, event } = data;
    const targetDay = parseDayKey(targetDayKey);

    if (kind === "move") {
      const sourceDayKey = dayKeyOf(event.start);
      if (sourceDayKey === targetDayKey) return;

      const dayDelta = differenceInCalendarDays(targetDay, event.start);
      persistShift(
        event,
        addDays(event.start, dayDelta),
        addDays(event.end, dayDelta),
      );
      return;
    }

    let newEnd = setMinutes(
      setHours(targetDay, getHours(event.end)),
      getMinutes(event.end),
    );
    if (newEnd < event.start) newEnd = event.end;

    persistShift(event, event.start, newEnd);
  };

  const goToMonth = (nextMonth: Date) => {
    setCurrentMonth(nextMonth);
    setSelectedDayKey(null);
  };

  const handleSelectDayMobile = (dayKey: string) => {
    setSelectedDayKey((prev) => (prev === dayKey ? null : dayKey));
  };

  const isLoading = isLoadingEvents || isLoadingSources;

  const editingPayload = editingEvent
    ? {
        id: editingEvent.id,
        calendar_event_type_id: editingEvent.calendarEventTypeId ?? null,
        title: editingEvent.title,
        description: editingEvent.description ?? null,
        start_at: toBackendDate(
          editingEvent.start,
          editingEvent.allDay ?? false,
          timeZone,
        ),
        end_at: toBackendDate(
          editingEvent.end,
          editingEvent.allDay ?? false,
          timeZone,
        ),
        all_day: editingEvent.allDay ?? false,
        notify_in_app: editingEvent.notifyInApp ?? false,
        notify_same_day: editingEvent.notifySameDay ?? true,
        notify_days_before: editingEvent.notifyDaysBefore ?? null,
      }
    : undefined;

  return (
    <div className="flex flex-col gap-4 lg:h-[calc(100dvh-14rem)] lg:min-h-128 lg:flex-row">
      <DndContext
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white lg:h-full dark:border-slate-700/60 dark:bg-slate-900/60">
          <CalendarHeaderToolbar
            currentMonth={currentMonth}
            today={today}
            timeZone={timeZone}
            canManageCourses={canManageCourses}
            isSuperuser={isSuperuser}
            onOpenCreateCourse={() => setCourseDialogOpen(true)}
            onOpenCreateEvent={openCreateDialog}
            onGoToMonth={goToMonth}
          />

          <div className="flex min-h-0 flex-1 flex-col">
            {isErrorEvents ? (
              <div className="flex h-full min-h-64 items-center justify-center p-6">
                <EmptyState
                  icon={AlertTriangle}
                  tone="error"
                  title="No se pudieron cargar los eventos"
                  description="Ocurrió un problema al consultar el calendario. Intente nuevamente."
                  action={
                    <ActionTriggerButton
                      type="button"
                      onClick={() => refetchEvents()}
                    >
                      Reintentar
                    </ActionTriggerButton>
                  }
                />
              </div>
            ) : isLoading ? (
              <div className="grid h-full min-h-64 grid-cols-7 gap-2 p-3">
                {Array.from({ length: 35 }).map((_, i) => (
                  <Skeleton key={i} className="h-full min-h-10 rounded-lg" />
                ))}
              </div>
            ) : (
              <MonthGrid
                month={currentMonth}
                today={today}
                events={visibleEvents}
                shortLabels={shortLabels}
                selectedDayKey={selectedDayKey}
                onSelectDayMobile={handleSelectDayMobile}
                onSelectEvent={setDetailEvent}
              />
            )}
          </div>
        </section>

        <DragOverlay>
          {activeDrag && (
            <div className="w-40">
              <EventPill
                event={activeDrag.event}
                isOverlayPreview
                label={
                  (activeDrag.event.sourceKey &&
                    shortLabels[activeDrag.event.sourceKey]) ||
                  (activeDrag.event.display === "marker"
                    ? "Vencimiento"
                    : activeDrag.event.title)
                }
                onClick={() => {}}
              />
            </div>
          )}
        </DragOverlay>
      </DndContext>

      <CalendarAgendaSidebar
        currentMonth={currentMonth}
        selectedDayDate={selectedDayDate}
        onClearSelectedDay={() => setSelectedDayKey(null)}
        availableFilterKeys={availableFilterKeys}
        hiddenSourceKeys={hiddenSourceKeys}
        sourceLabels={sourceLabels}
        onToggleFilter={toggleFilter}
        isLoading={isLoading}
        eventsInView={eventsInView}
        onSelectEvent={setDetailEvent}
        onOpenEventUrl={openEventUrl}
      />

      <EventDetailDialog
        open={Boolean(detailEvent)}
        onOpenChange={(open) => !open && setDetailEvent(undefined)}
        event={detailEvent}
        sourceLabel={
          detailEvent
            ? (sourceLabels[detailEvent.sourceKey ?? MANUAL_SOURCE_KEY] ??
              "Evento")
            : ""
        }
        onEdit={openEditDialog}
        onDelete={setDeletingEvent}
        onNavigate={openEventUrl}
      />

      {companySlug && isSuperuser && (
        <ManualEventDialog
          open={manualDialogOpen}
          onOpenChange={(open) => {
            setManualDialogOpen(open);
            if (!open) setEditingEvent(undefined);
          }}
          company={companySlug}
          event={editingPayload}
          defaultDate={selectedDayDate ?? today}
        />
      )}

      {canManageCourses && (
        <Dialog open={courseDialogOpen} onOpenChange={setCourseDialogOpen}>
          <FormDialogContent
            className="sm:max-w-2xl"
            icon={GraduationCap}
            title="Crear curso"
            description="Complete la información para programar un nuevo curso en el calendario."
          >
            {courseDialogOpen && (
              <CreateCourseForm
                onClose={setCourseDialogOpen}
                selectedDate={selectedDayKey ?? undefined}
              />
            )}
          </FormDialogContent>
        </Dialog>
      )}

      <ConfirmDeleteDialog
        open={Boolean(deletingEvent)}
        onOpenChange={(open) => !open && setDeletingEvent(undefined)}
        title="Eliminar evento"
        entityName={deletingEvent?.title}
        warning="Esta acción no se puede deshacer."
        onConfirm={handleConfirmDelete}
        isPending={deleteCalendarEvent.isPending}
      />
    </div>
  );
}
