"use client";

import { useState } from "react";
import {
  ChevronDown,
  Contact,
  Plus,
  Trash2,
  UserRound,
  Users,
} from "lucide-react";
import {
  type Control,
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
import type {
  BasicDataField,
  BasicDataFieldCooldown,
} from "@/hooks/sistema/usuario/useMyEmployee";
import { companyNow, formatInstant, toCalendarPayload } from "@/lib/date";
import { uppercaseOnBlur } from "@/lib/form-normalize";
import { fullName } from "@/lib/person-name";
import { cn } from "@/lib/utils";
import type {
  BasicDataEmployeeSource,
  BasicDataValues,
} from "./basicDataSchema";
import {
  BLOOD_TYPES,
  EDUCATION_LEVEL_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  RELATIONSHIP_OPTIONS,
  RIF_TYPES,
} from "./employeeSchema";
import { GeoLocationField } from "./GeoAddressFields";

interface Props {
  control: Control<BasicDataValues>;
  employee: BasicDataEmployeeSource;
  disabled?: boolean;
  /** Cooldowns por campo (14 días en Mi Cuenta); omitir en enlace público. */
  cooldowns?: Partial<Record<BasicDataField, BasicDataFieldCooldown>>;
  timeZone?: string;
}

const LOCATION_FIELDS: BasicDataField[] = [
  "country",
  "state",
  "city",
  "municipality",
  "parish",
];

function BasicDataReferenceCard({
  control,
  index,
  expanded,
  hasError,
  isExisting,
  hasSavedLocation,
  canRemove,
  onToggle,
  onRemove,
  disabled,
}: {
  control: Control<BasicDataValues>;
  index: number;
  expanded: boolean;
  hasError?: boolean;
  isExisting: boolean;
  hasSavedLocation: boolean;
  canRemove: boolean;
  onToggle: () => void;
  onRemove: () => void;
  disabled?: boolean;
}) {
  const refValue = useWatch({
    control,
    name: `personal_references.${index}`,
  });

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
        "overflow-hidden rounded-lg border bg-muted/15 transition-colors",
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

        {canRemove && (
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
        )}
      </div>

      {expanded && (
        <div className="space-y-3 border-t border-border/60 bg-background/80 p-3">
          {isExisting && (
            <p className="text-xs text-muted-foreground">
              Solo puede actualizar el teléfono y la dirección de referencias ya
              registradas. Para cambiar otros datos, comuníquese con Recursos
              Humanos.
            </p>
          )}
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
                      disabled={disabled || isExisting}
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
                      disabled={disabled || isExisting}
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
                    disabled={disabled || isExisting}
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
                      disabled={disabled || isExisting}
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

            <GeoLocationField
              control={control}
              prefix={`personal_references.${index}.`}
              disabled={disabled}
              clearable={!hasSavedLocation}
            />

            <FormField
              control={control}
              name={`personal_references.${index}.address`}
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <PanelFieldLabel>Dirección</PanelFieldLabel>
                  <FormControl>
                    <Input
                      placeholder="Calle, urbanización, edificio o n.º de casa (opcional)"
                      autoComplete="off"
                      maxLength={255}
                      disabled={disabled}
                      className={fieldClass}
                      {...field}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Bloques compartidos para actualizar los datos básicos del empleado
 * (Mi Cuenta y enlace público de actualización): Datos personales,
 * Contacto y dirección (con Ubicación secuencial) y Referencias personales.
 */
export function EmployeeBasicDataFormFields({
  control,
  employee,
  disabled,
  cooldowns,
  timeZone,
}: Props) {
  const { formState } = useFormContext<BasicDataValues>();
  const {
    fields: referenceFields,
    append: appendReference,
    remove: removeReference,
  } = useFieldArray({
    control,
    name: "personal_references",
    keyName: "fieldKey",
  });
  const [openRefIndex, setOpenRefIndex] = useState<number | null>(null);
  const todayIso = toCalendarPayload(companyNow()) ?? "";

  const cooldownOf = (field: BasicDataField) => cooldowns?.[field];
  const isLocked = (field: BasicDataField) => Boolean(cooldownOf(field));
  const cooldownHint = (field: BasicDataField) => {
    const info = cooldownOf(field);
    if (!info) return null;
    const until = formatInstant(info.next_editable_at, "date", timeZone);
    const daysWord = info.days_remaining === 1 ? "día" : "días";
    return `Disponible el ${until} (en ${info.days_remaining} ${daysWord}).`;
  };

  // Si cualquiera de los niveles de ubicación está en cooldown, bloquea Ubicación.
  const activeLocationCooldownField = LOCATION_FIELDS.find((f) =>
    Boolean(cooldowns?.[f]),
  );
  const locationLocked = Boolean(activeLocationCooldownField);
  const locationCooldownHint = activeLocationCooldownField
    ? cooldownHint(activeLocationCooldownField)
    : null;

  const hasSavedLocation = Boolean(
    employee.country ||
    employee.state ||
    employee.city ||
    employee.municipality ||
    employee.parish,
  );
  const existingRefsById = new Map(
    (employee.personal_references ?? [])
      .filter((r) => r.id != null)
      .map((r) => [r.id as number, r]),
  );
  const refsLocked = isLocked("personal_references");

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
      id: null,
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
        hint="Información personal, académica y fiscal."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {/* Fila 1: RIF | Tipo de sangre */}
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
                    disabled={
                      disabled || isLocked("rif") || isLocked("rif_type")
                    }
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

            <FormField
              control={control}
              name="rif"
              render={({ field }) => (
                <FormItem>
                  <PanelFieldLabel>RIF</PanelFieldLabel>
                  <FormControl>
                    <Input
                      inputMode="numeric"
                      placeholder="Ej: 123456789"
                      autoComplete="off"
                      maxLength={15}
                      disabled={disabled || isLocked("rif")}
                      className={cn(fieldClass, "tabular-nums")}
                      {...field}
                      value={field.value ?? ""}
                      onChange={(event) =>
                        field.onChange(event.target.value.replace(/\D+/g, ""))
                      }
                    />
                  </FormControl>
                  {cooldownHint("rif") && (
                    <FormDescription className={hintClass}>
                      {cooldownHint("rif")}
                    </FormDescription>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={control}
            name="blood_type"
            render={({ field }) => (
              <FormItem>
                <PanelFieldLabel preventClick>Tipo de sangre</PanelFieldLabel>
                <Select
                  value={field.value || undefined}
                  onValueChange={field.onChange}
                  disabled={disabled || isLocked("blood_type")}
                >
                  <FormControl>
                    <SelectTrigger className={cn(selectTriggerClass, "w-full")}>
                      <SelectValue placeholder="Seleccione..." />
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
                {cooldownHint("blood_type") && (
                  <FormDescription className={hintClass}>
                    {cooldownHint("blood_type")}
                  </FormDescription>
                )}
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Fila 2: Fecha de nacimiento | Nivel académico */}
          <FormField
            control={control}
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
                    clearable={!employee.birth_date}
                    disabled={disabled || isLocked("birth_date")}
                  />
                </FormControl>
                {cooldownHint("birth_date") && (
                  <FormDescription className={hintClass}>
                    {cooldownHint("birth_date")}
                  </FormDescription>
                )}
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={control}
            name="education_level"
            render={({ field }) => (
              <FormItem>
                <PanelFieldLabel preventClick>Nivel académico</PanelFieldLabel>
                <Select
                  value={field.value || undefined}
                  onValueChange={field.onChange}
                  disabled={disabled || isLocked("education_level")}
                >
                  <FormControl>
                    <SelectTrigger className={cn(selectTriggerClass, "w-full")}>
                      <SelectValue placeholder="Seleccione..." />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {EDUCATION_LEVEL_OPTIONS.map((option) => (
                      <SelectItem key={option.id} value={option.id}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {cooldownHint("education_level") && (
                  <FormDescription className={hintClass}>
                    {cooldownHint("education_level")}
                  </FormDescription>
                )}
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Fila 3: Estado civil */}
          <FormField
            control={control}
            name="marital_status"
            render={({ field }) => (
              <FormItem>
                <PanelFieldLabel preventClick>Estado civil</PanelFieldLabel>
                <Select
                  value={field.value || undefined}
                  onValueChange={field.onChange}
                  disabled={disabled || isLocked("marital_status")}
                >
                  <FormControl>
                    <SelectTrigger className={cn(selectTriggerClass, "w-full")}>
                      <SelectValue placeholder="Seleccione..." />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {MARITAL_STATUS_OPTIONS.map((option) => (
                      <SelectItem key={option.id} value={option.id}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {cooldownHint("marital_status") && (
                  <FormDescription className={hintClass}>
                    {cooldownHint("marital_status")}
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
        title="Contacto y dirección"
        hint="Cómo comunicarse y ubicarle."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <PanelFieldLabel>Correo personal</PanelFieldLabel>
                <FormControl>
                  <Input
                    type="email"
                    placeholder="Ej: correo@ejemplo.com"
                    autoComplete="email"
                    maxLength={255}
                    disabled={disabled || isLocked("email")}
                    className={fieldClass}
                    {...field}
                    value={field.value ?? ""}
                  />
                </FormControl>
                {cooldownHint("email") && (
                  <FormDescription className={hintClass}>
                    {cooldownHint("email")}
                  </FormDescription>
                )}
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <PanelFieldLabel>Teléfono</PanelFieldLabel>
                <FormControl>
                  <PhoneInput
                    disabled={disabled || isLocked("phone")}
                    name={field.name}
                    ref={field.ref}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                  />
                </FormControl>
                {cooldownHint("phone") && (
                  <FormDescription className={hintClass}>
                    {cooldownHint("phone")}
                  </FormDescription>
                )}
                <FormMessage />
              </FormItem>
            )}
          />

          <GeoLocationField
            control={control}
            disabled={disabled || locationLocked}
            clearable={!hasSavedLocation}
            hint={locationCooldownHint ?? undefined}
          />

          <FormField
            control={control}
            name="address"
            render={({ field }) => (
              <FormItem>
                <PanelFieldLabel>Dirección</PanelFieldLabel>
                <FormControl>
                  <Input
                    placeholder="Calle, urbanización, edificio o n.º de casa"
                    autoComplete="street-address"
                    maxLength={255}
                    disabled={disabled || isLocked("address")}
                    className={fieldClass}
                    {...field}
                    value={field.value ?? ""}
                  />
                </FormControl>
                {cooldownHint("address") && (
                  <FormDescription className={hintClass}>
                    {cooldownHint("address")}
                  </FormDescription>
                )}
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </PanelSection>

      <PanelSection
        icon={Users}
        title="Referencias personales"
        hint="También funcionan como contactos de emergencia (máximo 3)."
        action={
          <span className="text-xs font-medium text-muted-foreground tabular-nums">
            {referenceFields.length} / 3
          </span>
        }
      >
        <div className="space-y-2.5">
          {cooldownHint("personal_references") && (
            <p className={hintClass}>{cooldownHint("personal_references")}</p>
          )}

          {referenceFields.length > 0 && (
            <TooltipProvider delayDuration={200}>
              <div className="space-y-2">
                {referenceFields.map((refField, index) => {
                  const existingRef =
                    refField.id != null
                      ? existingRefsById.get(refField.id)
                      : undefined;
                  const isExisting = Boolean(existingRef);
                  const hasSavedRefLocation = Boolean(
                    existingRef?.country ||
                    existingRef?.state ||
                    existingRef?.city ||
                    existingRef?.municipality ||
                    existingRef?.parish,
                  );

                  return (
                    <BasicDataReferenceCard
                      key={refField.fieldKey}
                      control={control}
                      index={index}
                      expanded={effectiveOpenRefIndex === index}
                      hasError={
                        Array.isArray(refErrors) && Boolean(refErrors[index])
                      }
                      isExisting={isExisting}
                      hasSavedLocation={hasSavedRefLocation}
                      canRemove={!refsLocked && !isExisting}
                      onToggle={() =>
                        setOpenRefIndex((current) =>
                          (current === null
                            ? effectiveOpenRefIndex
                            : current) === index
                            ? null
                            : index,
                        )
                      }
                      onRemove={() => handleRemoveReference(index)}
                      disabled={disabled || refsLocked}
                    />
                  );
                })}
              </div>
            </TooltipProvider>
          )}

          {referenceFields.length < 3 && !refsLocked && (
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
    </>
  );
}
