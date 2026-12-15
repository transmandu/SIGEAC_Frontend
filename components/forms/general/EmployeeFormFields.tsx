"use client";

import { useState } from "react";
import {
  ChevronDown,
  Contact,
  MapPin,
  Plus,
  Trash2,
  UserRound,
  Users,
} from "lucide-react";
import {
  Control,
  useFieldArray,
  useFormContext,
  useWatch,
} from "react-hook-form";

import {
  fieldClass,
  hintClass,
  selectTriggerClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { PanelFieldLabel, PanelSection } from "@/components/forms/PanelSection";
import { DateField } from "@/components/misc/DateField";
import { RequiredIndicator } from "@/components/misc/RequiredIndicator";
import { Button } from "@/components/ui/button";
import {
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { companyNow, toCalendarPayload } from "@/lib/date";
import { uppercaseOnBlur } from "@/lib/form-normalize";
import { fullName, initialsOf } from "@/lib/person-name";
import { cn } from "@/lib/utils";
import { EmployeePhotoField } from "./EmployeePhotoField";
import { GeoAddressFields } from "./GeoAddressFields";
import {
  BLOOD_TYPES,
  DNI_TYPES,
  EDUCATION_LEVEL_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  RELATIONSHIP_OPTIONS,
  RIF_TYPES,
  type EmployeeFormValues,
} from "./employeeSchema";

export interface Option {
  id: string;
  label: string;
}

interface Props {
  /** El del formulario de alta trae más campos; aquí solo se usan los comunes. */
  control: Control<EmployeeFormValues>;
  disabled?: boolean;
  /** En la edición la cédula no se cambia: identifica a la persona en todo el sistema. */
  isEditing?: boolean;
  /** Foto guardada del empleado (edición). */
  existingPhotoUrl?: string | null;
  /** Oculta el selector de foto (p. ej. formulario público o paso 1 de aprobación). */
  hidePhoto?: boolean;
  /** Muestra el bloque de referencias personales (oculto en el alta manual directa). */
  showPersonalReferences?: boolean;
}

/** Un select con rótulo, indicador de obligatorio y mensaje de error. */
function SelectRow({
  control,
  name,
  label,
  placeholder,
  options,
  disabled,
  required,
  hint,
}: {
  control: Control<EmployeeFormValues>;
  name: keyof EmployeeFormValues & string;
  label: string;
  placeholder: string;
  options: Option[];
  disabled?: boolean;
  required?: boolean;
  hint?: string;
}) {
  return (
    <FormField
      control={control}
      name={name as "gender"}
      render={({ field, fieldState }) => (
        <FormItem>
          <PanelFieldLabel preventClick>
            {label}
            {required && <RequiredIndicator invalid={!!fieldState.error} />}
          </PanelFieldLabel>
          <Select
            value={(field.value as string) || ""}
            onValueChange={field.onChange}
            disabled={disabled}
          >
            <FormControl>
              <SelectTrigger className={cn(selectTriggerClass, "w-full")}>
                <SelectValue placeholder={placeholder} />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.id} value={option.id}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {hint && (
            <FormDescription className={hintClass}>{hint}</FormDescription>
          )}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

/** Fecha de calendario con rótulo y mensaje de error. */
function DateRow({
  control,
  name,
  label,
  disabled,
  max,
  hint,
}: {
  control: Control<EmployeeFormValues>;
  name: keyof EmployeeFormValues & string;
  label: string;
  disabled?: boolean;
  max?: string;
  hint?: string;
}) {
  return (
    <FormField
      control={control}
      name={name as "birth_date"}
      render={({ field }) => (
        <FormItem>
          <PanelFieldLabel preventClick>{label}</PanelFieldLabel>
          <FormControl>
            <DateField
              ref={field.ref}
              name={field.name}
              value={(field.value as string) ?? ""}
              onChange={field.onChange}
              onBlur={field.onBlur}
              max={max}
              disabled={disabled}
            />
          </FormControl>
          {hint && (
            <FormDescription className={hintClass}>{hint}</FormDescription>
          )}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

/** Un campo de texto con rótulo, indicador de obligatorio y mensaje de error. */
function TextRow({
  control,
  name,
  label,
  placeholder,
  required,
  disabled,
  type = "text",
  hint,
  className,
  inputClassName,
  maxLength = 255,
  autoComplete = "off",
  uppercase = false,
  digitsOnly = false,
}: {
  control: Control<EmployeeFormValues>;
  name: keyof EmployeeFormValues & string;
  label: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  type?: string;
  hint?: string;
  className?: string;
  inputClassName?: string;
  maxLength?: number;
  autoComplete?: string;
  uppercase?: boolean;
  digitsOnly?: boolean;
}) {
  return (
    <FormField
      control={control}
      name={name as "first_name"}
      render={({ field, fieldState }) => (
        <FormItem className={className}>
          <PanelFieldLabel>
            {label}
            {required && <RequiredIndicator invalid={!!fieldState.error} />}
          </PanelFieldLabel>
          <FormControl>
            <Input
              type={type}
              inputMode={digitsOnly ? "numeric" : undefined}
              placeholder={placeholder}
              autoComplete={autoComplete}
              maxLength={maxLength}
              disabled={disabled}
              className={cn(fieldClass, inputClassName)}
              {...field}
              value={(field.value as string) ?? ""}
              onChange={(event) => {
                const raw = event.target.value;
                field.onChange(digitsOnly ? raw.replace(/\D+/g, "") : raw);
              }}
              onBlur={uppercase ? uppercaseOnBlur(field) : field.onBlur}
            />
          </FormControl>
          {hint && (
            <FormDescription className={hintClass}>{hint}</FormDescription>
          )}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

function PersonalReferenceCard({
  control,
  index,
  expanded,
  hasError,
  onToggle,
  onRemove,
  disabled,
}: {
  control: Control<EmployeeFormValues>;
  index: number;
  expanded: boolean;
  hasError?: boolean;
  onToggle: () => void;
  onRemove: () => void;
  disabled?: boolean;
}) {
  const refValue = useWatch({
    control,
    name: `personal_references.${index}`,
  });

  const hasAddressData = Boolean(
    refValue?.country ||
      refValue?.state ||
      refValue?.city ||
      refValue?.municipality ||
      refValue?.parish ||
      refValue?.address,
  );
  const [addressOpen, setAddressOpen] = useState(hasAddressData);
  const showAddress = addressOpen || hasAddressData;

  const displayName = fullName({
    first_name: refValue?.first_name,
    last_name: refValue?.last_name,
  });
  const relationshipLabel =
    RELATIONSHIP_OPTIONS.find((o) => o.id === refValue?.relationship)?.label ??
    refValue?.relationship;

  return (
    <div
      className={cn(
        "rounded-lg border bg-muted/15 transition-colors",
        hasError ? "border-destructive/60" : "border-border/80",
      )}
    >
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <button
          type="button"
          onClick={onToggle}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
        >
          <span
            className={cn(
              "flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold tabular-nums",
              hasError
                ? "bg-destructive/15 text-destructive"
                : "bg-muted text-muted-foreground",
            )}
          >
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="min-w-0 truncate text-xs font-medium text-foreground">
                {displayName || `Referencia #${index + 1}`}
              </p>
              {hasError && !expanded && (
                <span className="shrink-0 text-xs font-medium text-destructive">
                  · Revise campos
                </span>
              )}
            </div>
            {(relationshipLabel || refValue?.phone) && (
              <p className="truncate text-xs text-muted-foreground">
                {[relationshipLabel, refValue?.phone]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
          </div>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform duration-150",
              expanded && "rotate-180",
            )}
          />
        </button>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Quitar referencia ${index + 1}`}
              disabled={disabled}
              className="size-7 shrink-0 text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
              onClick={onRemove}
            >
              <Trash2 className="size-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top" className="px-2 py-1 text-xs">
            Quitar referencia
          </TooltipContent>
        </Tooltip>
      </div>

      {expanded && (
        <div className="space-y-3 border-t border-border/60 bg-background/80 p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField
              control={control}
              name={`personal_references.${index}.first_name`}
              render={({ field, fieldState }) => (
                <FormItem>
                  <PanelFieldLabel>
                    Nombre
                    <RequiredIndicator invalid={!!fieldState.error} />
                  </PanelFieldLabel>
                  <FormControl>
                    <Input
                      placeholder="Ej: MARÍA"
                      autoComplete="off"
                      maxLength={255}
                      disabled={disabled}
                      className={fieldClass}
                      {...field}
                      value={field.value ?? ""}
                      onBlur={uppercaseOnBlur(field)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={control}
              name={`personal_references.${index}.last_name`}
              render={({ field, fieldState }) => (
                <FormItem>
                  <PanelFieldLabel>
                    Apellido
                    <RequiredIndicator invalid={!!fieldState.error} />
                  </PanelFieldLabel>
                  <FormControl>
                    <Input
                      placeholder="Ej: PÉREZ"
                      autoComplete="off"
                      maxLength={255}
                      disabled={disabled}
                      className={fieldClass}
                      {...field}
                      value={field.value ?? ""}
                      onBlur={uppercaseOnBlur(field)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={control}
              name={`personal_references.${index}.relationship`}
              render={({ field }) => (
                <FormItem>
                  <PanelFieldLabel preventClick>
                    Parentesco / relación
                  </PanelFieldLabel>
                  <Select
                    value={field.value || "none"}
                    onValueChange={(value) =>
                      field.onChange(value === "none" ? "" : value)
                    }
                    disabled={disabled}
                  >
                    <FormControl>
                      <SelectTrigger
                        className={cn(selectTriggerClass, "w-full")}
                      >
                        <SelectValue placeholder="Sin indicar" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">Sin indicar</SelectItem>
                      {RELATIONSHIP_OPTIONS.map((option) => (
                        <SelectItem key={option.id} value={option.id}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={control}
              name={`personal_references.${index}.years_known`}
              render={({ field }) => (
                <FormItem>
                  <PanelFieldLabel>Años de conocerse</PanelFieldLabel>
                  <FormControl>
                    <Input
                      inputMode="numeric"
                      placeholder="Ej: 5"
                      autoComplete="off"
                      maxLength={2}
                      disabled={disabled}
                      className={cn(fieldClass, "tabular-nums")}
                      {...field}
                      value={field.value ?? ""}
                      onChange={(event) =>
                        field.onChange(event.target.value.replace(/\D+/g, ""))
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={control}
              name={`personal_references.${index}.phone`}
              render={({ field, fieldState }) => (
                <FormItem>
                  <PanelFieldLabel>
                    Teléfono
                    <RequiredIndicator invalid={!!fieldState.error} />
                  </PanelFieldLabel>
                  <FormControl>
                    <PhoneInput
                      disabled={disabled}
                      name={field.name}
                      ref={field.ref}
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex items-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() => setAddressOpen((prev) => !prev)}
                className="h-9 w-full justify-between gap-2 text-xs font-normal text-muted-foreground hover:text-foreground"
              >
                <span className="flex items-center gap-1.5">
                  <MapPin className="size-3.5" />
                  {showAddress
                    ? "Ocultar dirección"
                    : "Agregar dirección (opcional)"}
                </span>
                <ChevronDown
                  className={cn(
                    "size-3.5 transition-transform duration-150",
                    showAddress && "rotate-180",
                  )}
                />
              </Button>
            </div>
          </div>

          {showAddress && (
            <div className="grid gap-3 border-t border-border/50 pt-3 sm:grid-cols-2">
              <GeoAddressFields
                control={control}
                prefix={`personal_references.${index}.`}
                disabled={disabled}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Bloques de datos del empleado —personales, contacto y referencias personales—,
 * compartidos en alta, edición, revisión de solicitudes y registro público.
 */
export function EmployeeFormFields({
  control,
  disabled,
  isEditing,
  existingPhotoUrl,
  hidePhoto = false,
  showPersonalReferences = true,
}: Props) {
  const firstName = useWatch({ control, name: "first_name" });
  const lastName = useWatch({ control, name: "last_name" });
  const removePhoto = useWatch({ control, name: "remove_photo" });
  const { setValue, formState } = useFormContext<EmployeeFormValues>();
  const {
    fields: referenceFields,
    append: appendReference,
    remove: removeReference,
  } = useFieldArray({
    control,
    name: "personal_references",
  });
  const [openRefIndex, setOpenRefIndex] = useState<number | null>(null);
  const todayIso = toCalendarPayload(companyNow()) ?? "";

  const refErrors = formState.errors.personal_references;
  const firstInvalidRefIndex = Array.isArray(refErrors)
    ? refErrors.findIndex((entry) => Boolean(entry))
    : -1;
  const openRefHasError =
    openRefIndex !== null &&
    Array.isArray(refErrors) &&
    Boolean(refErrors[openRefIndex]);
  const effectiveOpenRefIndex =
    firstInvalidRefIndex >= 0 && !openRefHasError
      ? firstInvalidRefIndex
      : openRefIndex;

  const handleAddReference = () => {
    const nextIndex = referenceFields.length;
    appendReference({
      first_name: "",
      last_name: "",
      relationship: "",
      phone: "",
      years_known: "",
      address: "",
      parish: "",
      municipality: "",
      city: "",
      state: "",
      country: "",
    });
    setOpenRefIndex(nextIndex);
  };

  const handleRemoveReference = (index: number) => {
    removeReference(index);
    setOpenRefIndex((current) => {
      if (current === null) return null;
      if (current === index) return null;
      return current > index ? current - 1 : current;
    });
  };

  return (
    <>
      <PanelSection
        icon={UserRound}
        title="Datos personales"
        hint="Como figura la persona en sus documentos."
      >
        <div
          className={cn(
            "grid gap-5",
            !hidePhoto && "md:grid-cols-[auto_1fr] md:gap-6",
          )}
        >
          {!hidePhoto && (
            <FormField
              control={control}
              name="profile_photo"
              render={({ field }) => (
                <FormItem className="flex justify-center md:block">
                  <EmployeePhotoField
                    file={field.value}
                    onFileChange={field.onChange}
                    existingUrl={existingPhotoUrl}
                    removed={removePhoto}
                    onRemovedChange={(removed) =>
                      setValue("remove_photo", removed, { shouldDirty: true })
                    }
                    initials={initialsOf({
                      first_name: firstName,
                      last_name: lastName,
                    })}
                    disabled={disabled}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
          <div className="grid content-start gap-4 sm:grid-cols-2">
            <TextRow
              control={control}
              name="first_name"
              label="Nombre"
              placeholder="Ej: JUAN"
              required
              uppercase
              disabled={disabled}
            />
            <TextRow
              control={control}
              name="middle_name"
              label="Segundo nombre"
              placeholder="Ej: DAVID"
              uppercase
              disabled={disabled}
            />
            <TextRow
              control={control}
              name="last_name"
              label="Apellido"
              placeholder="Ej: PÉREZ"
              required
              uppercase
              disabled={disabled}
            />
            <TextRow
              control={control}
              name="second_last_name"
              label="Segundo apellido"
              placeholder="Ej: ALFONSO"
              uppercase
              disabled={disabled}
            />
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {/* Fila 1: Cédula | RIF */}
          <div className="grid grid-cols-[4.25rem_1fr] gap-2">
            <FormField
              control={control}
              name="dni_type"
              render={({ field }) => (
                <FormItem>
                  <PanelFieldLabel preventClick>Doc.</PanelFieldLabel>
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={disabled}
                  >
                    <FormControl>
                      <SelectTrigger
                        className={cn(selectTriggerClass, "w-full")}
                      >
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="min-w-0">
                      {DNI_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />

            <TextRow
              control={control}
              name="dni"
              label="Cédula"
              placeholder="Ej: 12345678"
              required
              digitsOnly
              disabled={disabled || isEditing}
              maxLength={20}
              inputClassName="tabular-nums"
              hint={isEditing ? "No se puede cambiar." : undefined}
            />
          </div>

          <div className="grid grid-cols-[4.25rem_1fr] gap-2">
            <FormField
              control={control}
              name="rif_type"
              render={({ field }) => (
                <FormItem>
                  <PanelFieldLabel preventClick>Tipo</PanelFieldLabel>
                  <Select
                    value={field.value || "V"}
                    onValueChange={field.onChange}
                    disabled={disabled}
                  >
                    <FormControl>
                      <SelectTrigger
                        className={cn(selectTriggerClass, "w-full")}
                      >
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="min-w-0">
                      {RIF_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />

            <TextRow
              control={control}
              name="rif"
              label="RIF"
              placeholder="Ej: 123456789"
              digitsOnly
              disabled={disabled}
              maxLength={15}
              inputClassName="tabular-nums"
            />
          </div>

          {/* Fila 2: Tipo de sangre | Fecha de nacimiento */}
          <FormField
            control={control}
            name="blood_type"
            render={({ field }) => (
              <FormItem>
                <PanelFieldLabel preventClick>Tipo de sangre</PanelFieldLabel>
                <Select
                  value={field.value || "none"}
                  onValueChange={(value) =>
                    field.onChange(value === "none" ? "" : value)
                  }
                  disabled={disabled}
                >
                  <FormControl>
                    <SelectTrigger className={cn(selectTriggerClass, "w-full")}>
                      <SelectValue placeholder="Sin indicar" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="none">Sin indicar</SelectItem>
                    {BLOOD_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <DateRow
            control={control}
            name="birth_date"
            label="Fecha de nacimiento"
            max={todayIso}
            disabled={disabled}
          />

          {/* Fila 3: Género | Nivel académico */}
          <SelectRow
            control={control}
            name="gender"
            label="Género"
            placeholder="Seleccione..."
            required
            disabled={disabled}
            options={[
              { id: "MALE", label: "Hombre" },
              { id: "FEMALE", label: "Mujer" },
            ]}
          />

          <FormField
            control={control}
            name="education_level"
            render={({ field }) => (
              <FormItem>
                <PanelFieldLabel preventClick>Nivel académico</PanelFieldLabel>
                <Select
                  value={field.value || "none"}
                  onValueChange={(value) =>
                    field.onChange(value === "none" ? "" : value)
                  }
                  disabled={disabled}
                >
                  <FormControl>
                    <SelectTrigger className={cn(selectTriggerClass, "w-full")}>
                      <SelectValue placeholder="Sin indicar" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="none">Sin indicar</SelectItem>
                    {EDUCATION_LEVEL_OPTIONS.map((option) => (
                      <SelectItem key={option.id} value={option.id}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Fila 4: Estado civil */}
          <FormField
            control={control}
            name="marital_status"
            render={({ field }) => (
              <FormItem>
                <PanelFieldLabel preventClick>Estado civil</PanelFieldLabel>
                <Select
                  value={field.value || "none"}
                  onValueChange={(value) =>
                    field.onChange(value === "none" ? "" : value)
                  }
                  disabled={disabled}
                >
                  <FormControl>
                    <SelectTrigger className={cn(selectTriggerClass, "w-full")}>
                      <SelectValue placeholder="Sin indicar" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="none">Sin indicar</SelectItem>
                    {MARITAL_STATUS_OPTIONS.map((option) => (
                      <SelectItem key={option.id} value={option.id}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </PanelSection>

      <PanelSection
        icon={Contact}
        title="Contacto y dirección"
        hint="Cómo comunicarse y ubicar a la persona. Es opcional."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <TextRow
            control={control}
            name="email"
            label="Correo personal"
            type="email"
            placeholder="Ej: correo@ejemplo.com"
            disabled={disabled}
            autoComplete="email"
          />

          <FormField
            control={control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <PanelFieldLabel>Teléfono</PanelFieldLabel>
                <FormControl>
                  <PhoneInput
                    disabled={disabled}
                    name={field.name}
                    ref={field.ref}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <GeoAddressFields control={control} disabled={disabled} />
        </div>
      </PanelSection>

      {showPersonalReferences && (
        <PanelSection
          icon={Users}
          title="Referencias personales"
          hint="Opcional. También funcionan como contactos de emergencia (máximo 3)."
          action={
            <span className="text-xs font-medium text-muted-foreground tabular-nums">
              {referenceFields.length} / 3
            </span>
          }
        >
          <div className="space-y-2.5">
            {referenceFields.length > 0 && (
              <TooltipProvider delayDuration={200}>
                <div className="space-y-2">
                  {referenceFields.map((refField, index) => (
                    <PersonalReferenceCard
                      key={refField.id}
                      control={control}
                      index={index}
                      expanded={effectiveOpenRefIndex === index}
                      hasError={
                        Array.isArray(refErrors) && Boolean(refErrors[index])
                      }
                      onToggle={() =>
                        setOpenRefIndex((current) =>
                          (current === null ? effectiveOpenRefIndex : current) ===
                          index
                            ? null
                            : index,
                        )
                      }
                      onRemove={() => handleRemoveReference(index)}
                      disabled={disabled}
                    />
                  ))}
                </div>
              </TooltipProvider>
            )}

            {referenceFields.length < 3 && (
              <button
                type="button"
                disabled={disabled}
                onClick={handleAddReference}
                className={cn(
                  "flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-border/80 bg-muted/20 px-3 py-2.5 text-xs font-medium text-muted-foreground transition-colors",
                  "hover:border-primary/40 hover:bg-muted/40 hover:text-foreground",
                  "disabled:pointer-events-none disabled:opacity-50",
                )}
              >
                <Plus className="size-3.5" />
                Agregar referencia personal
              </button>
            )}
          </div>
        </PanelSection>
      )}
    </>
  );
}
