"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { zodResolver } from "@/lib/zod-resolver";
import { useForm, useWatch } from "react-hook-form";
import {
  AlertOctagon,
  CalendarDays,
  Check,
  ChevronsUpDown,
  Loader2,
  MapPin,
  Paperclip,
  Plane,
  Send,
  Users,
  X,
} from "lucide-react";

import {
  useCreateObligatoryReport,
  useUpdateObligatoryReport,
} from "@/actions/sms/reporte_obligatorio/actions";
import {
  applyServerFieldErrors,
  invalidFormHandler,
  serverFieldErrors,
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
import { useGetAircraftAcronyms } from "@/hooks/aerolinea/aeronaves/useGetAircraftAcronyms";
import { useTurnstileCaptcha } from "@/hooks/security/useTurnstileCaptcha";
import { useGetNextReportNumber } from "@/hooks/sms/reporte_obligatorio/useGetNextReportNumber";
import { useGetPilotNames } from "@/hooks/sms/useGetPilotNames";
import { useObjectUrl } from "@/hooks/useObjectUrl";
import { companyNow, toCalendarPayload } from "@/lib/date";
import { fullName } from "@/lib/person-name";
import { cn } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import { ObligatoryReport } from "@/types";

import { ReportSubmittedCard } from "./ReportSubmittedCard";
import {
  FIELD_LABELS,
  INCIDENT_OPTIONS,
  MAX_FILE_BYTES,
  createObligatoryReportSchema,
  parseInitialIncidents,
  toInitialDateString,
  type ObligatoryReportFormValues,
} from "./obligatory-report.schema";

interface FormProps {
  isEditing?: boolean;
  initialData?: ObligatoryReport & { library_folder_paths?: string[] };
  onClose: () => void;
  requireCaptcha?: boolean;
}

export function GeneralObligatoryReportForm({
  onClose,
  isEditing = false,
  initialData,
  requireCaptcha = false,
}: FormProps) {
  const router = useRouter();
  const params = useParams();
  const { selectedCompany } = useCompanyStore();
  const companySlug = (params.company as string) || selectedCompany?.slug;
  const { user, isAuthenticated } = useAuth();
  const { createObligatoryReport } = useCreateObligatoryReport();
  const { updateObligatoryReport } = useUpdateObligatoryReport();
  const captcha = useTurnstileCaptcha(requireCaptcha);

  const userRoles = user?.roles?.map((role) => role.name) ?? [];
  const shouldEnableField =
    !requireCaptcha &&
    userRoles.some((role) =>
      ["SUPERUSER", "ANALISTA_SMS", "JEFE_SMS"].includes(role),
    );

  // Solo consulta el correlativo cuando el usuario tiene rol SMS y está creando,
  // evitando errores 403 en roles generales.
  const { data: nextNumberData, isPending: isLoadingNextNumber } =
    useGetNextReportNumber(
      shouldEnableField && !isEditing ? (companySlug ?? null) : null,
    );

  // Ruta pública GET /{company}/pilot-names para funcionar con y sin sesión.
  const { data: pilots, isLoading: isLoadingPilots } =
    useGetPilotNames(companySlug);
  const { data: aircrafts, isLoading: isLoadingAircrafts } =
    useGetAircraftAcronyms(companySlug);

  const [showOtherInput, setShowOtherInput] = useState(
    Boolean(initialData?.other_incidents),
  );
  const [incidentsOpen, setIncidentsOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const todayIso = toCalendarPayload(companyNow()) ?? "";

  const formSchema = useMemo(
    () => createObligatoryReportSchema({ shouldEnableField, showOtherInput }),
    [shouldEnableField, showOtherInput],
  );

  const form = useForm<ObligatoryReportFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      report_number: initialData?.report_number ?? "",
      description: initialData?.description ?? "",
      incident_location: initialData?.incident_location ?? "",
      aircraft_id: initialData?.aircraft?.id?.toString() ?? "",
      pilot_id: initialData?.pilot?.id?.toString() ?? "",
      copilot_id: initialData?.copilot?.id?.toString() ?? "",
      flight_alt_destiny: initialData?.flight_alt_destiny ?? "",
      flight_destiny: initialData?.flight_destiny ?? "",
      flight_number: initialData?.flight_number ?? "",
      flight_origin: initialData?.flight_origin ?? "",
      incidents: parseInitialIncidents(initialData?.incidents),
      other_incidents: initialData?.other_incidents ?? "",
      email: initialData?.email ?? "",
      phone_number: initialData?.phone_number ?? "",
      report_date: toInitialDateString(initialData?.report_date),
      incident_date: toInitialDateString(initialData?.incident_date),
      flight_time: initialData?.flight_time
        ? initialData.flight_time.substring(0, 5)
        : "00:00",
      incident_time: initialData?.incident_time
        ? initialData.incident_time.substring(0, 5)
        : "00:00",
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
    !imagePreviewUrl && initialData?.imageUrl ? initialData.imageUrl : null;
  const previewSrc = imagePreviewUrl ?? existingImageUrl;

  useEffect(() => {
    if (initialData && isEditing) {
      if (initialData.report_number) {
        form.setValue("report_number", initialData.report_number);
      }
    } else if (!isEditing && shouldEnableField && nextNumberData?.next_number) {
      form.setValue("report_number", String(nextNumberData.next_number), {
        shouldValidate: true,
      });
    }
  }, [initialData, isEditing, shouldEnableField, nextNumberData, form]);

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

  const onSubmit = async (data: ObligatoryReportFormValues) => {
    if (!companySlug) return;

    const payload = {
      report_number: data.report_number,
      incident_location: data.incident_location,
      description: data.description,
      incident_date: data.incident_date,
      report_date: data.report_date,
      incident_time: `${data.incident_time}:00`,
      flight_time: `${data.flight_time}:00`,
      pilot_id: data.pilot_id,
      copilot_id: data.copilot_id,
      aircraft_id: data.aircraft_id,
      flight_number: data.flight_number,
      flight_origin: data.flight_origin,
      flight_destiny: data.flight_destiny,
      flight_alt_destiny: data.flight_alt_destiny,
      incidents: showOtherInput ? [] : data.incidents,
      other_incidents: showOtherInput ? data.other_incidents : "",
      email: data.email || null,
      phone_number: data.phone_number || null,
      image: data.image,
      document: data.document,
      library_folder_paths: data.library_folder_paths,
    };

    try {
      if (isEditing && initialData) {
        await updateObligatoryReport.mutateAsync({
          company: companySlug,
          id: initialData.id.toString(),
          data: {
            ...payload,
            status: initialData.status,
            danger_identification_id:
              initialData.danger_identification?.id ?? null,
          },
        });
        onClose();
      } else {
        const captchaToken = captcha.requireToken();
        if (captcha.enabled && !captchaToken) return;

        const response = await createObligatoryReport.mutateAsync({
          company: companySlug,
          data: {
            ...payload,
            status: shouldEnableField ? "ABIERTO" : "PROCESO",
            ...(captchaToken ? { captcha_token: captchaToken } : {}),
          },
        });

        if (!isAuthenticated || requireCaptcha) {
          const freshToday = toCalendarPayload(companyNow()) ?? "";
          form.reset({
            report_number: "",
            description: "",
            incident_location: "",
            aircraft_id: "",
            pilot_id: "",
            copilot_id: "",
            flight_alt_destiny: "",
            flight_destiny: "",
            flight_number: "",
            flight_origin: "",
            incidents: [],
            other_incidents: "",
            email: "",
            phone_number: "",
            report_date: freshToday,
            incident_date: freshToday,
            flight_time: "00:00",
            incident_time: "00:00",
            image: undefined,
            document: undefined,
            library_folder_paths: [],
          });
          setShowOtherInput(false);
          if (captcha.enabled) captcha.reset();
          setSubmitted(true);
          onClose();
          return;
        }

        if (shouldEnableField && response?.obligatory_report_id) {
          router.push(
            `/${companySlug}/sms/reportes/reportes_obligatorios/${response.obligatory_report_id}`,
          );
        } else {
          router.push(`/${companySlug}/dashboard`);
        }
        onClose();
      }
    } catch (error) {
      if (captcha.enabled) captcha.reset();
      const fieldErrors = serverFieldErrors(error);
      if (fieldErrors) {
        applyServerFieldErrors(form.setError, fieldErrors, FIELD_LABELS);
      }
    }
  };

  if (submitted && companySlug) {
    return (
      <ReportSubmittedCard
        companySlug={companySlug}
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
        <div data-tour="obligatorio-ubicacion">
          <PanelSection
            icon={MapPin}
            title="Identificación y descripción del suceso"
            hint="Indique el lugar exacto donde ocurrió el incidente y describa lo sucedido."
          >
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {shouldEnableField && (
                  <FormField
                    control={form.control}
                    name="report_number"
                    render={({ field }) => (
                      <FormItem>
                        <PanelFieldLabel>Código del reporte *</PanelFieldLabel>
                        <FormControl>
                          <div className="relative flex items-center">
                            <span className="pointer-events-none absolute left-3 z-10 text-sm font-semibold text-muted-foreground select-none">
                              ROS-
                            </span>
                            <Input
                              {...field}
                              readOnly
                              tabIndex={-1}
                              placeholder={
                                isLoadingNextNumber ? "Cargando..." : ""
                              }
                              className={cn(
                                fieldClass,
                                "pl-13 pr-9 font-semibold tabular-nums",
                              )}
                            />
                            {isLoadingNextNumber && (
                              <Loader2 className="pointer-events-none absolute right-3 z-10 size-4 animate-spin text-muted-foreground" />
                            )}
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                <FormField
                  control={form.control}
                  name="incident_location"
                  render={({ field }) => (
                    <FormItem
                      className={cn(!shouldEnableField && "sm:col-span-2")}
                    >
                      <PanelFieldLabel>Lugar del incidente *</PanelFieldLabel>
                      <FormControl>
                        <Input
                          {...field}
                          maxLength={50}
                          placeholder="Ej. Plataforma norte, pista 07"
                          className={fieldClass}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div data-tour="obligatorio-descripcion">
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <PanelFieldLabel>
                        Descripción del suceso *
                      </PanelFieldLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          placeholder="Describa el suceso con el mayor detalle posible..."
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

        <div data-tour="obligatorio-fechas">
          <PanelSection
            icon={CalendarDays}
            title="Fechas y datos de contacto"
            hint="Indique la fecha del incidente, la fecha de emisión y sus datos de contacto."
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                name="phone_number"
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
        </div>

        <div data-tour="obligatorio-pilotos">
          <PanelSection
            icon={Users}
            title="Tripulación y aeronave"
            hint="Seleccione el Capitán, el Primer Oficial y la matrícula de la aeronave involucrada."
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FormField
                control={form.control}
                name="pilot_id"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel preventClick>
                      Piloto (Capitán) *
                    </PanelFieldLabel>
                    {isLoadingPilots ? (
                      <div className="flex h-10 items-center gap-2 rounded-lg border border-border/60 bg-muted/40 px-3 text-sm text-muted-foreground">
                        <Loader2 className="size-4 shrink-0 animate-spin" />
                        Cargando pilotos...
                      </div>
                    ) : (
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className={selectTriggerClass}>
                            <SelectValue placeholder="Seleccione el Capitán" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {pilots?.map((pilot) => (
                            <SelectItem
                              key={pilot.id}
                              value={pilot.id.toString()}
                            >
                              {fullName(pilot.employee)}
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
                name="copilot_id"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel preventClick>
                      Copiloto (Primer Oficial) *
                    </PanelFieldLabel>
                    {isLoadingPilots ? (
                      <div className="flex h-10 items-center gap-2 rounded-lg border border-border/60 bg-muted/40 px-3 text-sm text-muted-foreground">
                        <Loader2 className="size-4 shrink-0 animate-spin" />
                        Cargando pilotos...
                      </div>
                    ) : (
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className={selectTriggerClass}>
                            <SelectValue placeholder="Seleccione el Primer Oficial" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {pilots?.map((pilot) => (
                            <SelectItem
                              key={pilot.id}
                              value={pilot.id.toString()}
                            >
                              {fullName(pilot.employee)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div
                data-tour="obligatorio-aeronave"
                className="sm:col-span-2 lg:col-span-1"
              >
                <FormField
                  control={form.control}
                  name="aircraft_id"
                  render={({ field }) => (
                    <FormItem>
                      <PanelFieldLabel preventClick>Aeronave *</PanelFieldLabel>
                      {isLoadingAircrafts ? (
                        <div className="flex h-10 items-center gap-2 rounded-lg border border-border/60 bg-muted/40 px-3 text-sm text-muted-foreground">
                          <Loader2 className="size-4 shrink-0 animate-spin" />
                          Cargando aeronaves...
                        </div>
                      ) : (
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger className={selectTriggerClass}>
                              <SelectValue placeholder="Seleccione la matrícula" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {aircrafts?.map((aircraft) => (
                              <SelectItem
                                key={aircraft.id}
                                value={aircraft.id.toString()}
                              >
                                Matrícula: {aircraft.acronym}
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
            </div>
          </PanelSection>
        </div>

        <PanelSection
          icon={Plane}
          title="Datos del vuelo"
          hint="Indique las horas en formato 24 h, el número de vuelo y la ruta."
        >
          <div className="flex flex-col gap-4">
            <div
              className="grid grid-cols-1 gap-4 sm:grid-cols-3"
              data-tour="obligatorio-horas-vuelo"
            >
              <FormField
                control={form.control}
                name="flight_time"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel>Hora de vuelo *</PanelFieldLabel>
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

              <FormField
                control={form.control}
                name="flight_number"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel>Número de vuelo *</PanelFieldLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="Ej. TM-104"
                        className={fieldClass}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div
              className="grid grid-cols-1 gap-4 sm:grid-cols-3"
              data-tour="obligatorio-vuelo"
            >
              <FormField
                control={form.control}
                name="flight_origin"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel>Origen del vuelo *</PanelFieldLabel>
                    <FormControl>
                      <Input
                        {...field}
                        maxLength={50}
                        placeholder="Ej. SVPR"
                        className={fieldClass}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="flight_destiny"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel>Destino del vuelo *</PanelFieldLabel>
                    <FormControl>
                      <Input
                        {...field}
                        maxLength={4}
                        placeholder="Ej. SVCN"
                        className={fieldClass}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="flight_alt_destiny"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel>Destino alterno *</PanelFieldLabel>
                    <FormControl>
                      <Input
                        {...field}
                        maxLength={4}
                        placeholder="Ej. SVMI"
                        className={fieldClass}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>
        </PanelSection>

        <div data-tour="obligatorio-incidentes">
          <PanelSection
            icon={AlertOctagon}
            title="Tipo de incidente"
            hint="Seleccione uno o más sucesos de la lista, o active «Otros incidentes» para escribir uno distinto."
          >
            <div className="flex flex-col gap-4">
              {!showOtherInput && (
                <FormField
                  control={form.control}
                  name="incidents"
                  render={() => (
                    <FormItem>
                      <PanelFieldLabel preventClick>
                        Incidentes reportados *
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
                                {INCIDENT_OPTIONS.map((option) => {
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
                id="airline-obligatory-other-incidents"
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
            </div>
          </PanelSection>
        </div>

        <div data-tour="obligatorio-archivos">
          <PanelSection
            icon={Paperclip}
            title="Evidencia adjunta"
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
                        <div className="relative size-24 overflow-hidden rounded-lg border border-border/60 bg-muted/20">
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
                    <FormItem
                      className="sm:col-span-2"
                      data-tour="obligatorio-carpeta"
                    >
                      <PanelFieldLabel preventClick>
                        Carpetas en biblioteca
                      </PanelFieldLabel>
                      <FolderSelect
                        company={companySlug}
                        value={field.value ?? []}
                        onChange={(paths) => field.onChange(paths)}
                      />
                      <p className="text-xs text-muted-foreground">
                        El documento guardado también estará disponible en la
                        biblioteca dentro de estas carpetas.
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
