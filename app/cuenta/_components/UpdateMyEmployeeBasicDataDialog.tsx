"use client";

import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { Contact, IdCard, UserRound } from "lucide-react";
import { z } from "zod";

import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import {
  applyServerFieldErrors,
  invalidFormHandler,
  serverFieldErrors,
} from "@/components/forms/mantenimiento/almacen/_components/form-feedback";
import {
  fieldClass,
  hintClass,
  selectTriggerClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { ArticleFormShell } from "@/components/forms/mantenimiento/almacen/articulos/ArticleFormShell";
import { PanelFieldLabel, PanelSection } from "@/components/forms/PanelSection";
import { BLOOD_TYPES } from "@/components/forms/general/employeeSchema";
import { DateField } from "@/components/misc/DateField";
import { Dialog } from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/PhoneInput";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import {
  useUpdateMyEmployee,
  type BasicDataField,
  type MyEmployee,
  type UpdateMyEmployeeBasicDataPayload,
} from "@/hooks/sistema/usuario/useMyEmployee";
import { companyNow, formatInstant, toCalendarPayload } from "@/lib/date";
import { phoneSchema, toPhoneValue } from "@/lib/phone";
import { cn } from "@/lib/utils";
import { zodResolver } from "@/lib/zod-resolver";

const FIELD_LABELS: Record<string, string> = {
  email: "Correo personal",
  blood_type: "Tipo de sangre",
  phone: "Teléfono",
  birth_date: "Fecha de nacimiento",
  address: "Dirección",
};

const today = () => toCalendarPayload(companyNow()) ?? "";

const buildSchema = (employee: MyEmployee) =>
  z.object({
    birth_date: z
      .string()
      .refine((value) => !employee.birth_date || value.trim() !== "", {
        message: "No puede dejar la fecha de nacimiento vacía.",
      })
      .refine((value) => value === "" || value > "1900-01-01", {
        message: "La fecha de nacimiento no es válida.",
      })
      .refine((value) => value === "" || value <= today(), {
        message: "La fecha de nacimiento no puede ser futura.",
      }),
    blood_type: z
      .string()
      .refine((value) => !employee.blood_type || value.trim() !== "", {
        message: "No puede dejar el tipo de sangre vacío.",
      })
      .refine((value) => value === "" || BLOOD_TYPES.includes(value), {
        message: "Seleccione un tipo de sangre válido.",
      }),
    email: z
      .string()
      .trim()
      .max(255, { message: "No puede superar los 255 caracteres." })
      .refine((value) => !employee.email || value !== "", {
        message: "No puede dejar el correo vacío.",
      })
      .refine((value) => value === "" || z.email().safeParse(value).success, {
        message: "Escriba un correo válido.",
      }),
    phone: phoneSchema({ keep: employee.phone }).refine(
      (value) => !employee.phone || value.trim() !== "",
      {
        message: "No puede dejar el teléfono vacío.",
      },
    ),
    address: z
      .string()
      .trim()
      .max(255, { message: "No puede superar los 255 caracteres." })
      .refine((value) => !employee.address || value !== "", {
        message: "No puede dejar la dirección vacía.",
      }),
  });

type BasicDataValues = z.infer<ReturnType<typeof buildSchema>>;

const toInitialValues = (employee: MyEmployee): BasicDataValues => ({
  birth_date: employee.birth_date ?? "",
  blood_type: employee.blood_type ?? "",
  email: employee.email ?? "",
  phone: toPhoneValue(employee.phone),
  address: employee.address ?? "",
});

const diffBasicData = (
  employee: MyEmployee,
  values: BasicDataValues,
): UpdateMyEmployeeBasicDataPayload["data"] | null => {
  const original = toInitialValues(employee);
  const payload: UpdateMyEmployeeBasicDataPayload["data"] = {};
  let changed = false;

  const keys = [
    "birth_date",
    "blood_type",
    "email",
    "phone",
    "address",
  ] as const;

  for (const key of keys) {
    if (employee.basic_data_cooldowns?.[key]) continue;

    const next = values[key].trim();
    const prev = original[key].trim();

    // Nunca se permite borrar un dato ni enviar valores vacíos/null.
    if (next === "") continue;

    if (
      key === "email"
        ? next.toLowerCase() === prev.toLowerCase()
        : next === prev
    ) {
      continue;
    }

    payload[key] = next;
    changed = true;
  }

  return changed ? payload : null;
};

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee: MyEmployee;
  companyName?: string;
}

