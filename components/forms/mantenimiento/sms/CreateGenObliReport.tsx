"use client";

import { locationShortLabel } from "@/lib/locations";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { zodResolver } from "@/lib/zod-resolver";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { useState } from "react";
import { useCreateObligatoryReport } from "@/actions/mantenimiento/sms/reporte_obligatorio/actions";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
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
import { invalidFormHandler } from "@/components/forms/mantenimiento/almacen/_components/form-feedback";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { CalendarIcon, Check, ChevronsUpDown, Loader2 } from "lucide-react";
import Image from "next/image";
import { useParams } from "next/navigation";
import { ObligatoryReport } from "@/types/sms/mantenimiento";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useGetLocationsByCompany } from "@/hooks/sistema/useGetLocationsByCompany";
import { PhoneInput } from "@/components/ui/PhoneInput";
import { phoneSchema } from "@/lib/phone";
import { useAuth } from "@/contexts/AuthContext";
import FolderSelect from "@/components/library/FolderSelect";
import { parseCalendarDate, companyNow } from "@/lib/date";
import { TurnstileWidget } from "@/components/security/TurnstileWidget";
import { useTurnstileCaptcha } from "@/hooks/security/useTurnstileCaptcha";

interface FormProps {
  isEditing?: boolean;
  initialData?: ObligatoryReport;
  onClose: () => void;
  requireCaptcha?: boolean;
}

