"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useParams } from "next/navigation";
import { zodResolver } from "@/lib/zod-resolver";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import {
  AlertOctagon,
  CalendarDays,
  Check,
  ChevronsUpDown,
  Loader2,
  MapPin,
  Paperclip,
  Send,
  UserRound,
  X,
} from "lucide-react";

import {
  useCreateObligatoryReport,
  useUpdateObligatoryReport,
} from "@/actions/mantenimiento/sms/reporte_obligatorio/actions";
import { ReportSubmittedCard } from "@/app/[company]/general/reporte/_components/ReportSubmittedCard";
import {
  applyServerFieldErrors,
  invalidFormHandler,
  serverFieldErrors,
  type FieldLabels,
} from "@/components/forms/mantenimiento/almacen/_components/form-feedback";
import {
  fieldClass,
  selectTriggerClass,
  textareaClass,
  triggerButtonClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import {
  PanelFieldLabel,
  PanelSection,
  SwitchRow,
} from "@/components/forms/PanelSection";
import FolderSelect from "@/components/library/FolderSelect";
import { DateField } from "@/components/misc/DateField";
import { FilePickerField } from "@/components/misc/FilePickerField";
import { TagBadge } from "@/components/misc/TagBadge";
import { TimeField } from "@/components/misc/TimeField";
import { TurnstileWidget } from "@/components/security/TurnstileWidget";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/PhoneInput";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { useTurnstileCaptcha } from "@/hooks/security/useTurnstileCaptcha";
import { useGetLocationsByCompany } from "@/hooks/sistema/useGetLocationsByCompany";
import { useObjectUrl } from "@/hooks/useObjectUrl";
import { companyNow, parseCalendarDate, toCalendarPayload } from "@/lib/date";
import { locationShortLabel } from "@/lib/locations";
import { phoneSchema } from "@/lib/phone";
import { cn } from "@/lib/utils";
import { ObligatoryReport } from "@/types/sms/mantenimiento";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const TIME_REGEX = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

// Valores persistidos por el backend en JSON; se conservan intactos.
const OPTIONS_LIST = [
  "ACCIDENTE",
  "AERONAVES QUE RETORNAN CON REPORTES LUEGO DE SERVICIO EN HANGAR 74, C.A.",
  "INCIDENTE GRAVE",
  "PROCEDIMIENTOS DE INCOMING INSPECTION INCOMPLETOS",
  "FALTA DE UTILIZACIÓN DE ELEMENTOS DE PROTECCIÓN PERSONAL",
  "REPUESTOS SIN TARJETAS DE IDENTIFICACIÓN",
  "INTOXICACIÓN CON QUIMICOS",
  "HERRAMIENTAS EXTRAVIADAS",
  "DAÑOS CAUSADOS POR ELEMENTOS EXTRAÑOS (F.O.D)",
  "CUALQUIER DAÑO QUE SUFRA UNA AERONAVE",
  "EFECTUAR UN TRABAJO MIENTRAS SE ENCUENTRA BAJO LAS INFLUENCIAS DEL ALCOHOL O SUSTANCIAS PROHIBIDAS",
  "UTILIZACIÓN DE UNA HERRAMIENTA NO CALIBRADA O CON EL PERIODO DE CALIBRACIÓN VENCIDO",
] as const;

const FIELD_LABELS: FieldLabels = {
  incident_location_id: "Base del incidente",
  report_location_id: "Base donde se genera",
  description: "Descripción del suceso",
  name: "Nombre",
  last_name: "Apellido",
  phone: "Teléfono",
  email: "Correo electrónico",
  report_date: "Fecha del reporte",
  incident_date: "Fecha del incidente",
  incident_time: "Hora del incidente",
  report_time: "Hora del reporte",
  incidents: "Incidentes",
  other_incidents: "Otros incidentes",
  image: "Imagen general",
  document: "Documento adjunto",
  library_folder_paths: "Carpetas en biblioteca",
};

interface FormProps {
  isEditing?: boolean;
  initialData?: ObligatoryReport;
  onClose: () => void;
  requireCaptcha?: boolean;
}

const toInitialDateString = (value?: string | Date | null): string => {
  if (value) {
    const parsed = parseCalendarDate(value);
    const iso = toCalendarPayload(parsed);
    if (iso) return iso;
  }
  return toCalendarPayload(companyNow()) ?? "";
};

const parseInitialIncidents = (raw?: string | null): string[] => {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((v) => typeof v === "string")
      : [];
  } catch {
    return [];
  }
};