function BasicDataForm({
  employee,
  onClose,
}: {
  employee: MyEmployee;
  onClose: () => void;
}) {
  const updateMyEmployee = useUpdateMyEmployee();
  const timeZone = useCompanyTimezone();
  const todayIso = today();
  const cooldowns = employee.basic_data_cooldowns ?? {};

  const isFieldLocked = (field: BasicDataField) => Boolean(cooldowns[field]);

  const cooldownMessage = (field: BasicDataField): string | null => {
    const info = cooldowns[field];
    if (!info) return null;

    const dateLabel = formatInstant(info.next_editable_at, timeZone, "short");
    const daysWord = info.days_remaining === 1 ? "día" : "días";

    return `Disponible el ${dateLabel} (faltan ${info.days_remaining} ${daysWord}).`;
  };

  const schema = useMemo(() => buildSchema(employee), [employee]);

  // Los valores iniciales se fijan al montar: al cerrarse el diálogo se
  // desmonta, evitando perder texto escrito si hay un refetch en segundo plano.
  const form = useForm<BasicDataValues>({
    resolver: zodResolver(schema),
    defaultValues: toInitialValues(employee),
  });

  const disabled = updateMyEmployee.isPending;

  const onSubmit = async (values: BasicDataValues) => {
    const diff = diffBasicData(employee, values);

    if (!diff) {
      onClose();
      return;
    }

    try {
      await updateMyEmployee.mutateAsync({
        company: employee.employee_company,
        data: diff,
      });
      onClose();
    } catch (error) {
      const errors = serverFieldErrors(error);
      if (errors) {
        applyServerFieldErrors(form.setError, errors, FIELD_LABELS);
      }
    }
  };

  return (
    <Form {...form}>
      <ArticleFormShell
        isEditing
        busy={disabled}
        canSave={form.formState.isDirty}
        onCancel={onClose}
        onSubmit={(event) => {
          event.stopPropagation();
          void form.handleSubmit(
            onSubmit,
            invalidFormHandler(FIELD_LABELS),
          )(event);
        }}
      >
        <PanelSection
          icon={UserRound}
          title="Datos personales"
          hint="Información personal de su ficha laboral."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="birth_date"
              render={({ field }) => (
                <FormItem>
                  <PanelFieldLabel preventClick>
                    Fecha de nacimiento
                  </PanelFieldLabel>
                  <FormControl>
                    <DateField
                      ref={field.ref}
                      name={field.name}
                      value={field.value ?? ""}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      max={todayIso}
                      clearable={false}
                      disabled={disabled || isFieldLocked("birth_date")}
                    />
                  </FormControl>
                  {cooldownMessage("birth_date") && (
                    <FormDescription className={hintClass}>
                      {cooldownMessage("birth_date")}
                    </FormDescription>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="blood_type"
              render={({ field }) => (
                <FormItem>
                  <PanelFieldLabel preventClick>Tipo de sangre</PanelFieldLabel>
                  <Select
                    value={field.value || undefined}
                    onValueChange={field.onChange}
                    disabled={disabled || isFieldLocked("blood_type")}
                  >
                    <FormControl>
                      <SelectTrigger
                        className={cn(selectTriggerClass, "w-full")}
                      >
                        <SelectValue placeholder="Sin indicar" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {BLOOD_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {cooldownMessage("blood_type") && (
                    <FormDescription className={hintClass}>
                      {cooldownMessage("blood_type")}
                    </FormDescription>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </PanelSection>

        <PanelSection
          icon={Contact}
          title="Contacto"
          hint="Correo, teléfono y dirección registrados en su ficha laboral."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <PanelFieldLabel>Correo personal</PanelFieldLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="email"
                      autoComplete="email"
                      maxLength={255}
                      placeholder="Ej: correo@ejemplo.com"
                      disabled={disabled || isFieldLocked("email")}
                      className={fieldClass}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  {cooldownMessage("email") && (
                    <FormDescription className={hintClass}>
                      {cooldownMessage("email")}
                    </FormDescription>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <PanelFieldLabel>Teléfono</PanelFieldLabel>
                  <FormControl>
                    <PhoneInput
                      disabled={disabled || isFieldLocked("phone")}
                      name={field.name}
                      ref={field.ref}
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                    />
                  </FormControl>
                  {cooldownMessage("phone") && (
                    <FormDescription className={hintClass}>
                      {cooldownMessage("phone")}
                    </FormDescription>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <PanelFieldLabel>Dirección</PanelFieldLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="text"
                      autoComplete="street-address"
                      maxLength={255}
                      placeholder="Ej: Av. Principal, Edificio X, Piso Y"
                      disabled={disabled || isFieldLocked("address")}
                      className={fieldClass}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  {cooldownMessage("address") && (
                    <FormDescription className={hintClass}>
                      {cooldownMessage("address")}
                    </FormDescription>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </PanelSection>
      </ArticleFormShell>
    </Form>
  );
}

export default function UpdateMyEmployeeBasicDataDialog({
  open,
  onOpenChange,
  employee,
  companyName,
}: Props) {
  const locationLabel =
    employee.location?.name || employee.location?.address || null;
  const scopeParts = [companyName, locationLabel].filter(Boolean);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <FormDialogContent
        icon={IdCard}
        title="Actualizar datos básicos"
        description={
          scopeParts.length > 0
            ? `Ficha laboral en ${scopeParts.join(" · ")}.`
            : "Actualice su información personal y de contacto en su ficha laboral."
        }
        className="sm:max-w-2xl"
      >
        <BasicDataForm
          employee={employee}
          onClose={() => onOpenChange(false)}
        />
      </FormDialogContent>
    </Dialog>
  );
}