export function CreateGenObliReport({
  onClose,
  initialData,
  requireCaptcha = false,
}: FormProps) {
  const captcha = useTurnstileCaptcha(requireCaptcha);
  const onInvalid = invalidFormHandler({
    incident_location_id: "Ubicación del incidente",
    report_location_id: "Ubicación del reporte",
    description: "Descripción",
    name: "Nombre",
    last_name: "Apellido",
    email: "Correo electrónico",
    report_date: "Fecha del reporte",
    incident_date: "Fecha del incidente",
    incident_time: "Hora del incidente",
    report_time: "Hora del reporte",
    incidents: "Incidentes",
    other_incidents: "Otros incidentes",
    image: "Imagen",
    document: "Documento",
  });

  const FormSchema = z
    .object({
      incident_location_id: z
        .string()
        .min(1, "Debes seleccionar una ubicación"),
      report_location_id: z.string().min(1, "Debes seleccionar una ubicación"),
      description: z.string().min(1, "La descripción es obligatoria"),
      name: z.string().min(1, "El nombre es requerido"),
      last_name: z.string().min(1, "El apellido es requerido"),
      phone: phoneSchema().optional(),
      email: z
        .string()
        .email("Formato de correo inválido")
        .optional()
        .or(z.literal("")),
      report_date: z
        .date({ error: "La fecha de reporte es obligatoria" })
        .refine((val) => !isNaN(val.getTime()), { message: "Fecha inválida" }),
      incident_date: z
        .date({ error: "La fecha de incidente es obligatoria" })
        .refine((val) => !isNaN(val.getTime()), { message: "Fecha inválida" }),
      incident_time: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, {
        message: "Formato de hora inválido (HH:mm)",
      }),
      report_time: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, {
        message: "Formato de hora inválido (HH:mm)",
      }),
      incidents: z.array(z.string()).optional(),
      other_incidents: z.preprocess(
        (val) => (val === null || val === undefined ? "" : val),
        z.string().optional(),
      ),
      image: z
        .instanceof(File)
        .refine((file) => file.size <= 5 * 1024 * 1024, "Max 5MB")
        .refine(
          (file) => ["image/jpeg", "image/png"].includes(file.type),
          "Solo JPEG/PNG",
        )
        .optional(),
      document: z
        .instanceof(File)
        .refine((file) => file.size <= 5 * 1024 * 1024, "Máximo 5MB")
        .refine(
          (file) => file.type === "application/pdf",
          "Solo se permiten archivos PDF",
        )
        .optional(),
      library_folder_paths: z.array(z.string()).optional().default([]),
    })
    .refine(
      (data) => {
        const hasIncidents = data.incidents && data.incidents.length > 0;
        const hasOtherIncidents = data.other_incidents?.trim() !== "";
        return hasIncidents || hasOtherIncidents;
      },
      {
        message: "Debe proporcionar al menos un incidente o descripción",
        path: ["incidents"],
      },
    );

  type FormSchemaType = z.infer<typeof FormSchema>;

  const { createObligatoryReport } = useCreateObligatoryReport();
  const { company } = useParams<{ company: string }>();
  const { isAuthenticated } = useAuth();

  const [showOtherInput, setShowOtherInput] = useState(
    initialData?.other_incidents ? true : false,
  );

  const [open, setOpen] = useState(false);

  const [selectedValues, setSelectedValues] = useState<string[]>(() => {
    if (initialData?.incidents) {
      try {
        return JSON.parse(initialData.incidents);
      } catch (error) {
        return [];
      }
    }
    return [];
  });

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
  ];

  const { data: locations, isLoading: isLocationsLoading } =
    useGetLocationsByCompany(company);
  const form = useForm<FormSchemaType>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      report_date: initialData?.report_date
        ? parseCalendarDate(initialData?.report_date)
        : new Date(),
      report_time: initialData?.report_time
        ? initialData.report_time.substring(0, 5)
        : "00:00",
      incident_date: initialData?.incident_date
        ? parseCalendarDate(initialData?.incident_date)
        : new Date(),
      incident_time: initialData?.incident_time
        ? initialData.incident_time.substring(0, 5)
        : "00:00",
      incident_location_id: initialData?.incident_location?.id.toString(),
      report_location_id: initialData?.report_location?.id?.toString(),
      name: initialData?.name,
      last_name: initialData?.last_name,
      phone: initialData?.phone_number ?? initialData?.phone,
      email: initialData?.email,
      incidents: initialData?.incidents
        ? JSON.parse(initialData.incidents)
        : [],
      other_incidents: initialData?.other_incidents ?? "",
      description: initialData?.description ?? "",
      library_folder_paths: initialData?.library_folder_paths ?? [],
    },
  });

  const selectedDocument = useWatch({
    control: form.control,
    name: "document",
  });

  const onSubmit = async (data: FormSchemaType) => {
    const captchaToken = captcha.requireToken();
    if (captcha.enabled && !captchaToken) return;

    const value = {
      report_date: data.report_date,
      report_time: `${data.report_time}:00`,
      incident_date: data.incident_date,
      incident_time: `${data.incident_time}:00`,
      incident_location_id: data.incident_location_id,
      report_location_id: data.report_location_id,
      name: data.name,
      last_name: data.last_name,
      phone_number: data.phone,
      email: data.email,
      incidents: data.incidents,
      other_incidents: data.other_incidents,
      description: data.description,
      status: "IN_PROCESS",
      image: data.image,
      document: data.document,
      library_folder_paths: data.library_folder_paths,
      ...(captchaToken ? { captcha_token: captchaToken } : {}),
    };

    try {
      await createObligatoryReport.mutateAsync({
        data: value,
        company: company,
      });
    } catch (error) {
      if (captcha.enabled) captcha.reset();
      console.error("Error al crear reporte:", error);
      return;
    }

    form.reset({
      report_date: companyNow(),
      report_time: "00:00",
      incident_date: companyNow(),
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
    });
    setSelectedValues([]);
    setShowOtherInput(false);
    onClose();
  };

  const handleOtherCheckboxChange = (checked: boolean) => {
    setShowOtherInput(checked);
    if (!checked) {
      form.setValue("other_incidents", "");
    }
  };

  const handleOtherInputChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    form.setValue("other_incidents", event.target.value);
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit, onInvalid)}
        className="flex flex-col space-y-5 w-full pb-4"
      >
        {/* Header */}
        <div className="pb-2 border-b border-border/60">
          <FormLabel className="text-base font-semibold">
            H74-SMS-002 REPORTE OBLIGATORIO
          </FormLabel>
        </div>
        {/* --- SECCIÓN 1: FECHAS Y HORAS --- */}
        <div className="space-y-3 p-4 rounded-lg border border-border/60">
          <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            1. Fechas y horas
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Bloque: Reporte */}
            <div className="flex flex-col gap-3">
              <FormField
                control={form.control}
                name="report_date"
                render={({ field }) => (
                  <FormItem className="flex flex-col w-full">
                    <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Fecha de Reporte
                    </FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={cn(
                              "w-full pl-3 text-left font-normal",
                              !field.value && "text-muted-foreground",
                            )}
                          >
                            {field.value ? (
                              format(field.value, "PPP", { locale: es })
                            ) : (
                              <span>Seleccione una fecha</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          autoFocus
                          startMonth={new Date(1980, 0)}
                          endMonth={new Date(new Date().getFullYear(), 11)}
                          captionLayout="dropdown"
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="report_time"
                render={({ field }) => (
                  <FormItem className="w-full">
                    <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Hora del Reporte
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="time"
                        {...field}
                        onChange={(e) => {
                          if (
                            e.target.value.match(
                              /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/,
                            )
                          ) {
                            field.onChange(e.target.value);
                          }
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Bloque: Incidente */}
            <div className="flex flex-col gap-3">
              <FormField
                control={form.control}
                name="incident_date"
                render={({ field }) => (
                  <FormItem className="flex flex-col w-full">
                    <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Fecha de Incidente
                    </FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={cn(
                              "w-full pl-3 text-left font-normal",
                              !field.value && "text-muted-foreground",
                            )}
                          >
                            {field.value ? (
                              format(field.value, "PPP", { locale: es })
                            ) : (
                              <span>Seleccione una fecha</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          autoFocus
                          startMonth={new Date(1980, 0)}
                          endMonth={new Date(new Date().getFullYear(), 11)}
                          captionLayout="dropdown"
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="incident_time"
                render={({ field }) => (
                  <FormItem className="w-full">
                    <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Hora del incidente
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="time"
                        {...field}
                        onChange={(e) => {
                          if (
                            e.target.value.match(
                              /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/,
                            )
                          ) {
                            field.onChange(e.target.value);
                          }
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>
        </div>

        {/* --- SECCIÓN 3: UBICACIONES --- */}
        <div className="space-y-3 p-4 rounded-lg border border-border/60">
          <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            2. Ubicaciones
          </h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:items-start">
            <FormField
              control={form.control}
              name="incident_location_id"
              render={({ field }) => (
                <FormItem className="w-full">
                  <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Base del Incidente
                  </FormLabel>
                  {isLocationsLoading ? (
                    <div className="flex items-center gap-2 p-2 border rounded-md bg-muted">
                      <Loader2 className="h-4 w-4 animate-spin " />
                      <span className="text-sm">Cargando Bases...</span>
                    </div>
                  ) : (
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                      disabled={isLocationsLoading}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Seleccionar Base" />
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
                <FormItem className="w-full">
                  <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Base donde se genera
                  </FormLabel>
                  {isLocationsLoading ? (
                    <div className="flex items-center gap-2 p-2 border rounded-md bg-muted">
                      <Loader2 className="h-4 w-4 animate-spin " />
                      <span className="text-sm">Cargando Bases...</span>
                    </div>
                  ) : (
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                      disabled={isLocationsLoading}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Seleccionar Base" />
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
            />{" "}
          </div>
        </div>
        {/* --- SECCIÓN 3: DATOS DEL REPORTANTE --- */}
        <div className="space-y-3 p-4 rounded-lg border border-border/60">
          <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            3. Datos del Reportante
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Nombre
                  </FormLabel>
                  <FormControl>
                    <Input placeholder="Ej. Juan" {...field} />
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
                  <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Apellido
                  </FormLabel>
                  <FormControl>
                    <Input placeholder="Ej. Pérez" {...field} />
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
                  <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Correo Electrónico (Opcional)
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder="correo@ejemplo.com"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage className="text-xs" />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Teléfono (Opcional)
                  </FormLabel>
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
        </div>

        {/* --- SECCIÓN 4: DETALLES DEL SUCESO --- */}
        <div className="space-y-3 p-4 rounded-lg border border-border/60">
          <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            4. Detalles del Suceso
          </h3>

          <div className="flex flex-col gap-3">
            {!showOtherInput && (
              <FormField
                control={form.control}
                name="incidents"
                render={({ field }) => (
                  <FormItem className="flex flex-col w-full">
                    <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Incidentes
                    </FormLabel>
                    <FormControl>
                      <Popover open={open} onOpenChange={setOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={open}
                            className="w-full sm:w-100 justify-between"
                          >
                            {selectedValues && selectedValues.length > 0 ? (
                              <p>({selectedValues.length}) seleccionados</p>
                            ) : (
                              "Seleccionar opciones..."
                            )}
                            <ChevronsUpDown className="opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-75 sm:w-100 p-0">
                          <Command>
                            <CommandInput placeholder="Buscar opciones..." />
                            <CommandList>
                              <CommandEmpty>
                                No se encontraron opciones.
                              </CommandEmpty>
                              <CommandGroup>
                                {OPTIONS_LIST.map((option) => (
                                  <CommandItem
                                    key={option}
                                    value={option}
                                    onSelect={(currentValue) => {
                                      const isSelected =
                                        selectedValues.includes(currentValue);
                                      const newValues = isSelected
                                        ? selectedValues.filter(
                                            (v) => v !== currentValue,
                                          )
                                        : [...selectedValues, currentValue];
                                      setSelectedValues(newValues);
                                      field.onChange(
                                        newValues.length > 0 ? newValues : [],
                                      );
                                    }}
                                  >
                                    {option}
                                    {selectedValues && (
                                      <Check
                                        className={cn(
                                          "ml-auto",
                                          selectedValues.includes(option)
                                            ? "opacity-100"
                                            : "opacity-0",
                                        )}
                                      />
                                    )}
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="other_incidents"
              render={() => (
                <FormItem className="space-y-2">
                  <div className="flex flex-row items-center space-x-3">
                    <FormControl>
                      <Checkbox
                        checked={showOtherInput}
                        onCheckedChange={handleOtherCheckboxChange}
                      />
                    </FormControl>
                    <FormLabel className="text-sm font-normal">
                      Otros incidentes
                    </FormLabel>
                  </div>
                  {showOtherInput && (
                    <FormControl>
                      <Input
                        type="text"
                        placeholder="Detalles del incidente"
                        {...form.register("other_incidents")}
                        onChange={handleOtherInputChange}
                      />
                    </FormControl>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Descripción Completa del Suceso
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      className="min-h-25"
                      placeholder="Detalle lo ocurrido..."
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>

        {/* --- SECCIÓN 5: ADJUNTOS --- */}
        <div className="space-y-3 p-4 rounded-lg border border-border/60">
          <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            5. Evidencia Adjunta
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="image"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Imagen General (JPEG/PNG)
                  </FormLabel>
                  <div className="flex items-center gap-4 mt-2">
                    {field.value ? (
                      <div className="relative h-16 w-16">
                        <Image
                          src={URL.createObjectURL(field.value)}
                          alt="Preview"
                          width={64}
                          height={64}
                          className="rounded-md object-cover"
                        />
                      </div>
                    ) : initialData?.image &&
                      typeof initialData.image === "string" ? (
                      <div className="relative h-16 w-16">
                        <Image
                          src={
                            initialData.image.startsWith("data:image")
                              ? initialData.image
                              : `data:image/jpeg;base64,${initialData.image}`
                          }
                          alt="Preview"
                          width={64}
                          height={64}
                          className="rounded-md object-cover"
                        />
                      </div>
                    ) : null}
                    <FormControl>
                      <Input
                        type="file"
                        accept="image/jpeg, image/png"
                        onChange={(e) => field.onChange(e.target.files?.[0])}
                        className="cursor-pointer file:cursor-pointer"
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
                  <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Documento adjunto (PDF)
                  </FormLabel>
                  <div className="flex flex-col gap-3 mt-2">
                    {field.value ? (
                      <p className="text-sm text-muted-foreground border border-border/60 rounded-md bg-muted/20 px-3 py-2">
                        {field.value.name}
                      </p>
                    ) : null}
                    <FormControl>
                      <Input
                        type="file"
                        accept="application/pdf"
                        onChange={(e) => field.onChange(e.target.files?.[0])}
                        className="cursor-pointer file:cursor-pointer"
                      />
                    </FormControl>
                  </div>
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
                    <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Carpetas en Librería
                    </FormLabel>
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
        </div>

        {/* --- FOOTER / SUBMIT --- */}
        <div className="flex flex-col gap-4 mt-4">
          {captcha.enabled && (
            <div className="space-y-2">
              <TurnstileWidget
                key={captcha.resetKey}
                onVerify={captcha.onVerify}
                onExpire={captcha.onExpire}
                onError={captcha.onError}
              />
              {captcha.error && (
                <p
                  role="alert"
                  className="text-sm text-destructive text-center"
                >
                  {captcha.error}
                </p>
              )}
            </div>
          )}
          <Button
            type="submit"
            disabled={
              createObligatoryReport.isPending ||
              (captcha.enabled && !captcha.token)
            }
            className="w-full h-10"
          >
            {createObligatoryReport.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              "Enviar reporte"
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}