export function CreateGenObliReport({
  onClose,
  isEditing = false,
  initialData,
  requireCaptcha = false,
}: FormProps) {
  const { company } = useParams<{ company: string }>();
  const { isAuthenticated } = useAuth();
  const { createObligatoryReport } = useCreateObligatoryReport();
  const { updateObligatoryReport } = useUpdateObligatoryReport();
  const captcha = useTurnstileCaptcha(requireCaptcha);
  const { data: locations, isLoading: isLocationsLoading } =
    useGetLocationsByCompany(company);

  const [showOtherInput, setShowOtherInput] = useState(
    Boolean(initialData?.other_incidents),
  );
  const [incidentsOpen, setIncidentsOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const todayIso = toCalendarPayload(companyNow()) ?? "";

  const formSchema = useMemo(
    () =>
      z
        .object({
          incident_location_id: z
            .string()
            .min(1, "Seleccione la base del incidente."),
          report_location_id: z
            .string()
            .min(1, "Seleccione la base donde se genera."),
          description: z
            .string()
            .trim()
            .min(3, "La descripción del suceso es obligatoria."),
          name: z.string().trim().min(1, "Ingrese el nombre."),
          last_name: z.string().trim().min(1, "Ingrese el apellido."),
          phone: phoneSchema().optional().or(z.literal("")),
          email: z
            .string()
            .trim()
            .email("Ingrese un correo electrónico válido.")
            .max(
              255,
              "El correo electrónico no debe exceder los 255 caracteres.",
            )
            .optional()
            .or(z.literal("")),
          report_date: z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}$/, "Seleccione una fecha válida."),
          incident_date: z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}$/, "Seleccione una fecha válida."),
          incident_time: z
            .string()
            .regex(TIME_REGEX, "Ingrese una hora válida en formato 24 h."),
          report_time: z
            .string()
            .regex(TIME_REGEX, "Ingrese una hora válida en formato 24 h."),
          incidents: z.array(z.string()).optional().default([]),
          other_incidents: z.string().trim().optional().default(""),
          image: z
            .instanceof(File)
            .refine(
              (file) => file.size <= MAX_FILE_BYTES,
              "La imagen no debe superar los 10 MB.",
            )
            .refine(
              (file) =>
                ["image/jpeg", "image/png", "image/webp"].includes(file.type),
              "Solo se admiten imágenes JPG, PNG o WebP.",
            )
            .optional(),
          document: z
            .instanceof(File)
            .refine(
              (file) => file.size <= MAX_FILE_BYTES,
              "El documento no debe superar los 10 MB.",
            )
            .refine(
              (file) => file.type === "application/pdf",
              "Solo se permiten archivos PDF.",
            )
            .optional(),
          library_folder_paths: z.array(z.string()).optional().default([]),
        })
        .superRefine((values, ctx) => {
          const hasIncidents = (values.incidents?.length ?? 0) > 0;
          const hasOther = (values.other_incidents ?? "").trim() !== "";
          if (!hasIncidents && !hasOther) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: [showOtherInput ? "other_incidents" : "incidents"],
              message: showOtherInput
                ? "Describa el incidente ocurrido."
                : "Seleccione al menos un incidente o active «Otros incidentes».",
            });
          }
        }),
    [showOtherInput],
  );

  type FormSchemaType = z.infer<typeof formSchema>;

  const form = useForm<FormSchemaType>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      report_date: toInitialDateString(initialData?.report_date),
      report_time: initialData?.report_time
        ? initialData.report_time.substring(0, 5)
        : "00:00",
      incident_date: toInitialDateString(initialData?.incident_date),
      incident_time: initialData?.incident_time
        ? initialData.incident_time.substring(0, 5)
        : "00:00",
      incident_location_id:
        initialData?.incident_location?.id?.toString() ?? "",
      report_location_id: initialData?.report_location?.id?.toString() ?? "",
      name: initialData?.name ?? "",
      last_name: initialData?.last_name ?? "",
      phone: initialData?.phone_number ?? initialData?.phone ?? "",
      email: initialData?.email ?? "",
      incidents: parseInitialIncidents(initialData?.incidents),
      other_incidents: initialData?.other_incidents ?? "",
      description: initialData?.description ?? "",
      library_folder_paths: initialData?.library_folder_paths ?? [],
    },
  });

  const selectedIncidents = useWatch({
    control: form.control,
    name: "incidents",
  });
  const selectedDocument = useWatch({
    control: form.control,
    name: "document",
  });
  const selectedImage = useWatch({
    control: form.control,
    name: "image",
  });

  const imagePreviewUrl = useObjectUrl(selectedImage);
  const existingImageUrl =
    !imagePreviewUrl &&
    initialData?.image &&
    typeof initialData.image === "string"
      ? initialData.image.startsWith("data:image")
        ? initialData.image
        : `data:image/jpeg;base64,${initialData.image}`
      : null;
  const previewSrc = imagePreviewUrl ?? existingImageUrl;

  const handleToggleOtherIncidents = (checked: boolean) => {
    setShowOtherInput(checked);
    if (checked) {
      form.setValue("incidents", [], { shouldValidate: true });
      form.clearErrors("incidents");
    } else {
      form.setValue("other_incidents", "", { shouldValidate: true });
      form.clearErrors("other_incidents");
    }
  };

  const handleToggleIncidentOption = (option: string) => {
    const current = selectedIncidents ?? [];
    const next = current.includes(option)
      ? current.filter((item) => item !== option)
      : [...current, option];
    form.setValue("incidents", next, { shouldValidate: true });
  };

  const onInvalid = invalidFormHandler(FIELD_LABELS);

  const isBusy =
    createObligatoryReport.isPending ||
    updateObligatoryReport.isPending ||
    form.formState.isSubmitting;

  const onSubmit = async (data: FormSchemaType) => {
    const payload = {
      report_date: data.report_date,
      report_time: `${data.report_time}:00`,
      incident_date: data.incident_date,
      incident_time: `${data.incident_time}:00`,
      incident_location_id: data.incident_location_id,
      report_location_id: data.report_location_id,
      name: data.name,
      last_name: data.last_name,
      phone_number: data.phone || undefined,
      email: data.email || undefined,
      incidents: showOtherInput ? [] : data.incidents,
      other_incidents: showOtherInput ? data.other_incidents : "",
      description: data.description,
      image: data.image,
      document: data.document,
      library_folder_paths: data.library_folder_paths,
    };

    try {
      if (isEditing && initialData) {
        await updateObligatoryReport.mutateAsync({
          company,
          id: initialData.id.toString(),
          data: {
            ...payload,
            status: initialData.status,
          },
        });
      } else {
        const captchaToken = captcha.requireToken();
        if (captcha.enabled && !captchaToken) return;

        await createObligatoryReport.mutateAsync({
          company,
          data: {
            ...payload,
            status: "IN_PROCESS",
            ...(captchaToken ? { captcha_token: captchaToken } : {}),
          },
        });
      }
    } catch (error) {
      if (captcha.enabled) captcha.reset();
      const fieldErrors = serverFieldErrors(error);
      if (fieldErrors) {
        const normalizedErrors = { ...fieldErrors };
        if (normalizedErrors.phone_number && !normalizedErrors.phone) {
          normalizedErrors.phone = normalizedErrors.phone_number;
          delete normalizedErrors.phone_number;
        }
        applyServerFieldErrors(form.setError, normalizedErrors, FIELD_LABELS);
      }
      return;
    }

    if (captcha.enabled) captcha.reset();
    const freshToday = toCalendarPayload(companyNow()) ?? "";
    form.reset({
      report_date: freshToday,
      report_time: "00:00",
      incident_date: freshToday,
      incident_time: "00:00",
      incident_location_id: "",
      report_location_id: "",
      name: "",
      last_name: "",
      phone: "",
      email: "",
      incidents: [],
      other_incidents: "",
      description: "",
      image: undefined,
      document: undefined,
      library_folder_paths: [],
    });
    setShowOtherInput(false);
    if (!isEditing && (!isAuthenticated || requireCaptcha)) {
      setSubmitted(true);
    }
    onClose();
  };

  if (submitted) {
    return (
      <ReportSubmittedCard
        companySlug={company ?? ""}
        reportType="obligatorio"
        onSubmitAnother={() => setSubmitted(false)}
      />
    );
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit, onInvalid)}
        className="flex w-full flex-col gap-5"
      >
        <div data-tour="obligatorio-fechas">
          <PanelSection
            icon={CalendarDays}
            title="1. Fechas y horas"
            hint="Indique cuándo ocurrió el incidente y la fecha y hora de emisión del reporte."
            action={<TagBadge tone="sky">H74-SMS-002</TagBadge>}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="report_date"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel>Fecha del reporte *</PanelFieldLabel>
                    <FormControl>
                      <DateField
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        name={field.name}
                        ref={field.ref}
                        max={todayIso}
                        clearable={false}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="report_time"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel>Hora del reporte *</PanelFieldLabel>
                    <FormControl>
                      <TimeField
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        name={field.name}
                        ref={field.ref}
                        clearable={false}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="incident_date"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel>Fecha del incidente *</PanelFieldLabel>
                    <FormControl>
                      <DateField
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        name={field.name}
                        ref={field.ref}
                        max={todayIso}
                        clearable={false}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="incident_time"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel>Hora del incidente *</PanelFieldLabel>
                    <FormControl>
                      <TimeField
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        name={field.name}
                        ref={field.ref}
                        clearable={false}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </PanelSection>
        </div>

        <div data-tour="obligatorio-ubicacion">
          <PanelSection
            icon={MapPin}
            title="2. Ubicaciones"
            hint="Seleccione la base donde ocurrió el incidente y la base desde la que reporta."
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="incident_location_id"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel preventClick>
                      Base del incidente *
                    </PanelFieldLabel>
                    {isLocationsLoading ? (
                      <div className="flex h-10 items-center gap-2 rounded-lg border border-border/60 bg-muted/40 px-3 text-sm text-muted-foreground">
                        <Loader2 className="size-4 shrink-0 animate-spin" />
                        Cargando bases...
                      </div>
                    ) : (
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className={selectTriggerClass}>
                            <SelectValue placeholder="Seleccione una base" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {locations?.map((loc) => (
                            <SelectItem key={loc.id} value={loc.id.toString()}>
                              {locationShortLabel(loc)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="report_location_id"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel preventClick>
                      Base donde se genera *
                    </PanelFieldLabel>
                    {isLocationsLoading ? (
                      <div className="flex h-10 items-center gap-2 rounded-lg border border-border/60 bg-muted/40 px-3 text-sm text-muted-foreground">
                        <Loader2 className="size-4 shrink-0 animate-spin" />
                        Cargando bases...
                      </div>
                    ) : (
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className={selectTriggerClass}>
                            <SelectValue placeholder="Seleccione una base" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {locations?.map((loc) => (
                            <SelectItem key={loc.id} value={loc.id.toString()}>
                              {locationShortLabel(loc)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </PanelSection>
        </div>

        <PanelSection
          icon={UserRound}
          title="3. Datos del reportante"
          hint="Indique su nombre y datos de contacto para seguimiento del reporte."
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <PanelFieldLabel>Nombre *</PanelFieldLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="Ej. Juan"
                      className={fieldClass}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="last_name"
              render={({ field }) => (
                <FormItem>
                  <PanelFieldLabel>Apellido *</PanelFieldLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="Ej. Pérez"
                      className={fieldClass}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <PanelFieldLabel>Correo electrónico</PanelFieldLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="email"
                      placeholder="correo@ejemplo.com"
                      className={fieldClass}
                    />
                  </FormControl>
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
          </div>
        </PanelSection>

        <div data-tour="obligatorio-incidentes">
          <PanelSection
            icon={AlertOctagon}
            title="4. Detalles del suceso"
            hint="Seleccione el tipo de incidente y relate con detalle lo ocurrido."
          >
            <div className="flex flex-col gap-4">
              {!showOtherInput && (
                <FormField
                  control={form.control}
                  name="incidents"
                  render={() => (
                    <FormItem>
                      <PanelFieldLabel preventClick>
                        Incidentes *
                      </PanelFieldLabel>
                      <Popover
                        open={incidentsOpen}
                        onOpenChange={setIncidentsOpen}
                      >
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              type="button"
                              variant="outline"
                              role="combobox"
                              aria-expanded={incidentsOpen}
                              className={cn(
                                triggerButtonClass,
                                !(selectedIncidents?.length ?? 0) &&
                                  "text-muted-foreground",
                              )}
                            >
                              <span className="min-w-0 truncate">
                                {selectedIncidents &&
                                selectedIncidents.length > 0
                                  ? `${selectedIncidents.length} ${
                                      selectedIncidents.length === 1
                                        ? "incidente seleccionado"
                                        : "incidentes seleccionados"
                                    }`
                                  : "Seleccione uno o más incidentes"}
                              </span>
                              <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent
                          align="center"
                          collisionPadding={12}
                          className="w-(--radix-popover-trigger-width) max-w-[calc(100vw-2rem)] overflow-hidden p-0"
                        >
                          <Command>
                            <CommandInput
                              placeholder="Buscar incidente..."
                              className="max-sm:text-base"
                            />
                            <CommandList className="max-h-64">
                              <CommandEmpty>
                                No se encontraron opciones.
                              </CommandEmpty>
                              <CommandGroup>
                                {OPTIONS_LIST.map((option) => {
                                  const isSelected =
                                    selectedIncidents?.includes(option) ??
                                    false;
                                  return (
                                    <CommandItem
                                      key={option}
                                      value={option}
                                      onSelect={() =>
                                        handleToggleIncidentOption(option)
                                      }
                                      className="items-start gap-2 py-2"
                                    >
                                      <Check
                                        className={cn(
                                          "mt-0.5 size-4 shrink-0 text-primary",
                                          isSelected
                                            ? "opacity-100"
                                            : "opacity-0",
                                        )}
                                      />
                                      <span className="min-w-0 flex-1 text-sm leading-snug wrap-anywhere">
                                        {option}
                                      </span>
                                    </CommandItem>
                                  );
                                })}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>

                      {selectedIncidents && selectedIncidents.length > 0 && (
                        <div className="flex flex-wrap gap-2 rounded-lg border border-border/60 bg-muted/20 p-3">
                          {selectedIncidents.map((item) => (
                            <TagBadge
                              key={item}
                              tone="amber"
                              className="h-auto max-w-full py-1 whitespace-normal wrap-anywhere"
                            >
                              <span>{item}</span>
                              <button
                                type="button"
                                aria-label={`Quitar incidente ${item}`}
                                onClick={() => handleToggleIncidentOption(item)}
                                className="ml-0.5 rounded-sm p-0.5 text-current/70 transition-colors hover:bg-amber-500/15 hover:text-destructive focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-hidden"
                              >
                                <X className="size-3.5" />
                              </button>
                            </TagBadge>
                          ))}
                        </div>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              <SwitchRow
                id="omac-obligatory-other-incidents"
                checked={showOtherInput}
                onCheckedChange={handleToggleOtherIncidents}
                label="Otros incidentes"
                description="Active esta opción si el suceso no figura en la lista predefinida."
              />

              {showOtherInput && (
                <FormField
                  control={form.control}
                  name="other_incidents"
                  render={({ field }) => (
                    <FormItem>
                      <PanelFieldLabel>
                        Detalle de otros incidentes *
                      </PanelFieldLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="Indique el tipo de incidente ocurrido"
                          className={fieldClass}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              <div
                data-tour="obligatorio-descripcion"
                className="border-t border-border/60 pt-4"
              >
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <PanelFieldLabel>
                        Descripción completa del suceso *
                      </PanelFieldLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          placeholder="Detalle lo ocurrido..."
                          className={cn(textareaClass, "min-h-28")}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>
          </PanelSection>
        </div>

        <div data-tour="obligatorio-archivos">
          <PanelSection
            icon={Paperclip}
            title="5. Evidencia adjunta"
            hint="Opcional. Adjunte una imagen y/o un documento PDF como respaldo."
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="image"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel>Imagen general</PanelFieldLabel>
                    <div className="flex flex-col gap-3">
                      {previewSrc && (
                        <div className="relative h-24 w-24 overflow-hidden rounded-lg border border-border/60 bg-muted/20">
                          <Image
                            src={previewSrc}
                            alt="Vista previa de la imagen adjunta"
                            fill
                            unoptimized
                            className="object-contain p-1"
                          />
                        </div>
                      )}
                      <FormControl>
                        <FilePickerField
                          file={field.value}
                          onChange={field.onChange}
                          acceptedTypes={[
                            "image/jpeg",
                            "image/png",
                            "image/webp",
                          ]}
                          acceptedExtensions={["jpg", "jpeg", "png", "webp"]}
                          typesLabel="JPG, PNG o WebP"
                          maxBytes={MAX_FILE_BYTES}
                          emptyLabel="Seleccionar imagen"
                        />
                      </FormControl>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="document"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel>Documento PDF</PanelFieldLabel>
                    <FormControl>
                      <FilePickerField
                        file={field.value}
                        onChange={field.onChange}
                        acceptedTypes={["application/pdf"]}
                        acceptedExtensions={["pdf"]}
                        typesLabel="PDF"
                        maxBytes={MAX_FILE_BYTES}
                        emptyLabel="Seleccionar documento PDF"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {selectedDocument && isAuthenticated && (
                <FormField
                  control={form.control}
                  name="library_folder_paths"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <PanelFieldLabel preventClick>
                        Carpetas en biblioteca
                      </PanelFieldLabel>
                      <FolderSelect
                        company={company}
                        value={field.value ?? []}
                        onChange={(paths) => field.onChange(paths)}
                      />
                      <p className="text-xs text-muted-foreground">
                        El documento también estará disponible en la biblioteca
                        dentro de estas carpetas.
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>
          </PanelSection>
        </div>

        <div
          className={cn(
            "flex flex-col gap-4 border-t border-border/60 pt-4",
            captcha.enabled && "sm:flex-row sm:items-center sm:justify-between",
          )}
        >
          {captcha.enabled && (
            <div className="w-full space-y-1.5 sm:max-w-sm">
              <TurnstileWidget
                key={captcha.resetKey}
                onVerify={captcha.onVerify}
                onExpire={captcha.onExpire}
                onError={captcha.onError}
              />
              {captcha.error && (
                <p
                  role="alert"
                  className="text-center text-xs text-destructive sm:text-left"
                >
                  {captcha.error}
                </p>
              )}
            </div>
          )}

          <div
            className="flex flex-col-reverse gap-3 sm:ml-auto sm:flex-row sm:justify-end"
            data-tour="obligatorio-submit"
          >
            <Button
              type="submit"
              disabled={isBusy || (captcha.enabled && !captcha.token)}
              className="h-10 min-w-44 gap-2 max-sm:w-full"
            >
              {isBusy ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  {isEditing ? "Guardando cambios..." : "Enviando reporte..."}
                </>
              ) : (
                <>
                  <Send className="size-4" />
                  {isEditing ? "Guardar cambios" : "Enviar reporte"}
                </>
              )}
            </Button>
          </div>
        </div>
      </form>
    </Form>
  );
}
