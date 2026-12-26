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

export interface CourseExamComboboxItem {
  id: number;
  name: string;
  exam_date?: string;
}

interface CourseExamComboboxProps {
  value: string;
  onChange: (examId: string) => void;
  exams: CourseExamComboboxItem[];
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

export function CourseExamCombobox({
  value,
  onChange,
  exams,
  disabled = false,
  placeholder = "Seleccione un examen",
  className,
}: CourseExamComboboxProps) {
  const [open, setOpen] = useState(false);
  const listId = useId();

  const selected = exams.find((exam) => String(exam.id) === value);

  return (
    <Popover modal open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-controls={listId}
          aria-expanded={open}
          disabled={disabled}
          className={cn(
            triggerButtonClass,
            "inline-flex w-full items-center justify-between gap-2 text-left",
            !selected && "text-muted-foreground",
            className,
          )}
        >
          <span className="min-w-0 flex-1 truncate">
            {selected ? selected.name : placeholder}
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
        onWheel={(event) => event.stopPropagation()}
        className="w-(--radix-popover-trigger-width) max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 p-0 shadow-lg dark:border-slate-700/60"
      >
        <Command shouldFilter>
          <CommandInput placeholder="Buscar examen…" />
          <CommandList id={listId} className="max-h-60 overflow-y-auto">
            <CommandEmpty>No se encontraron exámenes.</CommandEmpty>
            <CommandGroup>
              {exams.map((exam) => {
                const examId = String(exam.id);
                const isSelected = examId === value;
                const dateLabel = exam.exam_date
                  ? formatCalendarDate(exam.exam_date, "date", "")
                  : "";

                return (
                  <CommandItem
                    key={exam.id}
                    value={`${exam.name} ${dateLabel}`}
                    onSelect={() => {
                      onChange(examId);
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
                        {exam.name}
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
