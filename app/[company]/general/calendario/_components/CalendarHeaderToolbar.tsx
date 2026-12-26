"use client";

import { addDays, endOfMonth, format, startOfMonth } from "date-fns";
import { es } from "date-fns/locale";
import {
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
} from "lucide-react";

import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatInstant } from "@/lib/date";

interface CalendarHeaderToolbarProps {
  currentMonth: Date;
  today: Date;
  timeZone: string;
  canManageCourses: boolean;
  isSuperuser: boolean;
  onOpenCreateCourse: () => void;
  onOpenCreateEvent: () => void;
  onGoToMonth: (nextMonth: Date) => void;
}

export function CalendarHeaderToolbar({
  currentMonth,
  today,
  timeZone,
  canManageCourses,
  isSuperuser,
  onOpenCreateCourse,
  onOpenCreateEvent,
  onGoToMonth,
}: CalendarHeaderToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-muted/30 px-4 py-2.5">
      <div className="flex items-center gap-2">
        <h2 className="text-base font-semibold capitalize tracking-tight sm:text-lg">
          {format(currentMonth, "MMMM yyyy", { locale: es })}
        </h2>
        <span className="hidden text-xs text-muted-foreground sm:inline">
          · Hoy: {formatInstant(today, timeZone, "date")}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {canManageCourses && (
          <ActionTriggerButton
            type="button"
            size="sm"
            className="h-8 px-2.5 text-xs"
            onClick={onOpenCreateCourse}
          >
            <GraduationCap className="mr-1.5 size-3.5" />
            Crear curso
          </ActionTriggerButton>
        )}

        {isSuperuser && (
          <ActionTriggerButton
            type="button"
            size="sm"
            className="h-8 px-2.5 text-xs"
            onClick={onOpenCreateEvent}
          >
            <CalendarPlus className="mr-1.5 size-3.5" />
            Crear evento
          </ActionTriggerButton>
        )}

        <div className="flex items-center gap-1 rounded-lg border border-border/60 bg-background/80 p-0.5">
          <TooltipProvider delayDuration={150}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label="Mes anterior"
                  className="size-7"
                  onClick={() =>
                    onGoToMonth(
                      startOfMonth(addDays(startOfMonth(currentMonth), -1)),
                    )
                  }
                >
                  <ChevronLeft className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="text-xs">
                Mes anterior
              </TooltipContent>
            </Tooltip>

            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-xs font-medium"
              onClick={() => onGoToMonth(startOfMonth(today))}
            >
              Hoy
            </Button>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label="Mes siguiente"
                  className="size-7"
                  onClick={() =>
                    onGoToMonth(
                      startOfMonth(addDays(endOfMonth(currentMonth), 1)),
                    )
                  }
                >
                  <ChevronRight className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="text-xs">
                Mes siguiente
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>
    </div>
  );
}
