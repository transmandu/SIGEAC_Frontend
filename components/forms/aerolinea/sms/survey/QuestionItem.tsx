"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { textareaClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { cn } from "@/lib/utils";
import { UseFormReturn, useWatch } from "react-hook-form";

interface QuestionItemProps {
  question: any;
  index: number;
  form: UseFormReturn<any>;
}

function isAnswerProvided(answer: any, questionType: string): boolean {
  if (!answer) return false;

  if (questionType === "OPEN") {
    return answer.text && answer.text.trim().length > 0;
  } else {
    return answer.option_ids && answer.option_ids.length > 0;
  }
}

export function QuestionItem({ question, index, form }: QuestionItemProps) {
  const { type, text, is_required, options } = question;

  const answer = useWatch({
    control: form.control,
    name: `responses.${index}.answer`,
  });

  const formErrors = form.formState.errors.responses;
  const hasError = formErrors && is_required && !isAnswerProvided(answer, type);

  return (
    <Card
      className={cn(
        "rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60",
        hasError &&
          "border-destructive/60 bg-destructive/5 dark:border-destructive/60 dark:bg-destructive/10",
      )}
    >
      <CardContent className="space-y-4 p-4 sm:p-6">
        <div className="space-y-2">
          <h3 className="font-medium text-lg">
            {index + 1}. {text}
            {is_required && <span className="text-destructive ml-1">*</span>}
          </h3>

          {type !== "OPEN" && (
            <p className="text-sm text-muted-foreground">
              {type === "SINGLE"
                ? "Seleccione una opción"
                : "Seleccione una o más opciones"}
            </p>
          )}

          {hasError && (
            <p className="text-destructive text-sm font-medium">
              Esta pregunta es obligatoria
            </p>
          )}
        </div>

        <FormField
          control={form.control}
          name={`responses.${index}.answer`}
          render={({ field }) => (
            <FormItem>
              <FormControl>
                {type === "OPEN" ? (
                  <Textarea
                    placeholder="Escriba su respuesta aquí…"
                    aria-invalid={hasError || undefined}
                    className={cn(textareaClass, "min-h-25 resize-y")}
                    value={field.value?.text || ""}
                    onChange={(e) =>
                      field.onChange({
                        ...field.value,
                        text: e.target.value,
                      })
                    }
                  />
                ) : type === "SINGLE" ? (
                  <RadioGroup
                    value={field.value?.option_ids?.[0]?.toString() || ""}
                    onValueChange={(value) =>
                      field.onChange({
                        ...field.value,
                        option_ids: [parseInt(value)],
                      })
                    }
                    className="space-y-1.5"
                  >
                    {options.map((option: any) => (
                      <div
                        key={option.id}
                        className="flex items-start gap-2.5 rounded-lg p-2 transition-colors hover:bg-muted/40"
                      >
                        <RadioGroupItem
                          value={option.id.toString()}
                          id={`option-${option.id}`}
                          className="mt-0.5 shrink-0"
                        />
                        <FormLabel
                          htmlFor={`option-${option.id}`}
                          className="flex-1 cursor-pointer text-sm font-normal leading-snug"
                        >
                          {option.text}
                        </FormLabel>
                      </div>
                    ))}
                  </RadioGroup>
                ) : (
                  <div className="space-y-1.5">
                    {options.map((option: any) => (
                      <div
                        key={option.id}
                        className="flex items-start gap-2.5 rounded-lg p-2 transition-colors hover:bg-muted/40"
                      >
                        <Checkbox
                          id={`option-${option.id}`}
                          className="mt-0.5 shrink-0"
                          checked={
                            field.value?.option_ids?.includes(option.id) ||
                            false
                          }
                          onCheckedChange={(checked) => {
                            const current = field.value?.option_ids || [];
                            const newOptionIds = checked
                              ? [...current, option.id]
                              : current.filter(
                                  (id: number) => id !== option.id,
                                );

                            field.onChange({
                              ...field.value,
                              option_ids: newOptionIds,
                            });
                          }}
                        />
                        <FormLabel
                          htmlFor={`option-${option.id}`}
                          className="font-normal cursor-pointer flex-1 text-sm"
                        >
                          {option.text}
                        </FormLabel>
                      </div>
                    ))}
                  </div>
                )}
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </CardContent>
    </Card>
  );
}
