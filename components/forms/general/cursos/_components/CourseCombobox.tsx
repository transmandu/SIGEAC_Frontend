"use client";

import { useId, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

import { triggerButtonClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { formatCalendarDate } from "@/lib/date";
import { cn } from "@/lib/utils";

export interface CourseComboboxItem {
  id: number;
  name: string;
  start_date?: string;
}

interface CourseComboboxProps {
  value: string;
  onChange: (value: string) => void;
  courses?: CourseComboboxItem[];
  loading?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  placeholder?: string;
  className?: string;
}

export function CourseCombobox({
  value,
  onChange,
  courses,
  loading = false,
  disabled = false,
  invalid = false,
  placeholder = "Seleccione un curso",
  className,
}: CourseComboboxProps) {
  const [open, setOpen] = useState(false);
  const listId = useId();

  const selected = courses?.find((course) => String(course.id) === value);

  return (
    <Popover modal open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-controls={listId}
          aria-expanded={open}
          aria-invalid={invalid || undefined}
          disabled={disabled || loading}
          className={cn(
            triggerButtonClass,
            "inline-flex w-full items-center justify-between gap-2 text-left",
            !selected && "text-muted-foreground",
            className,
          )}
        >
          <span className="min-w-0 flex-1 truncate">
            {loading
              ? "Cargando cursos…"
              : selected
                ? selected.name
                : placeholder}
          </span>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
              open && "rotate-180 text-primary",
            )}
          />
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="center"
        collisionPadding={12}
        onWheel={(e) => e.stopPropagation()}
        className="w-(--radix-popover-trigger-width) max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 p-0 shadow-lg dark:border-slate-700/60"
      >
        <Command shouldFilter>
          <CommandInput placeholder="Buscar curso…" />
          <CommandList id={listId} className="max-h-60 overflow-y-auto">
            <CommandEmpty>No se encontraron cursos.</CommandEmpty>
            <CommandGroup>
              {courses?.map((course) => {
                const courseId = String(course.id);
                const isSelected = courseId === value;
                const dateLabel = course.start_date
                  ? formatCalendarDate(course.start_date, "date", "")
                  : "";

                return (
                  <CommandItem
                    key={course.id}
                    value={`${course.name} ${dateLabel}`}
                    onSelect={() => {
                      onChange(courseId);
                      setOpen(false);
                    }}
                    className="cursor-pointer"
                  >
                    <Check
                      className={cn(
                        "mr-2 size-4 shrink-0 text-primary",
                        isSelected ? "opacity-100" : "opacity-0",
                      )}
                    />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-medium text-foreground">
                        {course.name}
                      </span>
                      {dateLabel && (
                        <span className="text-xs tabular-nums text-muted-foreground">
                          {dateLabel}
                        </span>
                      )}
                    </div>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
